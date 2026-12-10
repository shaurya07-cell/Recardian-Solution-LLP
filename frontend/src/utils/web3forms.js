import { apiFetch } from './api';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

/**
 * Submits a lead to the backend API (for SQLite /admin persistence) and,
 * when a Web3Forms access key is configured, forwards directly from the
 * browser to Web3Forms for instant email delivery.
 */
export async function submitFormWithWeb3Forms({
  backendPath,
  backendPayload,
  web3formsKey,
  web3formsPayload
}) {
  let backendSaved = false;
  let web3Sent = false;
  let lastError = null;

  const isStaticMode =
    import.meta.env.VITE_DISABLE_ADMIN === 'true' && !import.meta.env.VITE_API_URL;

  if (!isStaticMode) {
    try {
      await apiFetch(backendPath, {
        method: 'POST',
        body: JSON.stringify(backendPayload)
      });
      backendSaved = true;
    } catch (err) {
      if (err?.status === 400) {
        throw err;
      }
      lastError = err;
    }
  }

  const accessKey = String(web3formsKey || import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
  const isBotHoneypot = Boolean(backendPayload?._gotcha && String(backendPayload._gotcha).trim() !== '');

  if (accessKey && !isBotHoneypot) {
    try {
      const res = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          access_key: accessKey,
          ...web3formsPayload
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        web3Sent = true;
      } else if (!backendSaved) {
        lastError = new Error(json?.message || 'Unable to deliver enquiry email.');
      }
    } catch (err) {
      if (!backendSaved) {
        lastError = err;
      }
    }
  }

  if (!backendSaved && !web3Sent) {
    throw lastError || new Error('Could not reach the enquiry server right now.');
  }

  return { backendSaved, web3Sent };
}
