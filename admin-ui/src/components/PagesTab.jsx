import React, { useState } from 'react';
import { Plus, Edit3, Trash2, ExternalLink, X } from 'lucide-react';
import { api } from '../api.js';

const EMPTY_PAGE = {
  title: '',
  slug: '',
  subtitle: '',
  content: '',
  meta_title: '',
  meta_description: '',
  is_published: true
};

export default function PagesTab({ pages, onReload, notify }) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.updatePage(editing.id, editing);
        notify(`Saved page "${editing.title}"`);
      } else {
        await api.createPage(editing);
        notify(`Created custom page "${editing.title}"`);
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(page) {
    if (!window.confirm(`Delete custom page "${page.title}"?`)) return;
    try {
      await api.deletePage(page.id);
      notify(`Deleted "${page.title}"`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Static &amp; Custom Pages</h1>
          <p>Edit About, Affiliate Disclosure, Privacy Policy, Contact, or create brand-new pages.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY_PAGE })}>
          <Plus size={16} /> New Custom Page
        </button>
      </div>

      <div className="panel">
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Page Title</th>
                <th>URL</th>
                <th>Type</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((page) => {
                const url = page.is_system ? `/${page.slug}` : `/page/${page.slug}`;
                return (
                  <tr key={page.id}>
                    <td>
                      <strong>{page.title}</strong>
                      {page.subtitle && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{page.subtitle}</div>}
                    </td>
                    <td><code>{url}</code></td>
                    <td>
                      <span className={`pill ${page.is_system ? 'pill-blue' : 'pill-slate'}`}>
                        {page.is_system ? 'System' : 'Custom'}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${page.is_published ? 'pill-green' : 'pill-slate'}`}>
                        {page.is_published ? 'Published' : 'Hidden'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing({ ...page })}>
                          <Edit3 size={13} /> Edit
                        </button>
                        <a className="btn btn-outline btn-sm" href={url} target="_blank" rel="noreferrer">
                          <ExternalLink size={13} />
                        </a>
                        {!page.is_system && (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(page)}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="modal-header">
              <h2>{editing.id ? `Edit Page: ${editing.title}` : 'New Custom Page'}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div className="two-col">
                <div className="field">
                  <label>Page Title *</label>
                  <input
                    className="input"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>URL Slug</label>
                  <input
                    className="input"
                    disabled={Boolean(editing.is_system)}
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="e.g. deals or methodology"
                  />
                  {editing.is_system && <small>System page URLs are locked to preserve standard links.</small>}
                </div>
              </div>
              <div className="field">
                <label>Subtitle</label>
                <input
                  className="input"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Page Content (Markdown + [[cta:slug]])</label>
                <textarea
                  rows={11}
                  className="textarea md-textarea"
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                />
              </div>
              <div className="two-col">
                <div className="field">
                  <label>Meta Title</label>
                  <input
                    className="input"
                    value={editing.meta_title}
                    onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Meta Description</label>
                  <input
                    className="input"
                    value={editing.meta_description}
                    onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
                  />
                </div>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_published)}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                />
                Page is published
              </label>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Page'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
