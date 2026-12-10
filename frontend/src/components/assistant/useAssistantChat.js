import { useCallback, useEffect, useRef, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

const ALLOWED_EMOTIONS = new Set(['idle', 'wave', 'thinking', 'talking', 'happy', 'empathy', 'point']);

export function parseEmotionTag(rawText) {
  const text = String(rawText || '').trim();
  const match = text.match(/^\[([a-zA-Z]+)\]\s*/);
  if (!match) {
    return { emotion: 'idle', text };
  }
  const tag = match[1].toLowerCase();
  return {
    emotion: ALLOWED_EMOTIONS.has(tag) ? tag : 'idle',
    text: text.slice(match[0].length).trim()
  };
}

export function useAssistantChat({ reducedMotion = false } = {}) {
  const { content } = useSite();
  const assistantCfg = content?.assistant || {};

  const welcomeText =
    assistantCfg.welcomeMessage ||
    "Hello! I'm Reca, the AI assistant for Recardian Solutions LLP. Ask me about our IT services, banking documentation support, or how to reach our team.";

  const offlineFallbackText =
    assistantCfg.offlineFallback ||
    'The AI assistant is unavailable right now. You can reach our team directly using Call, WhatsApp, or Email below.';

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: welcomeText,
      emotion: 'wave'
    }
  ]);
  const [robotState, setRobotState] = useState('idle');
  const [isSending, setIsSending] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [offlineError, setOfflineError] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const sessionLoadedAtRef = useRef(Date.now());
  const stateTimerRef = useRef(null);
  const streamTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (stateTimerRef.current) {
      clearTimeout(stateTimerRef.current);
      stateTimerRef.current = null;
    }
    if (streamTimerRef.current) {
      clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const scheduleIdle = useCallback(
    (delayMs = 3000) => {
      if (stateTimerRef.current) clearTimeout(stateTimerRef.current);
      stateTimerRef.current = setTimeout(() => {
        setRobotState('idle');
      }, delayMs);
    },
    []
  );

  const triggerWave = useCallback(() => {
    if (reducedMotion) return;
    setRobotState('wave');
    scheduleIdle(2200);
  }, [reducedMotion, scheduleIdle]);

  const sendMessage = useCallback(
    async (rawInput) => {
      const trimmed = String(rawInput || '').trim().slice(0, 600);
      if (!trimmed || isSending) return;

      clearTimers();
      setOfflineError('');

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setIsSending(true);
      setRobotState('thinking');

      // Send up to last 12 non-welcome turns (only role + content allowed by API schema)
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      try {
        const res = await apiFetch('/api/chat', {
          method: 'POST',
          body: JSON.stringify({
            messages: apiMessages,
            _gotcha: honeypot,
            sessionLoadedAt: sessionLoadedAtRef.current
          })
        });

        const parsed = parseEmotionTag(res?.reply || '');
        const finalEmotion = ALLOWED_EMOTIONS.has(res?.emotion) ? res.emotion : parsed.emotion;
        const fullText = parsed.text || 'Please reach out via /contact or /book-consultation for assistance.';

        const replyId = `a-${Date.now()}`;

        if (reducedMotion) {
          setMessages((prev) => [
            ...prev,
            { id: replyId, role: 'assistant', content: fullText, emotion: finalEmotion }
          ]);
          setRobotState(finalEmotion);
          setIsSending(false);
          setIsStreaming(false);
          scheduleIdle(3000);
          return;
        }

        // Progressive word-stream reveal while robot speaks
        const tokens = fullText.split(/(\s+)/);
        let cursor = 0;
        const stepSize = Math.max(1, Math.ceil(tokens.length / 26));

        setMessages((prev) => [
          ...prev,
          { id: replyId, role: 'assistant', content: '', emotion: finalEmotion }
        ]);
        setIsSending(false);
        setIsStreaming(true);
        setRobotState('talking');

        streamTimerRef.current = setInterval(() => {
          cursor = Math.min(tokens.length, cursor + stepSize);
          const partial = tokens.slice(0, cursor).join('');
          setMessages((prev) =>
            prev.map((m) => (m.id === replyId ? { ...m, content: partial } : m))
          );

          if (cursor >= tokens.length) {
            clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
            setIsStreaming(false);
            setRobotState(finalEmotion);
            scheduleIdle(3600);
          }
        }, 42);
      } catch (err) {
        setIsSending(false);
        setIsStreaming(false);
        setRobotState('empathy');
        setOfflineError(err?.message || offlineFallbackText);
        scheduleIdle(4500);
      }
    },
    [clearTimers, honeypot, isSending, messages, offlineFallbackText, reducedMotion, scheduleIdle]
  );

  return {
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
  };
}
