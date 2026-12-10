import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSite } from '../../context/SiteContext';
import { CloseIcon, MailIcon, PhoneIcon, WhatsAppIcon } from '../Icons';
import { RobotAvatar3D } from './RobotAvatar3D';
import { useAssistantChat } from './useAssistantChat';

const STATE_LABELS = {
  idle: 'Ready to help',
  wave: 'Welcome',
  thinking: 'Thinking...',
  talking: 'Replying...',
  happy: 'Glad to help',
  empathy: 'Here to assist',
  point: 'Suggested next step'
};

/**
 * Safely renders assistant text containing markdown links, relative site paths, email, phone, or WhatsApp URLs.
 */
function renderRichText(text, onNavigate) {
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[a-zA-Z0-9\-/_?=&%#]*|tel:\+?[0-9]+|mailto:[^\s)]+)\)|https?:\/\/[^\s),]+|tel:\+?[0-9]+|mailto:[^\s),]+|\/(?:services(?:\/[a-z0-9-]+)?|contact|book-consultation|faq|how-we-work|about|who-we-are|resources(?:\/[a-z0-9-]+)?|privacy-policy|terms|disclaimer)\b|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|\+91[\s-]?\d{10})/g;

  const lines = String(text || '').split('\n');

  return lines.map((line, lineIdx) => {
    const parts = [];
    let lastIndex = 0;
    let match;
    tokenRegex.lastIndex = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }

      const raw = match[0];
      const mdLabel = match[2];
      const mdHref = match[3];
      const href = mdHref || raw;
      const label = mdLabel || raw;

      if (href.startsWith('/')) {
        parts.push(
          <Link
            key={`${lineIdx}-${match.index}`}
            to={href}
            className="reca-msg-link"
            onClick={() => onNavigate?.()}
          >
            {label}
          </Link>
        );
      } else if (href.startsWith('http://') || href.startsWith('https://')) {
        parts.push(
          <a
            key={`${lineIdx}-${match.index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="reca-msg-link"
          >
            {label}
          </a>
        );
      } else if (href.startsWith('tel:') || href.startsWith('mailto:')) {
        parts.push(
          <a key={`${lineIdx}-${match.index}`} href={href} className="reca-msg-link">
            {label}
          </a>
        );
      } else if (raw.includes('@')) {
        parts.push(
          <a key={`${lineIdx}-${match.index}`} href={`mailto:${raw}`} className="reca-msg-link">
            {raw}
          </a>
        );
      } else if (raw.startsWith('+91')) {
        parts.push(
          <a key={`${lineIdx}-${match.index}`} href={`tel:${raw.replace(/\s|-/g, '')}`} className="reca-msg-link">
            {raw}
          </a>
        );
      } else {
        parts.push(raw);
      }

      lastIndex = match.index + raw.length;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return (
      <Fragment key={lineIdx}>
        {parts}
        {lineIdx < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

export default function AssistantWidget() {
  const { content } = useSite();
  const { company, assistant } = content || {};
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );
  const [showGreetingBubble, setShowGreetingBubble] = useState(false);
  const [launcherWaving, setLauncherWaving] = useState(false);

  const launcherBtnRef = useRef(null);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(null);
  const hasWavedOnOpenRef = useRef(false);

  const {
    messages,
    robotState,
    isSending,
    isStreaming,
    offlineError,
    honeypot,
    setHoneypot,
    sendMessage,
    triggerWave,
    setRobotState
  } = useAssistantChat({ reducedMotion });

  const isAdmin = location.pathname.startsWith('/admin');
  const isDisabled = company?.assistantEnabled === false;
  const hideMobileBar =
    location.pathname.startsWith('/contact') ||
    location.pathname.startsWith('/book-consultation') ||
    isAdmin;

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // First-visit wave & greeting bubble once per browser session
  useEffect(() => {
    if (isAdmin || isDisabled) return undefined;
    let alreadyGreeted = false;
    try {
      alreadyGreeted = sessionStorage.getItem('recardian-reca-greeted') === '1';
      if (!alreadyGreeted) {
        sessionStorage.setItem('recardian-reca-greeted', '1');
      }
    } catch {
      alreadyGreeted = false;
    }

    if (alreadyGreeted) return undefined;

    setShowGreetingBubble(true);
    if (!reducedMotion) {
      setLauncherWaving(true);
    }

    const stopWaveTimer = setTimeout(() => setLauncherWaving(false), 3800);
    const hideBubbleTimer = setTimeout(() => setShowGreetingBubble(false), 11000);

    return () => {
      clearTimeout(stopWaveTimer);
      clearTimeout(hideBubbleTimer);
    };
  }, [isAdmin, isDisabled, reducedMotion]);

  // Trigger wave on first open & manage focus
  useEffect(() => {
    if (!open) return undefined;
    setShowGreetingBubble(false);
    setLauncherWaving(false);
    if (!hasWavedOnOpenRef.current) {
      hasWavedOnOpenRef.current = true;
      triggerWave();
    }
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(focusTimer);
  }, [open, triggerWave]);

  // Auto-scroll messages cleanly
  useEffect(() => {
    if (!open || !messagesRef.current) return;
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [messages, offlineError, isSending, open]);

  // Escape closes panel & Tab stays trapped inside open panel
  useEffect(() => {
    if (!open) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        setTimeout(() => launcherBtnRef.current?.focus(), 0);
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (isAdmin || isDisabled) return null;

  const quickReplies = Array.isArray(assistant?.quickReplies)
    ? assistant.quickReplies
    : ['IT support', 'Banking support', 'Talk to the team'];

  function handlePointerMove(e) {
    if (reducedMotion || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointer({ x: nx, y: ny });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const msg = input;
    setInput('');
    sendMessage(msg);
  }

  function handleQuickReply(label) {
    if (isSending) return;
    if (label.toLowerCase().includes('talk')) {
      setRobotState('point');
    }
    sendMessage(label);
  }

  function closePanel() {
    setOpen(false);
    setTimeout(() => launcherBtnRef.current?.focus(), 0);
  }

  return (
    <div
      className={`reca-root${hideMobileBar ? ' reca-root--no-mobile-bar' : ''}`}
      onPointerMove={open ? handlePointerMove : undefined}
    >
      {!open && showGreetingBubble && (
        <div className="reca-greeting-bubble" role="status">
          <span>{assistant?.greetingBubble || 'Hi, I can help with IT and banking support questions.'}</span>
          <button
            type="button"
            className="reca-greeting-bubble__close"
            aria-label="Dismiss assistant greeting"
            onClick={() => setShowGreetingBubble(false)}
          >
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      {!open && (
        <button
          ref={launcherBtnRef}
          type="button"
          className="reca-launcher"
          aria-label={`Open ${assistant?.name || 'Reca'} AI assistant`}
          aria-expanded="false"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <RobotAvatar3D
            size="launcher"
            state={launcherWaving ? 'wave' : 'idle'}
            active={launcherWaving}
            reducedMotion={reducedMotion}
          />
        </button>
      )}

      {open && (
        <section
          ref={panelRef}
          className="reca-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reca-panel-title"
        >
          <header className="reca-panel__header">
            <div className="reca-panel__identity">
              <div>
                <h2 id="reca-panel-title" className="reca-panel__name">
                  {assistant?.name || 'Reca'}
                </h2>
                <span className="reca-panel__role">{assistant?.roleLabel || 'AI assistant'}</span>
              </div>
              <span className="pill reca-state-pill">{STATE_LABELS[robotState] || 'Ready'}</span>
            </div>
            <button
              type="button"
              className="reca-panel__close"
              aria-label="Close AI assistant"
              onClick={closePanel}
            >
              <CloseIcon size={18} />
            </button>
          </header>

          <div className="reca-robot-stage">
            <RobotAvatar3D
              size="stage"
              state={robotState}
              active={open}
              pointer={pointer}
              reducedMotion={reducedMotion}
            />
          </div>

          <div className="reca-disclaimer">
            {assistant?.disclaimer || "AI assistant. Please don't share passwords, OTPs, or card/account numbers."}
          </div>

          <div ref={messagesRef} className="reca-messages" role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`reca-msg reca-msg--${m.role}`}
              >
                <div className="reca-msg__bubble">
                  {m.role === 'assistant'
                    ? renderRichText(m.content, () => {
                        if (typeof window !== 'undefined' && window.innerWidth < 768) {
                          setOpen(false);
                        }
                      })
                    : m.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="reca-msg reca-msg--assistant">
                <div className="reca-msg__bubble reca-msg__bubble--thinking" aria-label="Reca is thinking">
                  <span className="reca-dot" />
                  <span className="reca-dot" />
                  <span className="reca-dot" />
                </div>
              </div>
            )}

            {offlineError && (
              <div className="reca-offline-card" role="alert">
                <p>{offlineError}</p>
                <div className="reca-offline-card__actions">
                  <a href={company?.phoneHref || 'tel:+919968776694'}>
                    Call {company?.phoneDisplay || '+91 9968776694'}
                  </a>
                  {company?.whatsappEnabled !== false && (
                    <a
                      href={company?.whatsappHref || 'https://wa.me/919968776694'}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp
                    </a>
                  )}
                  <a href={`mailto:${company?.email || 'info@recardiansolutions.com'}`}>
                    {company?.email || 'info@recardiansolutions.com'}
                  </a>
                </div>
              </div>
            )}

          </div>

          <div className="reca-quick-replies" aria-label="Suggested topics">
            {quickReplies.map((label) => (
              <button
                key={label}
                type="button"
                className="chip"
                disabled={isSending || isStreaming}
                onClick={() => handleQuickReply(label)}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className={`reca-contact-bar${robotState === 'point' ? ' is-highlighted' : ''}`}
            aria-label="Direct human support options"
          >
            <a href={company?.phoneHref || 'tel:+919968776694'}>
              <PhoneIcon size={14} />
              <span>Call</span>
            </a>
            {company?.whatsappEnabled !== false && (
              <a
                href={company?.whatsappHref || 'https://wa.me/919968776694'}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon size={14} />
                <span>WhatsApp</span>
              </a>
            )}
            <a href={`mailto:${company?.email || 'info@recardiansolutions.com'}`}>
              <MailIcon size={14} />
              <span>Email</span>
            </a>
            <Link
              to="/book-consultation"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  setOpen(false);
                }
              }}
            >
              <span>Consult</span>
            </Link>
          </div>

          <form className="reca-input-form" onSubmit={handleSubmit}>
            <div className="hp-field" aria-hidden="true">
              <label htmlFor="reca-hp">Leave blank</label>
              <input
                id="reca-hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <label htmlFor="reca-chat-input" className="sr-only">
              Message to Reca AI assistant
            </label>
            <input
              ref={inputRef}
              id="reca-chat-input"
              type="text"
              maxLength={600}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={assistant?.inputPlaceholder || 'Ask a question about IT or banking support...'}
              disabled={isSending}
            />
            <button
              type="submit"
              className="btn btn--primary btn--sm"
              disabled={!input.trim() || isSending || isStreaming}
            >
              Send
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
