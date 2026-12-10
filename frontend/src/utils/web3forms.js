import { apiFetch } from './api';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

async function resolveWeb3FormsKey(providedKey) {
  const inlineKey = String(providedKey || import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
  if (inlineKey) return inlineKey;

  try {
    const res = await fetch('/api/form-config');
    if (res.ok) {
      const json = await res.json().catch(() => null);
      return String(json?.web3formsAccessKey || '').trim();
    }
  } catch {
    // Ignore when static-only or offline
  }
  return '';
}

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

  const accessKey = await resolveWeb3FormsKey(web3formsKey);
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
        const w3Err = new Error(json?.message || `Email delivery failed (${res.status}).`);
        w3Err.status = res.status;
        w3Err.isUserReadable = true;
        lastError = w3Err;
      }
    } catch (err) {
      if (!backendSaved) {
        lastError = err;
      }
    }
  } else if (!backendSaved && !accessKey) {
    const cfgErr = new Error(
      'Web3Forms key is not active in this deployment yet (make sure VITE_WEB3FORMS_ACCESS_KEY is set and redeployed). Please send directly via email or phone below.'
    );
    cfgErr.status = 503;
    cfgErr.isUserReadable = true;
    lastError = cfgErr;
  }

  if (!backendSaved && !web3Sent) {
    throw lastError || new Error('Could not reach the enquiry server right now.');
  }

  return { backendSaved, web3Sent };
}
