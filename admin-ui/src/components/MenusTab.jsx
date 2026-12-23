import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Save } from 'lucide-react';
import { api } from '../api.js';

function MenuEditor({ title, items, onChange }) {
  function addItem() {
    onChange([
      ...items,
      { id: `item-${Date.now()}`, label: 'New Link', url: '/', visible: true, order: items.length + 1 }
    ]);
  }

  function updateItem(idx, key, val) {
    const next = [...items];
    next[idx] = { ...next[idx], [key]: val };
    onChange(next);
  }

  function moveItem(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  }

  function removeItem(idx) {
    onChange(items.filter((_, i) => i !== idx));
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">{title}</h2>
        <button type="button" className="btn btn-outline btn-sm" onClick={addItem}>
          <Plus size={14} /> Add Link
        </button>
      </div>

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Label</th>
              <th>URL Path</th>
              <th>Visible</th>
              <th style={{ textAlign: 'right' }}>Order &amp; Remove</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={item.id || idx}>
                <td>
                  <input
                    className="input"
                    value={item.label}
                    onChange={(e) => updateItem(idx, 'label', e.target.value)}
                  />
                </td>
                <td>
                  <input
                    className="input"
                    value={item.url}
                    onChange={(e) => updateItem(idx, 'url', e.target.value)}
                    placeholder="/reviews or /blog or /page/deals"
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={item.visible !== false}
                    onChange={(e) => updateItem(idx, 'visible', e.target.checked)}
                  />
                </td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: 4 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => moveItem(idx, -1)} disabled={idx === 0}>
                      <ArrowUp size={13} />
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => moveItem(idx, 1)} disabled={idx === items.length - 1}>
                      <ArrowDown size={13} />
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(idx)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No links in this menu yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function MenusTab({ navItems, footerLinks, onReload, notify }) {
  const [nav, setNav] = useState(navItems || []);
  const [footer, setFooter] = useState(footerLinks || []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNav(navItems || []);
    setFooter(footerLinks || []);
  }, [navItems, footerLinks]);

  async function handleSave() {
    setSaving(true);
    try {
      await api.saveMenus({ navItems: nav, footerLinks: footer });
      notify('Header & Footer navigation menus saved!');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Header &amp; Footer Menus</h1>
          <p>Add, rename, reorder, hide, or link new categories and custom pages in your site navigation.</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={15} /> {saving ? 'Saving...' : 'Save Menus'}
        </button>
      </div>

      <MenuEditor title="Top Header Navigation" items={nav} onChange={setNav} />
      <MenuEditor title="Footer Links" items={footer} onChange={setFooter} />
    </div>
  );
}
