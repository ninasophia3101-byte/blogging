import React from 'react';
import { Plus, ExternalLink, MousePointerClick, Eye, Store, FileText, Mail } from 'lucide-react';

export default function OverviewTab({ overview, onNavigate, onNewStore, onNewArticle, onNewLink }) {
  const kpis = overview?.kpis || {};
  const topLinks = overview?.topLinks || [];
  const topArticles = overview?.topArticles || [];
  const recentClicks = overview?.recentClicks || [];

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Live affiliate clicks, traffic views, stores, and published content at a glance.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-teal" onClick={onNewStore}>
            <Plus size={15} /> Add New Store
          </button>
          <button className="btn btn-primary" onClick={onNewArticle}>
            <Plus size={15} /> Write Blog / Review
          </button>
          <button className="btn btn-gold" onClick={onNewLink}>
            <Plus size={15} /> New Affiliate Link
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label"><FileText size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Published Posts</div>
          <div className="kpi-value">{kpis.articlesCount ?? 0}</div>
          <small style={{ color: 'var(--muted)' }}>{kpis.draftsCount ?? 0} drafts saved</small>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Store size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Active Stores</div>
          <div className="kpi-value">{kpis.storesCount ?? 0}</div>
          <small style={{ color: 'var(--muted)' }}>Managed retailers</small>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><MousePointerClick size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Affiliate Clicks</div>
          <div className="kpi-value">{kpis.totalClicks ?? 0}</div>
          <small style={{ color: 'var(--muted)' }}>Tracked /go/ redirects</small>
        </div>
        <div className="kpi-card">
          <div className="kpi-label"><Eye size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Article Views</div>
          <div className="kpi-value">{kpis.totalViews ?? 0}</div>
          <small style={{ color: 'var(--muted)' }}>Total reader visits</small>
        </div>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('inbox')}>
          <div className="kpi-label"><Mail size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />Unread Messages</div>
          <div className="kpi-value">{kpis.unreadMessages ?? 0}</div>
          <small style={{ color: 'var(--muted)' }}>{kpis.subscribersCount ?? 0} newsletter subscribers</small>
        </div>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Top Affiliate Links</h2>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('links')}>Manage Links</button>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Link</th>
                  <th>Short URL</th>
                  <th>Clicks</th>
                </tr>
              </thead>
              <tbody>
                {topLinks.map((link) => (
                  <tr key={link.id}>
                    <td>
                      <strong>{link.name}</strong>
                      {link.store_name && <div style={{ fontSize: 12, color: 'var(--muted)' }}>{link.store_name}</div>}
                    </td>
                    <td><code>/go/{link.slug}</code></td>
                    <td><strong>{link.clicks}</strong></td>
                  </tr>
                ))}
                {topLinks.length === 0 && (
                  <tr><td colSpan={3} style={{ color: 'var(--muted)' }}>No affiliate links yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Top Articles by Views</h2>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate('articles')}>Manage Articles</button>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Views</th>
                </tr>
              </thead>
              <tbody>
                {topArticles.map((art) => (
                  <tr key={art.id}>
                    <td>
                      <a href={`/article/${art.slug}`} target="_blank" rel="noreferrer" style={{ color: 'var(--text)', fontWeight: 600, textDecoration: 'none' }}>
                        {art.title} <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
                      </a>
                    </td>
                    <td><span className="pill pill-slate">{art.type}</span></td>
                    <td><strong>{art.views}</strong></td>
                  </tr>
                ))}
                {topArticles.length === 0 && (
                  <tr><td colSpan={3} style={{ color: 'var(--muted)' }}>No articles yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Recent Affiliate Click Log</h2>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('links')}>View All Clicks</button>
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Link Clicked</th>
                <th>Source Article</th>
                <th>Referrer</th>
              </tr>
            </thead>
            <tbody>
              {recentClicks.map((click) => (
                <tr key={click.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{new Date(click.created_at).toLocaleString()}</td>
                  <td><strong>{click.link_name || click.link_slug}</strong> (<code>/go/{click.link_slug}</code>)</td>
                  <td>{click.article_slug || 'Direct'}</td>
                  <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{click.referrer || '—'}</td>
                </tr>
              ))}
              {recentClicks.length === 0 && (
                <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No outbound affiliate clicks recorded yet. Click any /go/ link to test tracking!</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
