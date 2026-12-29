import React, { useState } from 'react';
import { Trash2, CheckCircle, Upload, Copy, Download } from 'lucide-react';
import { api, fileToDataUrl } from '../api.js';

export default function InboxMediaTab({ messages, subscribers, comments = [], media, onReload, notify }) {
  const [subTab, setSubTab] = useState('messages');
  const [uploading, setUploading] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});

  async function toggleRead(msg) {
    try {
      await api.markMessageRead(msg.id, !msg.is_read);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function deleteMsg(id) {
    if (!window.confirm('Delete this contact message?')) return;
    try {
      await api.deleteMessage(id);
      notify('Message deleted');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function deleteSub(id) {
    try {
      await api.deleteSubscriber(id);
      notify('Subscriber removed');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  function exportSubscribersCsv() {
    const csv = ['email,subscribed_at', ...subscribers.map((s) => `${s.email},${s.created_at}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'loopbuy-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleMediaUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const dataUrl = await fileToDataUrl(file);
        await api.uploadMedia(file.name, dataUrl);
      }
      notify(`Uploaded ${files.length} file(s)`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function deleteMediaFile(filename) {
    if (!window.confirm(`Delete ${filename}?`)) return;
    try {
      await api.deleteMedia(filename);
      notify(`Deleted ${filename}`);
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function updateComment(id, payload) {
    try {
      await api.updateComment(id, payload);
      notify('Comment updated');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  async function deleteComment(id) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.deleteComment(id);
      notify('Comment deleted');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Inbox, Comments, Subscribers &amp; Media</h1>
          <p>Read messages, moderate reader comments, export subscribers, and manage images.</p>
        </div>
      </div>

      <div className="tab-pills" style={{ marginBottom: 18 }}>
        <button className={`tab-pill ${subTab === 'messages' ? 'active' : ''}`} onClick={() => setSubTab('messages')}>
          Contact Messages ({messages.length})
        </button>
        <button className={`tab-pill ${subTab === 'comments' ? 'active' : ''}`} onClick={() => setSubTab('comments')}>
          Comments ({comments.length})
        </button>
        <button className={`tab-pill ${subTab === 'subscribers' ? 'active' : ''}`} onClick={() => setSubTab('subscribers')}>
          Subscribers ({subscribers.length})
        </button>
        <button className={`tab-pill ${subTab === 'media' ? 'active' : ''}`} onClick={() => setSubTab('media')}>
          Media Library ({media.length})
        </button>
      </div>

      {subTab === 'comments' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Reader &amp; Post</th>
                  <th>Comment &amp; Reply</th>
                  <th style={{ textAlign: 'right' }}>Moderation</th>
                </tr>
              </thead>
              <tbody>
                {comments.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <span className={`pill ${c.status === 'approved' ? 'pill-green' : c.status === 'rejected' ? 'pill-red' : 'pill-amber'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <strong>{c.author_name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{c.article_title || c.article_slug}</div>
                    </td>
                    <td style={{ maxWidth: 380 }}>
                      <div style={{ fontSize: 13.5, marginBottom: 6 }}>{c.body}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          className="input"
                          style={{ padding: '5px 8px', fontSize: 12.5 }}
                          placeholder="Write reply..."
                          value={replyDrafts[c.id] ?? c.reply ?? ''}
                          onChange={(e) => setReplyDrafts({ ...replyDrafts, [c.id]: e.target.value })}
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => updateComment(c.id, { reply: replyDrafts[c.id] ?? c.reply ?? '' })}
                        >
                          Save Reply
                        </button>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {c.status !== 'approved' && (
                          <button type="button" className="btn btn-teal btn-sm" onClick={() => updateComment(c.id, { status: 'approved' })}>
                            Approve
                          </button>
                        )}
                        {c.status !== 'rejected' && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => updateComment(c.id, { status: 'rejected' })}>
                            Hide
                          </button>
                        )}
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteComment(c.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {comments.length === 0 && (
                  <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No reader comments yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'messages' && (
        <div className="panel">
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Sender</th>
                  <th>Subject &amp; Message</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <span className={`pill ${m.is_read ? 'pill-slate' : 'pill-amber'}`}>
                        {m.is_read ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td>
                      <strong>{m.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{m.email}</div>
                    </td>
                    <td style={{ maxWidth: 420 }}>
                      {m.subject && <div style={{ fontWeight: 600 }}>{m.subject}</div>}
                      <div style={{ fontSize: 13.5, color: 'var(--text)' }}>{m.message}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(m.created_at).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => toggleRead(m)}>
                          <CheckCircle size={13} /> {m.is_read ? 'Mark Unread' : 'Mark Read'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteMsg(m.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {messages.length === 0 && (
                  <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No contact messages yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'subscribers' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Newsletter Subscribers</h2>
            {subscribers.length > 0 && (
              <button className="btn btn-outline btn-sm" onClick={exportSubscribersCsv}>
                <Download size={14} /> Export CSV
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Subscribed At</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.email}</strong></td>
                    <td>{new Date(s.created_at).toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteSub(s.id)}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
                {subscribers.length === 0 && (
                  <tr><td colSpan={3} style={{ color: 'var(--muted)' }}>No subscribers yet. Enable the Newsletter box in Homepage &amp; Design to collect signups.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'media' && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Uploaded Images &amp; Assets</h2>
            <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Images'}
              <input type="file" multiple accept="image/*" hidden onChange={handleMediaUpload} />
            </label>
          </div>
          {media.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>No images uploaded yet. Upload screenshots, banners, or store logos here.</p>
          ) : (
            <div className="store-admin-grid">
              {media.map((item) => (
                <div key={item.filename} className="store-admin-card">
                  <div style={{ height: 140, background: 'var(--subpanel)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    <img src={item.url} alt={item.filename} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
                  </div>
                  <div className="store-admin-body">
                    <div style={{ fontSize: 13, fontWeight: 600, wordBreak: 'break-all' }}>{item.filename}</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          navigator.clipboard?.writeText(item.url);
                          notify('Copied image URL');
                        }}
                      >
                        <Copy size={12} /> URL
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          navigator.clipboard?.writeText(`![Image](${item.url})`);
                          notify('Copied Markdown image tag');
                        }}
                      >
                        <Copy size={12} /> Markdown
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteMediaFile(item.filename)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
