import React, { useState } from 'react';
import { Plus, Edit3, Trash2, ExternalLink, FilePlus2, X } from 'lucide-react';
import { api } from '../api.js';

const COLOR_SWATCHES = ['#112847', '#0d567e', '#8b1d2c', '#2a3c52', '#0d6553', '#6d28d9', '#b45309', '#1e293b'];

const EMPTY_STORE = {
  name: '',
  slug: '',
  tagline: '',
  color: '#112847',
  logo_url: '',
  affiliate_url: '',
  affiliate_slug: '',
  cta_label: 'Check price at Store',
  promo_badge: '',
  rating: 0,
  price_rating: 0,
  shipping_rating: 0,
  returns_rating: 0,
  support_rating: 0,
  shipping_summary: '',
  returns_summary: '',
  membership_name: '',
  best_for: '',
  description: '',
  prosText: '',
  consText: '',
  is_featured: true,
  is_active: true,
  sort_order: 10
};

export default function StoresTab({ stores, onReload, notify, onQuickCreateReview, triggerNew, clearTrigger }) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (triggerNew) {
      openNew();
      clearTrigger();
    }
  }, [triggerNew]);

  function openNew() {
    setEditing({
      ...EMPTY_STORE,
      sort_order: (stores?.length || 0) + 1
    });
  }

  function openEdit(store) {
    setEditing({
      ...store,
      prosText: (store.pros || []).join('\n'),
      consText: (store.cons || []).join('\n')
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        pros: editing.prosText.split('\n').map((s) => s.trim()).filter(Boolean),
        cons: editing.consText.split('\n').map((s) => s.trim()).filter(Boolean)
      };
      delete payload.prosText;
      delete payload.consText;

      if (editing.id) {
        await api.updateStore(editing.id, payload);
        notify(`Updated store "${editing.name}"`);
      } else {
        await api.createStore(payload);
        notify(`Created store "${editing.name}" and synced /go/${editing.affiliate_slug || editing.slug || 'link'}`);
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(store) {
    if (!window.confirm(`Delete "${store.name}"? Linked articles will stay published without a store badge.`)) return;
    try {
      await api.deleteStore(store.id);
      notify(`Deleted store "${store.name}"`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Stores &amp; Affiliate Partners</h1>
          <p>Add new retailers, set brand card colors, affiliate URLs, ratings, shipping &amp; return policies.</p>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <Plus size={16} /> Add New Store
        </button>
      </div>

      <div className="store-admin-grid">
        {stores.map((store) => (
          <div key={store.id} className="store-admin-card">
            <div className="store-admin-banner" style={{ background: store.color || '#112847' }}>
              <div>
                <h3>{store.name}</h3>
                {store.promo_badge && (
                  <span style={{ fontSize: 11.5, opacity: 0.9 }}>{store.promo_badge}</span>
                )}
              </div>
              {Number(store.rating) > 0 && (
                <span className="pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
                  {Number(store.rating).toFixed(1)} / 5
                </span>
              )}
            </div>

            <div className="store-admin-body">
              <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>{store.tagline || 'No tagline yet.'}</div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12 }}>
                <span className={`pill ${store.is_active ? 'pill-green' : 'pill-slate'}`}>
                  {store.is_active ? 'Active' : 'Hidden'}
                </span>
                <span className="pill pill-blue">{store.article_count || 0} articles</span>
                <span className="pill pill-amber">{store.total_clicks || 0} clicks</span>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Affiliate redirect: <code>/go/{store.affiliate_slug || store.slug}</code>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => openEdit(store)}>
                  <Edit3 size={13} /> Edit
                </button>
                <button className="btn btn-teal btn-sm" onClick={() => onQuickCreateReview(store)}>
                  <FilePlus2 size={13} /> Write Review
                </button>
                <a className="btn btn-outline btn-sm" href={`/store/${store.slug}`} target="_blank" rel="noreferrer">
                  <ExternalLink size={13} /> View
                </a>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(store)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="modal-header">
              <h2>{editing.id ? `Edit Store: ${editing.name}` : 'Add New Store'}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              <div className="two-col">
                <div className="field">
                  <label>Store Name *</label>
                  <input
                    className="input"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Costco, Home Depot, Newegg"
                  />
                </div>
                <div className="field">
                  <label>URL Slug (auto-generated if blank)</label>
                  <input
                    className="input"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="costco"
                  />
                </div>
              </div>

              <div className="field">
                <label>Tagline</label>
                <input
                  className="input"
                  value={editing.tagline}
                  onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                  placeholder="Short one-line summary shown on store card and profile"
                />
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Brand Card Color</label>
                  <div className="color-row">
                    <input
                      type="color"
                      className="color-picker"
                      value={editing.color || '#112847'}
                      onChange={(e) => setEditing({ ...editing, color: e.target.value })}
                    />
                    <input
                      className="input"
                      style={{ width: 120 }}
                      value={editing.color}
                      onChange={(e) => setEditing({ ...editing, color: e.target.value })}
                    />
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="swatch-btn"
                        style={{ background: c }}
                        onClick={() => setEditing({ ...editing, color: c })}
                      />
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label>Promo Badge (optional)</label>
                  <input
                    className="input"
                    value={editing.promo_badge}
                    onChange={(e) => setEditing({ ...editing, promo_badge: e.target.value })}
                    placeholder="e.g. Free 2-Day Shipping"
                  />
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Affiliate Destination URL</label>
                  <input
                    className="input"
                    value={editing.affiliate_url}
                    onChange={(e) => setEditing({ ...editing, affiliate_url: e.target.value })}
                    placeholder="https://www.example.com/?ref=your-tag"
                  />
                  <small>Your full partner tracking URL.</small>
                </div>
                <div className="field">
                  <label>Cloaked Redirect Slug (/go/...)</label>
                  <input
                    className="input"
                    value={editing.affiliate_slug}
                    onChange={(e) => setEditing({ ...editing, affiliate_slug: e.target.value })}
                    placeholder="costco"
                  />
                  <small>Creates or updates /go/{editing.affiliate_slug || editing.slug || 'store'} automatically.</small>
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>CTA Button Label</label>
                  <input
                    className="input"
                    value={editing.cta_label}
                    onChange={(e) => setEditing({ ...editing, cta_label: e.target.value })}
                    placeholder="Shop at Store"
                  />
                </div>
                <div className="field">
                  <label>Sort Order</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.sort_order}
                    onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="panel" style={{ background: 'var(--subpanel)', padding: 14 }}>
                <strong style={{ display: 'block', marginBottom: 10, fontSize: 13.5 }}>Ratings (out of 5.0)</strong>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10 }}>
                  {[
                    ['rating', 'Overall'],
                    ['price_rating', 'Pricing'],
                    ['shipping_rating', 'Shipping'],
                    ['returns_rating', 'Returns'],
                    ['support_rating', 'Support']
                  ].map(([key, label]) => (
                    <div key={key} className="field" style={{ marginBottom: 0 }}>
                      <label>{label}</label>
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="5"
                        className="input"
                        value={editing[key]}
                        onChange={(e) => setEditing({ ...editing, [key]: Number(e.target.value) })}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="three-col">
                <div className="field">
                  <label>Shipping Summary</label>
                  <input
                    className="input"
                    value={editing.shipping_summary}
                    onChange={(e) => setEditing({ ...editing, shipping_summary: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Returns Summary</label>
                  <input
                    className="input"
                    value={editing.returns_summary}
                    onChange={(e) => setEditing({ ...editing, returns_summary: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Membership Program</label>
                  <input
                    className="input"
                    value={editing.membership_name}
                    onChange={(e) => setEditing({ ...editing, membership_name: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Best For</label>
                <input
                  className="input"
                  value={editing.best_for}
                  onChange={(e) => setEditing({ ...editing, best_for: e.target.value })}
                  placeholder="Who gets the best value at this store?"
                />
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Pros (one per line)</label>
                  <textarea
                    rows={4}
                    className="textarea"
                    value={editing.prosText}
                    onChange={(e) => setEditing({ ...editing, prosText: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Cons (one per line)</label>
                  <textarea
                    rows={4}
                    className="textarea"
                    value={editing.consText}
                    onChange={(e) => setEditing({ ...editing, consText: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label>Store Overview / Profile Description (Markdown)</label>
                <textarea
                  rows={4}
                  className="textarea"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_active)}
                    onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                  />
                  Store is active &amp; visible on site
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_featured)}
                    onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                  />
                  Featured store
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : (editing.id ? 'Save Store Changes' : 'Create Store')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
