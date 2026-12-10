import { useEffect, useState } from 'react';
import { PasswordInput } from '../../components/PasswordInput';
import { useSite } from '../../context/SiteContext';
import { apiFetch } from '../../utils/api';

export function AdminSettings() {
  const { refreshSiteData } = useSite();
  const [settings, setSettings] = useState(null);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [smtpResult, setSmtpResult] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => {
    apiFetch('/api/admin/settings')
      .then((res) => {
        setSettings(res.settings || {});
        setSmtpConfigured(Boolean(res.smtpConfigured));
      })
      .catch((err) => setError(err.message));
  }, []);

  async function saveSettings(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
      await refreshSiteData();
      setMsg('Settings updated and applied.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function testSmtp() {
    setSmtpResult(null);
    try {
      const res = await apiFetch('/api/admin/settings/test-smtp', { method: 'POST' });
      setSmtpResult(res);
    } catch (err) {
      setSmtpResult({ ok: false, message: err.message });
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    try {
      await apiFetch('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm)
      });
      setPwForm({ currentPassword: '', newPassword: '' });
      setPwMsg('Admin password updated.');
    } catch (err) {
      setPwErr(err.message);
    }
  }

  if (!settings) {
    return <div className="card"><div className="skeleton" style={{ height: '140px' }} /></div>;
  }

  const tokens = settings.themeTokens || {};

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Settings &amp; Security</h1>

      <form className="card form-grid" onSubmit={saveSettings}>
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Company &amp; Contact Settings</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <div className="field-float">
            <label htmlFor="st-name">Site / Company Name</label>
            <input id="st-name" value={settings.name || ''} onChange={(e) => setSettings({ ...settings, name: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-owner">Owner Name (Contact &amp; Settings only)</label>
            <input id="st-owner" value={settings.ownerName || ''} onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-phone">Phone Display</label>
            <input id="st-phone" value={settings.phoneDisplay || ''} onChange={(e) => setSettings({ ...settings, phoneDisplay: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-email">Public Email</label>
            <input id="st-email" value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-notif">Notification Email</label>
            <input id="st-notif" value={settings.notificationEmail || ''} onChange={(e) => setSettings({ ...settings, notificationEmail: e.target.value })} />
          </div>
        </div>

        <div className="field-float">
          <label htmlFor="st-addr">Office Address</label>
          <input id="st-addr" value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} />
        </div>

        <div className="field-float">
          <label htmlFor="st-w3f">Web3Forms Access Key (optional — instant form email alerts from web3forms.com)</label>
          <input
            id="st-w3f"
            placeholder="Paste your Web3Forms Access Key..."
            value={settings.web3formsAccessKey || ''}
            onChange={(e) => setSettings({ ...settings, web3formsAccessKey: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={settings.whatsappEnabled !== false}
              onChange={(e) => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
            />
            Show WhatsApp quick action link
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={settings.assistantEnabled !== false}
              onChange={(e) => setSettings({ ...settings, assistantEnabled: e.target.checked })}
            />
            Enable AI assistant
          </label>
        </div>

        <h3 style={{ fontSize: '1.05rem', margin: '8px 0 0' }}>Social Links (optional)</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div className="field-float">
            <label htmlFor="st-li">LinkedIn URL</label>
            <input id="st-li" value={settings.socialLinks?.linkedin || ''} onChange={(e) => setSettings({ ...settings, socialLinks: { ...settings.socialLinks, linkedin: e.target.value } })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-fb">Facebook URL</label>
            <input id="st-fb" value={settings.socialLinks?.facebook || ''} onChange={(e) => setSettings({ ...settings, socialLinks: { ...settings.socialLinks, facebook: e.target.value } })} />
          </div>
          <div className="field-float">
            <label htmlFor="st-ig">Instagram URL</label>
            <input id="st-ig" value={settings.socialLinks?.instagram || ''} onChange={(e) => setSettings({ ...settings, socialLinks: { ...settings.socialLinks, instagram: e.target.value } })} />
          </div>
        </div>

        <h3 style={{ fontSize: '1.05rem', margin: '8px 0 0' }}>Theme Colour Tokens</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
          {[
            ['green700', 'Primary Accent (#1F6B4A)'],
            ['green900', 'Heading Green (#0F3D2E)'],
            ['green50', 'Soft Band (#F3FAF6)'],
            ['green100', 'Tint Band (#E6F4EC)'],
            ['brass', 'Tiny Accent (#B8862B)']
          ].map(([k, label]) => (
            <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: 'var(--fs-xs)', fontWeight: 600 }}>
              <input
                type="color"
                value={tokens[k] || '#1F6B4A'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    themeTokens: { ...tokens, [k]: e.target.value }
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button type="submit" className="btn btn--primary btn--sm">Save Settings</button>
          <button type="button" className="btn btn--outline btn--sm" onClick={testSmtp}>
            Test SMTP Connection ({smtpConfigured ? 'Configured' : 'Not set'})
          </button>
        </div>

        {msg && <div className="form-status form-status--success">{msg}</div>}
        {error && <div className="form-status form-status--error">{error}</div>}
        {smtpResult && (
          <div className={`form-status ${smtpResult.ok ? 'form-status--success' : 'form-status--error'}`}>
            {smtpResult.message}
          </div>
        )}
      </form>

      <form className="card form-grid" onSubmit={changePassword}>
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Change Admin Password</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          <PasswordInput
            id="pw-cur"
            label="Current Password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
            autoComplete="current-password"
            required
          />
          <PasswordInput
            id="pw-new"
            label="New Password (min 8 chars)"
            minLength={8}
            value={pwForm.newPassword}
            onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
            autoComplete="new-password"
            required
          />
        </div>
        <div>
          <button type="submit" className="btn btn--outline btn--sm">Update Password</button>
        </div>
        {pwMsg && <div className="form-status form-status--success">{pwMsg}</div>}
        {pwErr && <div className="form-status form-status--error">{pwErr}</div>}
      </form>
    </div>
  );
}
