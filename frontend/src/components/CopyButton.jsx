import { useEffect, useRef, useState } from 'react';
import { CopyIcon } from './Icons';

export function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  async function handleCopy() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = text;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.left = '-9999px';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; ignore
    }
  }

  return (
    <button
      type="button"
      className={`btn btn--outline btn--sm${copied ? ' pill--success' : ''}`}
      onClick={handleCopy}
      aria-label={`${label}: ${text}`}
    >
      <CopyIcon />
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
}
