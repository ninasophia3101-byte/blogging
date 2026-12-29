import React, { useState, useEffect } from 'react';
import { Save, ShieldCheck, LogOut } from 'lucide-react';
import { api } from '../api.js';

export default function SettingsTab({ siteSettings, onReload, notify, onLogout }) {
  const [form, setForm] = useState(siteSettings || {});
  const [saving, setSaving] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [changingPin, setChangingPin] = useState(false);

  useEffect(() => {
    setForm(siteSettings || {});
  }, [siteSettings]);

  async function handleSaveSeo(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.saveSiteSettings(form);
      notify('SEO & Site settings saved!');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handlePinChange(e) {
    e.preventDefault();
    if (newPin !== confirmPin) {
      notify('New PIN and confirmation do not match.', true);
      return;
    }
    setChangingPin(true);
    try {
      await api.changePin(currentPin, newPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      notify('Admin security PIN updated!');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setChangingPin(false);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>SEO, Analytics &amp; Security</h1>
          <p>Configure site domain, Google/affiliate verification snippets, contact options, and your Admin PIN.</p>
        </div>
        <button className="btn btn-outline" onClick={onLogout}>
          <LogOut size={15} /> Lock Dashboard
        </button>
      </div>

      <form className="panel" onSubmit={handleSaveSeo}>
        <div className="panel-header">
          <h2 className="panel-title">Global SEO, Domain &amp; Tracking Scripts</h2>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            <Save size={14} /> {saving ? 'Saving...' : 'Save SEO Settings'}
          </button>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Site Name</label>
            <input
              className="input"
              value={form.siteName || ''}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Live Domain / Base URL (used in sitemap.xml &amp; robots.txt)</label>
            <input
              className="input"
              value={form.baseUrl || ''}
              onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
              placeholder="https://yourdomain.com"
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Title Tag Suffix</label>
            <input
              className="input"
              value={form.defaultMetaTitleSuffix || ''}
              onChange={(e) => setForm({ ...form, defaultMetaTitleSuffix: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Editorial Contact Email</label>
            <input
              className="input"
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label>Default Meta Description</label>
          <input
            className="input"
            value={form.defaultMetaDescription || ''}
            onChange={(e) => setForm({ ...form, defaultMetaDescription: e.target.value })}
          />
        </div>

        <div className="field">
          <label>Skimlinks Publisher Code (leave blank to disable)</label>
          <input
            className="input"
            value={form.skimlinksId ?? ''}
            onChange={(e) => setForm({ ...form, skimlinksId: e.target.value })}
            placeholder="315649X1804548"
          />
          <small>Injects https://s.skimresources.com/js/&lt;code&gt;.skimlinks.js before &lt;/body&gt; on all public pages.</small>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Creator Handle</label>
            <input
              className="input"
              value={form.creatorHandle || ''}
              onChange={(e) => setForm({ ...form, creatorHandle: e.target.value })}
              placeholder="@sincerelyninasophia"
            />
          </div>
          <div className="field">
            <label>Featured Homepage Reel / TikTok Video URL</label>
            <input
              className="input"
              value={form.featuredVideoUrl || ''}
              onChange={(e) => setForm({ ...form, featuredVideoUrl: e.target.value })}
              placeholder="https://www.instagram.com/reel/..."
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>YouTube Channel URL (optional)</label>
            <input
              className="input"
              value={form.youtubeUrl || ''}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              placeholder="https://www.youtube.com/@yourchannel"
            />
          </div>
          <div className="field">
            <label>Instagram Profile URL (optional)</label>
            <input
              className="input"
              value={form.instagramUrl || ''}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://www.instagram.com/yourhandle"
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>TikTok Profile URL (optional)</label>
            <input
              className="input"
              value={form.tiktokUrl || ''}
              onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
              placeholder="https://www.tiktok.com/@yourhandle"
            />
          </div>
          <div className="field">
            <label>Pinterest Profile URL (optional)</label>
            <input
              className="input"
              value={form.pinterestUrl || ''}
              onChange={(e) => setForm({ ...form, pinterestUrl: e.target.value })}
              placeholder="https://www.pinterest.com/yourhandle"
            />
          </div>
        </div>

        <div className="field">
          <label>Custom Head HTML (Google Analytics, Search Console, or Affiliate Verification Tags)</label>
          <textarea
            rows={4}
            className="textarea md-textarea"
            value={form.customHeadHtml || ''}
            onChange={(e) => setForm({ ...form, customHeadHtml: e.target.value })}
            placeholder="<!-- Paste meta verification tags or analytics scripts here -->"
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.contactFormEnabled !== false}
            onChange={(e) => setForm({ ...form, contactFormEnabled: e.target.checked })}
          />
          Enable public Contact Form on /contact
        </label>
      </form>

      <form className="panel" onSubmit={handlePinChange}>
        <div className="panel-header">
          <h2 className="panel-title"><ShieldCheck size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />Change Admin Security PIN</h2>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--muted)' }}>
          Default PIN is <strong>4046</strong>. Your admin dashboard at <code>/admin</code> stays completely hidden from the public site.
        </p>
        <div className="three-col">
          <div className="field">
            <label>Current PIN</label>
            <input
              type="password"
              inputMode="numeric"
              className="input"
              required
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
          </div>
          <div className="field">
            <label>New PIN (4–8 digits)</label>
            <input
              type="password"
              inputMode="numeric"
              className="input"
              required
              minLength={4}
              maxLength={8}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
          </div>
          <div className="field">
            <label>Confirm New PIN</label>
            <input
              type="password"
              inputMode="numeric"
              className="input"
              required
              minLength={4}
              maxLength={8}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            />
          </div>
        </div>
        <button type="submit" className="btn btn-teal" disabled={changingPin}>
          {changingPin ? 'Updating PIN...' : 'Update Admin PIN'}
        </button>
      </form>
    </div>
  );
}
