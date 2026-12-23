import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Copy, ExternalLink, X } from 'lucide-react';
import { api } from '../api.js';

const EMPTY_LINK = {
  name: '',
  slug: '',
  destination_url: '',
  store_id: '',
  cta_text: 'Check Current Deals',
  notes: '',
  is_active: true
};

export default function AffiliateLinksTab({ links, stores, clicks, onReload, notify, triggerNew, clearTrigger }) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (triggerNew) {
      setEditing({ ...EMPTY_LINK });
      clearTrigger();
    }
  }, [triggerNew]);

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        store_id: editing.store_id ? Number(editing.store_id) : null
      };
      if (editing.id) {
        await api.updateLink(editing.id, payload);
        notify(`Updated affiliate link /go/${editing.slug}`);
      } else {
        await api.createLink(payload);
        notify(`Created affiliate link "${editing.name}"`);
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(link) {
    if (!window.confirm(`Delete affiliate link /go/${link.slug}?`)) return;
    try {
      await api.deleteLink(link.id);
      notify(`Deleted /go/${link.slug}`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  function copyText(text, label = 'Copied!') {
    navigator.clipboard?.writeText(text);
    notify(label);
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Affiliate Links &amp; Click Tracking</h1>
          <p>Manage cloaked /go/ links, update partner tags anytime, and monitor outbound clicks.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY_LINK })}>
          <Plus size={16} /> New Affiliate Link
        </button>
      </div>

      <div className="panel">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Link Name</th>
                <th>Short Redirect</th>
                <th>Shortcode</th>
                <th>Destination URL</th>
                <th>Clicks</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => (
                <tr key={link.id}>
                  <td>
                    <strong>{link.name}</strong>
                    {link.store_name && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{link.store_name}</div>}
                  </td>
                  <td>
                    <code>/go/{link.slug}</code>{' '}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ padding: '2px 6px' }}
                      onClick={() => copyText(`${window.location.origin}/go/${link.slug}`, 'Copied redirect URL')}
                    >
                      <Copy size={11} />
                    </button>
                  </td>
                  <td>
                    <code>[[cta:{link.slug}]]</code>{' '}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ padding: '2px 6px' }}
                      onClick={() => copyText(`[[cta:${link.slug}]]`, 'Copied article shortcode')}
                    >
                      <Copy size={11} />
                    </button>
                  </td>
                  <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {link.destination_url}
                  </td>
                  <td><strong>{link.clicks}</strong></td>
                  <td>
                    <span className={`pill ${link.is_active ? 'pill-green' : 'pill-slate'}`}>
                      {link.is_active ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ ...link, store_id: link.store_id || '' })}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <a className="btn btn-outline btn-sm" href={`/go/${link.slug}`} target="_blank" rel="noreferrer" title="Test redirect">
                        <ExternalLink size={13} />
                      </a>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(link)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {links.length === 0 && (
                <tr><td colSpan={7} style={{ color: 'var(--muted)' }}>No affiliate links created yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Recent Outbound Click History</h2>
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Date &amp; Time</th>
                <th>Link</th>
                <th>Store</th>
                <th>Article Slug</th>
                <th>Browser / UA</th>
              </tr>
            </thead>
            <tbody>
              {clicks.map((c) => (
                <tr key={c.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(c.created_at).toLocaleString()}</td>
                  <td><strong>{c.link_name}</strong> (<code>/go/{c.link_slug}</code>)</td>
                  <td>{c.store_name || '—'}</td>
                  <td>{c.article_slug || 'Direct'}</td>
                  <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.user_agent || '—'}</td>
                </tr>
              ))}
              {clicks.length === 0 && (
                <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No clicks logged yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-sheet" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="modal-header">
              <h2>{editing.id ? 'Edit Affiliate Link' : 'New Affiliate Link'}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="two-col">
                <div className="field">
                  <label>Link Name *</label>
                  <input
                    className="input"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Amazon Prime Trial"
                  />
                </div>
                <div className="field">
                  <label>Short Slug (/go/...)</label>
                  <input
                    className="input"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="amazon-prime"
                  />
                </div>
              </div>
              <div className="field">
                <label>Destination Affiliate URL *</label>
                <input
                  className="input"
                  required
                  value={editing.destination_url}
                  onChange={(e) => setEditing({ ...editing, destination_url: e.target.value })}
                  placeholder="https://www.amazon.com/?tag=yourtag-20"
                />
              </div>
              <div className="two-col">
                <div className="field">
                  <label>Linked Store (optional)</label>
                  <select
                    className="select"
                    value={editing.store_id}
                    onChange={(e) => setEditing({ ...editing, store_id: e.target.value })}
                  >
                    <option value="">— None —</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Default CTA Button Text</label>
                  <input
                    className="input"
                    value={editing.cta_text}
                    onChange={(e) => setEditing({ ...editing, cta_text: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Internal Notes / Description</label>
                <input
                  className="input"
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  placeholder="Commission tier, campaign info, or coupon details"
                />
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_active)}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                />
                Link is active (redirects enabled)
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Affiliate Link'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
