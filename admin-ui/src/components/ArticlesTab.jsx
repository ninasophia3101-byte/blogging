import React, { useState, useRef } from 'react';
import { Plus, Edit3, Trash2, ExternalLink, Star, Upload, X, Link2 } from 'lucide-react';
import { api, fileToDataUrl } from '../api.js';

const CARD_SWATCHES = ['#112847', '#0d567e', '#8b1d2c', '#2a3c52', '#0d6553', '#6d28d9', '#b45309'];

const EMPTY_ARTICLE = {
  title: '',
  slug: '',
  type: 'blog',
  excerpt: '',
  content: '',
  store_id: '',
  secondary_store_id: '',
  card_color: '#0d6553',
  card_label: 'Article',
  featured_image: '',
  video_url: '',
  author: 'LoopBuy',
  read_time: 5,
  rating: '',
  verdict: '',
  prosText: '',
  consText: '',
  comparison_rows: [],
  meta_title: '',
  meta_description: '',
  status: 'published',
  show_on_home: true,
  is_featured_hero: false,
  sort_order: 10
};

export default function ArticlesTab({
  articles,
  stores,
  links,
  onReload,
  notify,
  draftPreset,
  clearDraftPreset
}) {
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedCtaSlug, setSelectedCtaSlug] = useState('');
  const contentRef = useRef(null);

  React.useEffect(() => {
    if (draftPreset) {
      setEditing({ ...EMPTY_ARTICLE, ...draftPreset });
      clearDraftPreset();
    }
  }, [draftPreset]);

  function openNew(type = 'blog') {
    const defaultLabelMap = {
      review: 'Store Review',
      comparison: 'Comparison',
      guide: 'Buying guide',
      blog: 'Blog post'
    };
    setEditing({
      ...EMPTY_ARTICLE,
      type,
      card_color: type === 'guide' ? '#0d6553' : '#112847',
      card_label: defaultLabelMap[type] || 'Article',
      sort_order: (articles?.length || 0) + 1
    });
  }

  function openEdit(art) {
    setEditing({
      ...art,
      store_id: art.store_id || '',
      secondary_store_id: art.secondary_store_id || '',
      rating: art.rating ?? '',
      prosText: (art.pros || []).join('\n'),
      consText: (art.cons || []).join('\n'),
      comparison_rows: Array.isArray(art.comparison_rows) ? art.comparison_rows : []
    });
  }

  function insertIntoContent(snippet) {
    if (!editing) return;
    const el = contentRef.current;
    if (!el) {
      setEditing({ ...editing, content: `${editing.content}\n${snippet}` });
      return;
    }
    const start = el.selectionStart ?? editing.content.length;
    const end = el.selectionEnd ?? editing.content.length;
    const next = editing.content.slice(0, start) + snippet + editing.content.slice(end);
    setEditing({ ...editing, content: next });
    setTimeout(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  }

  async function handleImageUpload(e, target = 'featured') {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const uploaded = await api.uploadMedia(file.name, dataUrl);
      if (target === 'featured') {
        setEditing((prev) => ({ ...prev, featured_image: uploaded.url }));
      } else {
        insertIntoContent(`\n![${file.name.replace(/\.[^.]+$/, '')}](${uploaded.url})\n`);
      }
      notify('Image uploaded successfully.');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function addComparisonRow() {
    setEditing((prev) => ({
      ...prev,
      comparison_rows: [
        ...(prev.comparison_rows || []),
        { feature: '', storeAValue: '', storeBValue: '', winner: '' }
      ]
    }));
  }

  function updateComparisonRow(idx, key, value) {
    setEditing((prev) => {
      const rows = [...(prev.comparison_rows || [])];
      rows[idx] = { ...rows[idx], [key]: value };
      return { ...prev, comparison_rows: rows };
    });
  }

  function removeComparisonRow(idx) {
    setEditing((prev) => ({
      ...prev,
      comparison_rows: (prev.comparison_rows || []).filter((_, i) => i !== idx)
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        store_id: editing.store_id ? Number(editing.store_id) : null,
        secondary_store_id: editing.secondary_store_id ? Number(editing.secondary_store_id) : null,
        rating: editing.rating !== '' && editing.rating !== null ? Number(editing.rating) : null,
        pros: editing.prosText.split('\n').map((s) => s.trim()).filter(Boolean),
        cons: editing.consText.split('\n').map((s) => s.trim()).filter(Boolean),
        comparison_rows: (editing.comparison_rows || []).filter((r) => r.feature?.trim())
      };
      delete payload.prosText;
      delete payload.consText;

      if (editing.id) {
        await api.updateArticle(editing.id, payload);
        notify(`Saved "${editing.title}"`);
      } else {
        await api.createArticle(payload);
        notify(`Published "${editing.title}"`);
      }
      setEditing(null);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(art) {
    try {
      const nextStatus = art.status === 'published' ? 'draft' : 'published';
      await api.updateArticle(art.id, { status: nextStatus });
      notify(`"${art.title}" set to ${nextStatus}`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleSetHero(art) {
    try {
      await api.updateArticle(art.id, { is_featured_hero: true, status: 'published' });
      notify(`Featured "${art.title}" in the Hero box!`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function handleDelete(art) {
    if (!window.confirm(`Delete "${art.title}" permanently?`)) return;
    try {
      await api.deleteArticle(art.id);
      notify(`Deleted "${art.title}"`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  const filtered = articles.filter((a) => {
    if (filterType !== 'all' && a.type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        (a.card_label || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Articles, Reviews &amp; Blogs</h1>
          <p>Write new blog posts, store reviews, comparisons, and buying guides with embedded affiliate CTAs.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => openNew('blog')}>
            <Plus size={15} /> New Blog Post
          </button>
          <button className="btn btn-teal" onClick={() => openNew('review')}>
            <Plus size={15} /> New Review
          </button>
          <button className="btn btn-outline" onClick={() => openNew('comparison')}>
            <Plus size={15} /> New Comparison
          </button>
          <button className="btn btn-outline" onClick={() => openNew('guide')}>
            <Plus size={15} /> New Guide
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="filter-bar">
          <div className="tab-pills">
            {[
              ['all', 'All'],
              ['review', 'Reviews'],
              ['comparison', 'Comparisons'],
              ['guide', 'Buying Guides'],
              ['blog', 'Blog Posts']
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`tab-pill ${filterType === val ? 'active' : ''}`}
                onClick={() => setFilterType(val)}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            className="input"
            style={{ maxWidth: 260 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter articles..."
          />
        </div>

        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Type</th>
                <th>Store</th>
                <th>Placement</th>
                <th>Status</th>
                <th>Views</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((art) => (
                <tr key={art.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          width: 14,
                          height: 36,
                          borderRadius: 4,
                          background: art.card_color || '#0d6553',
                          flexShrink: 0
                        }}
                      />
                      <div>
                        <strong style={{ display: 'block' }}>{art.title}</strong>
                        <small style={{ color: 'var(--muted)' }}>/article/{art.slug}</small>
                      </div>
                    </div>
                  </td>
                  <td><span className="pill pill-blue">{art.type}</span></td>
                  <td>{art.store_name || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {art.is_featured_hero && <span className="pill pill-amber">Hero Featured</span>}
                      {art.show_on_home && <span className="pill pill-slate">Home</span>}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`pill ${art.status === 'published' ? 'pill-green' : 'pill-slate'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => handleToggleStatus(art)}
                      title="Click to toggle Published / Draft"
                    >
                      {art.status}
                    </button>
                  </td>
                  <td><strong>{art.views}</strong></td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        title="Feature in Hero Box"
                        onClick={() => handleSetHero(art)}
                      >
                        <Star size={13} />
                      </button>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(art)}>
                        <Edit3 size={13} /> Edit
                      </button>
                      {art.status === 'published' && (
                        <a className="btn btn-outline btn-sm" href={`/article/${art.slug}`} target="_blank" rel="noreferrer">
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(art)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ color: 'var(--muted)', textAlign: 'center', padding: 28 }}>No articles match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSave}>
            <div className="modal-header">
              <h2>{editing.id ? `Edit Article: ${editing.title}` : 'Create New Article'}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              <div className="two-col">
                <div className="field">
                  <label>Title *</label>
                  <input
                    className="input"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g. Costco review: is the membership worth it?"
                  />
                </div>
                <div className="field">
                  <label>Slug (auto-generated if empty)</label>
                  <input
                    className="input"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="costco-review"
                  />
                </div>
              </div>

              <div className="three-col">
                <div className="field">
                  <label>Article Type</label>
                  <select
                    className="select"
                    value={editing.type}
                    onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                  >
                    <option value="review">Store Review</option>
                    <option value="comparison">Comparison</option>
                    <option value="guide">Buying Guide</option>
                    <option value="blog">Blog Post / Deal</option>
                  </select>
                </div>
                <div className="field">
                  <label>Status</label>
                  <select
                    className="select"
                    value={editing.status}
                    onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft (hidden)</option>
                  </select>
                </div>
                <div className="field">
                  <label>Card Banner Label</label>
                  <input
                    className="input"
                    value={editing.card_label}
                    onChange={(e) => setEditing({ ...editing, card_label: e.target.value })}
                    placeholder="e.g. Amazon or Buying guide"
                  />
                </div>
              </div>

              <div className="field">
                <label>Short Excerpt</label>
                <input
                  className="input"
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  placeholder="1–2 sentence preview displayed on homepage cards"
                />
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Primary Store (optional)</label>
                  <select
                    className="select"
                    value={editing.store_id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const found = stores.find((s) => String(s.id) === String(nextId));
                      setEditing((prev) => ({
                        ...prev,
                        store_id: nextId,
                        card_color: found ? found.color : prev.card_color,
                        card_label: found && prev.type === 'review' ? found.name : prev.card_label
                      }));
                    }}
                  >
                    <option value="">— None —</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Secondary Store (for Comparisons)</label>
                  <select
                    className="select"
                    value={editing.secondary_store_id}
                    onChange={(e) => setEditing({ ...editing, secondary_store_id: e.target.value })}
                  >
                    <option value="">— None —</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Card Banner Color</label>
                  <div className="color-row">
                    <input
                      type="color"
                      className="color-picker"
                      value={editing.card_color || '#0d6553'}
                      onChange={(e) => setEditing({ ...editing, card_color: e.target.value })}
                    />
                    <input
                      className="input"
                      style={{ width: 110 }}
                      value={editing.card_color}
                      onChange={(e) => setEditing({ ...editing, card_color: e.target.value })}
                    />
                    {CARD_SWATCHES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="swatch-btn"
                        style={{ background: c }}
                        onClick={() => setEditing({ ...editing, card_color: c })}
                      />
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label>Featured Banner Image URL or Upload (optional)</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input"
                      value={editing.featured_image}
                      onChange={(e) => setEditing({ ...editing, featured_image: e.target.value })}
                      placeholder="/images/... or /uploads/..."
                    />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <Upload size={14} /> {uploading ? '...' : 'Upload'}
                      <input type="file" accept="image/*" hidden onChange={(e) => handleImageUpload(e, 'featured')} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="field">
                <label>Video URL (YouTube, YouTube Shorts, Vimeo, or TikTok — optional)</label>
                <input
                  className="input"
                  value={editing.video_url || ''}
                  onChange={(e) => setEditing({ ...editing, video_url: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=... or https://www.tiktok.com/@.../video/..."
                />
                <small>Automatically embeds a responsive video player at the top of this post.</small>
              </div>

              <div className="three-col">
                <div className="field">
                  <label>Author</label>
                  <input
                    className="input"
                    value={editing.author}
                    onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Read Time (mins)</label>
                  <input
                    type="number"
                    className="input"
                    value={editing.read_time}
                    onChange={(e) => setEditing({ ...editing, read_time: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Rating (1.0 - 5.0, optional)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    className="input"
                    value={editing.rating}
                    onChange={(e) => setEditing({ ...editing, rating: e.target.value })}
                    placeholder="e.g. 4.6"
                  />
                </div>
              </div>

              <div className="field">
                <label>Verdict Box Summary (optional)</label>
                <textarea
                  rows={2}
                  className="textarea"
                  value={editing.verdict}
                  onChange={(e) => setEditing({ ...editing, verdict: e.target.value })}
                  placeholder="Highlighted bottom-line verdict displayed at the top of the article"
                />
              </div>

              <div className="field">
                <label>Article Content (Markdown + Affiliate CTA Blocks)</label>
                <div className="md-toolbar">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => insertIntoContent('\n## Section Heading\n')}>H2</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => insertIntoContent('\n### Subheading\n')}>H3</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => insertIntoContent('**bold text**')}>Bold</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => insertIntoContent('\n- Bullet point\n')}>List</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => insertIntoContent('\n> **Smart tip:** Highlighted tip here.\n')}>Callout</button>
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={13} /> Image
                    <input type="file" accept="image/*" hidden onChange={(e) => handleImageUpload(e, 'body')} />
                  </label>
                  <div style={{ display: 'inline-flex', gap: 4, alignItems: 'center', marginLeft: 'auto' }}>
                    <select
                      className="select"
                      style={{ padding: '4px 8px', fontSize: 12.5, width: 'auto' }}
                      value={selectedCtaSlug}
                      onChange={(e) => setSelectedCtaSlug(e.target.value)}
                    >
                      <option value="">Insert Affiliate CTA...</option>
                      {links.map((l) => (
                        <option key={l.id} value={l.slug}>{l.name} (/go/{l.slug})</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      disabled={!selectedCtaSlug}
                      onClick={() => {
                        if (selectedCtaSlug) {
                          insertIntoContent(`\n\n[[cta:${selectedCtaSlug}]]\n\n`);
                        }
                      }}
                    >
                      <Link2 size={13} /> Insert CTA
                    </button>
                  </div>
                </div>
                <textarea
                  ref={contentRef}
                  rows={12}
                  className="textarea md-textarea"
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  placeholder="Write your full review, buying guide, or blog post in Markdown..."
                />
                <small>Tip: Use <code>[[cta:amazon]]</code> or pick any link from the dropdown above to embed a tracked affiliate button card anywhere inside your post.</small>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Pros (one per line, optional)</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={editing.prosText}
                    onChange={(e) => setEditing({ ...editing, prosText: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Cons (one per line, optional)</label>
                  <textarea
                    rows={3}
                    className="textarea"
                    value={editing.consText}
                    onChange={(e) => setEditing({ ...editing, consText: e.target.value })}
                  />
                </div>
              </div>

              <div className="panel" style={{ background: 'var(--subpanel)', padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontSize: 13.5 }}>Side-by-Side Comparison Table Rows (optional)</strong>
                  <button type="button" className="btn btn-outline btn-sm" onClick={addComparisonRow}>
                    <Plus size={13} /> Add Row
                  </button>
                </div>
                {(editing.comparison_rows || []).map((row, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.4fr 1.4fr 0.9fr auto', gap: 8, marginBottom: 8 }}>
                    <input
                      className="input"
                      placeholder="Feature (e.g. Shipping)"
                      value={row.feature}
                      onChange={(e) => updateComparisonRow(idx, 'feature', e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Store A Value"
                      value={row.storeAValue}
                      onChange={(e) => updateComparisonRow(idx, 'storeAValue', e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Store B Value"
                      value={row.storeBValue}
                      onChange={(e) => updateComparisonRow(idx, 'storeBValue', e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Winner"
                      value={row.winner}
                      onChange={(e) => updateComparisonRow(idx, 'winner', e.target.value)}
                    />
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeComparisonRow(idx)}>
                      <X size={13} />
                    </button>
                  </div>
                ))}
                {(editing.comparison_rows || []).length === 0 && (
                  <small style={{ color: 'var(--muted)' }}>No comparison rows added. Useful for Store A vs. Store B posts.</small>
                )}
              </div>

              <div className="two-col">
                <div className="field">
                  <label>SEO Meta Title</label>
                  <input
                    className="input"
                    value={editing.meta_title}
                    onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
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

              <div className="field">
                <label>SEO Meta Description</label>
                <input
                  className="input"
                  value={editing.meta_description}
                  onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.show_on_home)}
                    onChange={(e) => setEditing({ ...editing, show_on_home: e.target.checked })}
                  />
                  Show on Homepage section
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_featured_hero)}
                    onChange={(e) => setEditing({ ...editing, is_featured_hero: e.target.checked })}
                  />
                  Feature inside Hero Card box
                </label>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : (editing.id ? 'Update Article' : 'Publish Article')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
