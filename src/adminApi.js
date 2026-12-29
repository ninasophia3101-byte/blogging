import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, getSetting, setSetting, safeJsonParse, slugify, uploadsDir } from './db.js';
import { updateStoreLinkEntry } from './storeLinks.js';
import {
  requireAdmin,
  handleSessionStatus,
  handleAdminLogin,
  handleAdminLogout,
  handleChangePin
} from './adminAuth.js';

const router = express.Router();

function ensureUniqueSlug(table, baseSlug, excludeId = null) {
  let candidate = slugify(baseSlug);
  let counter = 2;
  while (true) {
    const existing = excludeId
      ? db.prepare(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`).get(candidate, excludeId)
      : db.prepare(`SELECT id FROM ${table} WHERE slug = ?`).get(candidate);
    if (!existing) return candidate;
    candidate = `${slugify(baseSlug)}-${counter++}`;
  }
}

function normalizeStore(row) {
  if (!row) return null;
  return {
    ...row,
    pros: safeJsonParse(row.pros, []),
    cons: safeJsonParse(row.cons, []),
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active)
  };
}

function normalizeArticle(row) {
  if (!row) return null;
  return {
    ...row,
    pros: safeJsonParse(row.pros, []),
    cons: safeJsonParse(row.cons, []),
    comparison_rows: safeJsonParse(row.comparison_rows, []),
    show_on_home: Boolean(row.show_on_home),
    is_featured_hero: Boolean(row.is_featured_hero)
  };
}

function syncStoreAffiliateLink(storeRow) {
  if (!storeRow?.affiliate_url || !storeRow?.affiliate_slug) return;
  const now = new Date().toISOString();
  const slug = slugify(storeRow.affiliate_slug);
  updateStoreLinkEntry(slug, storeRow.name, storeRow.affiliate_url);
  const existingByStore = db.prepare('SELECT id, slug FROM affiliate_links WHERE store_id = ? ORDER BY id ASC LIMIT 1').get(storeRow.id);
  const slugConflict = db.prepare('SELECT id FROM affiliate_links WHERE slug = ?').get(slug);

  if (existingByStore) {
    const finalSlug = slugConflict && slugConflict.id !== existingByStore.id ? existingByStore.slug : slug;
    db.prepare(`
      UPDATE affiliate_links
      SET name = ?, slug = ?, destination_url = ?, cta_text = ?, updated_at = ?
      WHERE id = ?
    `).run(
      `${storeRow.name} Main Store Link`,
      finalSlug,
      storeRow.affiliate_url,
      storeRow.cta_label || `Shop at ${storeRow.name}`,
      now,
      existingByStore.id
    );
  } else if (!slugConflict) {
    db.prepare(`
      INSERT INTO affiliate_links (name, slug, destination_url, store_id, cta_text, notes, is_active, clicks, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
    `).run(
      `${storeRow.name} Main Store Link`,
      slug,
      storeRow.affiliate_url,
      storeRow.id,
      storeRow.cta_label || `Shop at ${storeRow.name}`,
      `Auto-created affiliate link for ${storeRow.name}`,
      now,
      now
    );
  }
}

// Public Auth Routes under /api/admin/auth
router.get('/auth/session', handleSessionStatus);
router.post('/auth/login', handleAdminLogin);
router.post('/auth/logout', handleAdminLogout);

// Everything below requires valid PIN session cookie
router.use(requireAdmin);
router.post('/auth/change-pin', handleChangePin);

// Overview KPIs & Analytics
router.get('/overview', (req, res) => {
  const articlesCount = db.prepare("SELECT COUNT(*) AS count FROM articles WHERE status = 'published'").get().count;
  const draftsCount = db.prepare("SELECT COUNT(*) AS count FROM articles WHERE status = 'draft'").get().count;
  const storesCount = db.prepare('SELECT COUNT(*) AS count FROM stores WHERE is_active = 1').get().count;
  const totalClicks = db.prepare('SELECT COALESCE(SUM(clicks), 0) AS total FROM affiliate_links').get().total;
  const totalViews = db.prepare('SELECT COALESCE(SUM(views), 0) AS total FROM articles').get().total;
  const unreadMessages = db.prepare('SELECT COUNT(*) AS count FROM contact_messages WHERE is_read = 0').get().count;
  const subscribersCount = db.prepare('SELECT COUNT(*) AS count FROM subscribers').get().count;

  const topLinks = db.prepare(`
    SELECT al.*, s.name AS store_name
    FROM affiliate_links al
    LEFT JOIN stores s ON al.store_id = s.id
    ORDER BY al.clicks DESC, al.id ASC
    LIMIT 6
  `).all();

  const topArticles = db.prepare(`
    SELECT id, title, slug, type, views, status, updated_at
    FROM articles
    ORDER BY views DESC, id ASC
    LIMIT 6
  `).all();

  const recentClicks = db.prepare(`
    SELECT ac.*, al.name AS link_name, al.slug AS link_slug
    FROM affiliate_clicks ac
    LEFT JOIN affiliate_links al ON ac.link_id = al.id
    ORDER BY ac.id DESC
    LIMIT 12
  `).all();

  res.json({
    kpis: {
      articlesCount,
      draftsCount,
      storesCount,
      totalClicks,
      totalViews,
      unreadMessages,
      subscribersCount
    },
    topLinks,
    topArticles,
    recentClicks
  });
});

// ========================
// STORES CRUD
// ========================
router.get('/stores', (req, res) => {
  const rows = db.prepare(`
    SELECT s.*,
      (SELECT COUNT(*) FROM articles a WHERE a.store_id = s.id OR a.secondary_store_id = s.id) AS article_count,
      (SELECT COALESCE(SUM(al.clicks), 0) FROM affiliate_links al WHERE al.store_id = s.id) AS total_clicks
    FROM stores s
    ORDER BY s.sort_order ASC, s.id ASC
  `).all();
  res.json(rows.map(normalizeStore));
});

router.post('/stores', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Store name is required.' });

  const now = new Date().toISOString();
  const slug = ensureUniqueSlug('stores', b.slug || name);
  const affiliateSlug = slugify(b.affiliate_slug || slug);
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM stores').get().m;

  const info = db.prepare(`
    INSERT INTO stores (
      name, slug, tagline, color, logo_url, affiliate_url, affiliate_slug,
      cta_label, promo_badge, rating, price_rating, shipping_rating,
      returns_rating, support_rating, shipping_summary, returns_summary,
      membership_name, pros, cons, best_for, description, is_featured, is_active,
      sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name,
    slug,
    String(b.tagline || ''),
    String(b.color || '#112847'),
    String(b.logo_url || ''),
    String(b.affiliate_url || ''),
    affiliateSlug,
    String(b.cta_label || `Check price at ${name}`),
    String(b.promo_badge || ''),
    Number(b.rating ?? 0),
    Number(b.price_rating ?? 0),
    Number(b.shipping_rating ?? 0),
    Number(b.returns_rating ?? 0),
    Number(b.support_rating ?? 0),
    String(b.shipping_summary || ''),
    String(b.returns_summary || ''),
    String(b.membership_name || ''),
    JSON.stringify(Array.isArray(b.pros) ? b.pros.filter(Boolean) : []),
    JSON.stringify(Array.isArray(b.cons) ? b.cons.filter(Boolean) : []),
    String(b.best_for || ''),
    String(b.description || ''),
    b.is_featured === false ? 0 : 1,
    b.is_active === false ? 0 : 1,
    Number(b.sort_order ?? maxOrder + 1),
    now,
    now
  );

  const created = db.prepare('SELECT * FROM stores WHERE id = ?').get(info.lastInsertRowid);
  syncStoreAffiliateLink(created);
  res.status(201).json(normalizeStore(created));
});

router.put('/stores/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Store not found.' });

  const b = req.body || {};
  const name = String(b.name ?? existing.name).trim();
  if (!name) return res.status(400).json({ error: 'Store name is required.' });

  const slug = b.slug === undefined ? existing.slug : ensureUniqueSlug('stores', b.slug || name, id);
  const affiliateSlug = b.affiliate_slug === undefined ? existing.affiliate_slug : slugify(b.affiliate_slug || slug);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE stores SET
      name = ?, slug = ?, tagline = ?, color = ?, logo_url = ?, affiliate_url = ?, affiliate_slug = ?,
      cta_label = ?, promo_badge = ?, rating = ?, price_rating = ?, shipping_rating = ?,
      returns_rating = ?, support_rating = ?, shipping_summary = ?, returns_summary = ?,
      membership_name = ?, pros = ?, cons = ?, best_for = ?, description = ?,
      is_featured = ?, is_active = ?, sort_order = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    slug,
    String(b.tagline ?? existing.tagline),
    String(b.color ?? existing.color),
    String(b.logo_url ?? existing.logo_url),
    String(b.affiliate_url ?? existing.affiliate_url),
    affiliateSlug,
    String(b.cta_label ?? existing.cta_label),
    String(b.promo_badge ?? existing.promo_badge),
    Number(b.rating ?? existing.rating),
    Number(b.price_rating ?? existing.price_rating),
    Number(b.shipping_rating ?? existing.shipping_rating),
    Number(b.returns_rating ?? existing.returns_rating),
    Number(b.support_rating ?? existing.support_rating),
    String(b.shipping_summary ?? existing.shipping_summary),
    String(b.returns_summary ?? existing.returns_summary),
    String(b.membership_name ?? existing.membership_name),
    JSON.stringify(Array.isArray(b.pros) ? b.pros.filter(Boolean) : safeJsonParse(existing.pros)),
    JSON.stringify(Array.isArray(b.cons) ? b.cons.filter(Boolean) : safeJsonParse(existing.cons)),
    String(b.best_for ?? existing.best_for),
    String(b.description ?? existing.description),
    b.is_featured === undefined ? existing.is_featured : (b.is_featured ? 1 : 0),
    b.is_active === undefined ? existing.is_active : (b.is_active ? 1 : 0),
    Number(b.sort_order ?? existing.sort_order),
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
  syncStoreAffiliateLink(updated);
  res.json(normalizeStore(updated));
});

router.delete('/stores/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM stores WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Store not found.' });
  res.json({ ok: true });
});

// ========================
// ARTICLES / BLOGS / REVIEWS / COMPARISONS / GUIDES CRUD
// ========================
router.get('/articles', (req, res) => {
  const rows = db.prepare(`
    SELECT a.*, s.name AS store_name, s2.name AS secondary_store_name
    FROM articles a
    LEFT JOIN stores s ON a.store_id = s.id
    LEFT JOIN stores s2 ON a.secondary_store_id = s2.id
    ORDER BY a.sort_order ASC, a.id DESC
  `).all();
  res.json(rows.map(normalizeArticle));
});

router.post('/articles', (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Article title is required.' });

  const now = new Date().toISOString();
  const slug = ensureUniqueSlug('articles', b.slug || title);
  const type = ['review', 'comparison', 'guide', 'blog'].includes(b.type) ? b.type : 'blog';
  const status = b.status === 'draft' ? 'draft' : 'published';
  const isFeaturedHero = b.is_featured_hero ? 1 : 0;

  if (isFeaturedHero) {
    db.prepare('UPDATE articles SET is_featured_hero = 0').run();
  }

  const info = db.prepare(`
    INSERT INTO articles (
      title, slug, type, excerpt, content, store_id, secondary_store_id,
      card_color, card_label, featured_image, video_url, author, read_time, rating,
      verdict, pros, cons, comparison_rows, meta_title, meta_description,
      status, show_on_home, is_featured_hero, sort_order, views,
      published_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
  `).run(
    title,
    slug,
    type,
    String(b.excerpt || ''),
    String(b.content || ''),
    b.store_id ? Number(b.store_id) : null,
    b.secondary_store_id ? Number(b.secondary_store_id) : null,
    String(b.card_color || '#0d6553'),
    String(b.card_label || ''),
    String(b.featured_image || ''),
    String(b.video_url || ''),
    String(b.author || 'LoopBuy'),
    Number(b.read_time || 5),
    b.rating !== undefined && b.rating !== '' && b.rating !== null ? Number(b.rating) : null,
    String(b.verdict || ''),
    JSON.stringify(Array.isArray(b.pros) ? b.pros.filter(Boolean) : []),
    JSON.stringify(Array.isArray(b.cons) ? b.cons.filter(Boolean) : []),
    JSON.stringify(Array.isArray(b.comparison_rows) ? b.comparison_rows : []),
    String(b.meta_title || title),
    String(b.meta_description || b.excerpt || ''),
    status,
    b.show_on_home === false ? 0 : 1,
    isFeaturedHero,
    Number(b.sort_order ?? 10),
    now,
    now,
    now
  );

  if (isFeaturedHero) {
    const site = getSetting('site', {});
    site.heroFeaturedArticleId = Number(info.lastInsertRowid);
    setSetting('site', site);
  }

  const created = db.prepare('SELECT * FROM articles WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(normalizeArticle(created));
});

router.put('/articles/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Article not found.' });

  const b = req.body || {};
  const title = String(b.title ?? existing.title).trim();
  if (!title) return res.status(400).json({ error: 'Article title is required.' });

  const slug = b.slug === undefined ? existing.slug : ensureUniqueSlug('articles', b.slug || title, id);
  const type = ['review', 'comparison', 'guide', 'blog'].includes(b.type) ? b.type : existing.type;
  const status = ['published', 'draft'].includes(b.status) ? b.status : existing.status;
  const isFeaturedHero = b.is_featured_hero === undefined
    ? existing.is_featured_hero
    : (b.is_featured_hero ? 1 : 0);

  if (isFeaturedHero) {
    db.prepare('UPDATE articles SET is_featured_hero = 0 WHERE id != ?').run(id);
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE articles SET
      title = ?, slug = ?, type = ?, excerpt = ?, content = ?, store_id = ?, secondary_store_id = ?,
      card_color = ?, card_label = ?, featured_image = ?, video_url = ?, author = ?, read_time = ?, rating = ?,
      verdict = ?, pros = ?, cons = ?, comparison_rows = ?, meta_title = ?, meta_description = ?,
      status = ?, show_on_home = ?, is_featured_hero = ?, sort_order = ?, updated_at = ?
    WHERE id = ?
  `).run(
    title,
    slug,
    type,
    String(b.excerpt ?? existing.excerpt),
    String(b.content ?? existing.content),
    b.store_id === undefined ? existing.store_id : (b.store_id ? Number(b.store_id) : null),
    b.secondary_store_id === undefined ? existing.secondary_store_id : (b.secondary_store_id ? Number(b.secondary_store_id) : null),
    String(b.card_color ?? existing.card_color),
    String(b.card_label ?? existing.card_label),
    String(b.featured_image ?? existing.featured_image),
    String(b.video_url ?? existing.video_url ?? ''),
    String(b.author ?? existing.author),
    Number(b.read_time ?? existing.read_time),
    b.rating === undefined ? existing.rating : (b.rating !== '' && b.rating !== null ? Number(b.rating) : null),
    String(b.verdict ?? existing.verdict),
    JSON.stringify(Array.isArray(b.pros) ? b.pros.filter(Boolean) : safeJsonParse(existing.pros)),
    JSON.stringify(Array.isArray(b.cons) ? b.cons.filter(Boolean) : safeJsonParse(existing.cons)),
    JSON.stringify(Array.isArray(b.comparison_rows) ? b.comparison_rows : safeJsonParse(existing.comparison_rows)),
    String(b.meta_title ?? existing.meta_title),
    String(b.meta_description ?? existing.meta_description),
    status,
    b.show_on_home === undefined ? existing.show_on_home : (b.show_on_home ? 1 : 0),
    isFeaturedHero,
    Number(b.sort_order ?? existing.sort_order),
    now,
    id
  );

  if (isFeaturedHero) {
    const site = getSetting('site', {});
    site.heroFeaturedArticleId = id;
    setSetting('site', site);
  }

  const updated = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  res.json(normalizeArticle(updated));
});

router.delete('/articles/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM articles WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Article not found.' });
  res.json({ ok: true });
});

// ========================
// AFFILIATE LINKS & CLICKS
// ========================
router.get('/links', (req, res) => {
  const rows = db.prepare(`
    SELECT al.*, s.name AS store_name
    FROM affiliate_links al
    LEFT JOIN stores s ON al.store_id = s.id
    ORDER BY al.clicks DESC, al.id DESC
  `).all();
  res.json(rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) })));
});

router.post('/links', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const destinationUrl = String(b.destination_url || '').trim();
  if (!name || !destinationUrl) {
    return res.status(400).json({ error: 'Link name and destination URL are required.' });
  }
  const slug = ensureUniqueSlug('affiliate_links', b.slug || name);
  const now = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO affiliate_links (name, slug, destination_url, store_id, cta_text, notes, is_active, clicks, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    name,
    slug,
    destinationUrl,
    b.store_id ? Number(b.store_id) : null,
    String(b.cta_text || 'Check Current Deals'),
    String(b.notes || ''),
    b.is_active === false ? 0 : 1,
    now,
    now
  );

  const created = db.prepare('SELECT * FROM affiliate_links WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ ...created, is_active: Boolean(created.is_active) });
});

router.put('/links/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM affiliate_links WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Affiliate link not found.' });

  const b = req.body || {};
  const name = String(b.name ?? existing.name).trim();
  const destinationUrl = String(b.destination_url ?? existing.destination_url).trim();
  if (!name || !destinationUrl) {
    return res.status(400).json({ error: 'Link name and destination URL are required.' });
  }
  const slug = b.slug === undefined ? existing.slug : ensureUniqueSlug('affiliate_links', b.slug || name, id);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE affiliate_links SET
      name = ?, slug = ?, destination_url = ?, store_id = ?, cta_text = ?, notes = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    slug,
    destinationUrl,
    b.store_id === undefined ? existing.store_id : (b.store_id ? Number(b.store_id) : null),
    String(b.cta_text ?? existing.cta_text),
    String(b.notes ?? existing.notes),
    b.is_active === undefined ? existing.is_active : (b.is_active ? 1 : 0),
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM affiliate_links WHERE id = ?').get(id);
  if (updated?.store_id) {
    const store = db.prepare('SELECT name, affiliate_slug FROM stores WHERE id = ?').get(updated.store_id);
    if (store && store.affiliate_slug === updated.slug) {
      db.prepare('UPDATE stores SET affiliate_url = ?, updated_at = ? WHERE id = ?').run(updated.destination_url, now, updated.store_id);
      updateStoreLinkEntry(updated.slug, store.name, updated.destination_url);
    }
  }
  res.json({ ...updated, is_active: Boolean(updated.is_active) });
});

router.delete('/links/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM affiliate_links WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Affiliate link not found.' });
  res.json({ ok: true });
});

router.get('/clicks', (req, res) => {
  const rows = db.prepare(`
    SELECT ac.*, al.name AS link_name, al.slug AS link_slug, s.name AS store_name
    FROM affiliate_clicks ac
    LEFT JOIN affiliate_links al ON ac.link_id = al.id
    LEFT JOIN stores s ON ac.store_id = s.id
    ORDER BY ac.id DESC
    LIMIT 100
  `).all();
  res.json(rows);
});

// ========================
// PAGES CRUD (About, Disclosure, Privacy, Contact + Custom Pages)
// ========================
router.get('/pages', (req, res) => {
  const rows = db.prepare('SELECT * FROM pages ORDER BY is_system DESC, id ASC').all();
  res.json(rows.map((p) => ({
    ...p,
    is_system: Boolean(p.is_system),
    is_published: Boolean(p.is_published)
  })));
});

router.post('/pages', (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Page title is required.' });

  const slug = ensureUniqueSlug('pages', b.slug || title);
  const now = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO pages (slug, title, subtitle, content, meta_title, meta_description, is_system, is_published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    slug,
    title,
    String(b.subtitle || ''),
    String(b.content || ''),
    String(b.meta_title || title),
    String(b.meta_description || b.subtitle || ''),
    b.is_published === false ? 0 : 1,
    now
  );

  const created = db.prepare('SELECT * FROM pages WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ ...created, is_system: Boolean(created.is_system), is_published: Boolean(created.is_published) });
});

router.put('/pages/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Page not found.' });

  const b = req.body || {};
  const title = String(b.title ?? existing.title).trim();
  if (!title) return res.status(400).json({ error: 'Page title is required.' });

  const slug = existing.is_system ? existing.slug : ensureUniqueSlug('pages', b.slug || title, id);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE pages SET
      slug = ?, title = ?, subtitle = ?, content = ?, meta_title = ?, meta_description = ?, is_published = ?, updated_at = ?
    WHERE id = ?
  `).run(
    slug,
    title,
    String(b.subtitle ?? existing.subtitle),
    String(b.content ?? existing.content),
    String(b.meta_title ?? existing.meta_title),
    String(b.meta_description ?? existing.meta_description),
    b.is_published === undefined ? existing.is_published : (b.is_published ? 1 : 0),
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  res.json({ ...updated, is_system: Boolean(updated.is_system), is_published: Boolean(updated.is_published) });
});

router.delete('/pages/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM pages WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Page not found.' });
  if (existing.is_system) return res.status(400).json({ error: 'System pages cannot be deleted, only edited.' });
  db.prepare('DELETE FROM pages WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ========================
// SITE SETTINGS & MENUS
// ========================
router.get('/settings', (req, res) => {
  res.json({
    site: getSetting('site', {}),
    navItems: getSetting('nav_items', []),
    footerLinks: getSetting('footer_links', [])
  });
});

router.put('/settings/site', (req, res) => {
  const current = getSetting('site', {});
  const next = { ...current, ...(req.body || {}) };
  setSetting('site', next);

  // Keep featured hero article synced if changed here
  if (next.heroFeaturedArticleId) {
    db.prepare('UPDATE articles SET is_featured_hero = 0').run();
    db.prepare('UPDATE articles SET is_featured_hero = 1 WHERE id = ?').run(Number(next.heroFeaturedArticleId));
  }

  res.json(next);
});

router.put('/settings/menus', (req, res) => {
  const { navItems, footerLinks } = req.body || {};
  if (Array.isArray(navItems)) {
    setSetting('nav_items', navItems.map((item, idx) => ({
      id: item.id || `nav-${idx + 1}`,
      label: String(item.label || 'Link'),
      url: String(item.url || '/'),
      visible: item.visible !== false,
      order: idx + 1
    })));
  }
  if (Array.isArray(footerLinks)) {
    setSetting('footer_links', footerLinks.map((item, idx) => ({
      id: item.id || `foot-${idx + 1}`,
      label: String(item.label || 'Link'),
      url: String(item.url || '/'),
      visible: item.visible !== false,
      order: idx + 1
    })));
  }
  res.json({
    navItems: getSetting('nav_items', []),
    footerLinks: getSetting('footer_links', [])
  });
});

// ========================
// INBOX MESSAGES & SUBSCRIBERS
// ========================
router.get('/messages', (req, res) => {
  const rows = db.prepare('SELECT * FROM contact_messages ORDER BY id DESC').all();
  res.json(rows.map((m) => ({ ...m, is_read: Boolean(m.is_read) })));
});

router.patch('/messages/:id', (req, res) => {
  const id = Number(req.params.id);
  const isRead = req.body?.is_read ? 1 : 0;
  db.prepare('UPDATE contact_messages SET is_read = ? WHERE id = ?').run(isRead, id);
  res.json({ ok: true });
});

router.delete('/messages/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM contact_messages WHERE id = ?').run(id);
  res.json({ ok: true });
});

router.get('/subscribers', (req, res) => {
  const rows = db.prepare('SELECT * FROM subscribers ORDER BY id DESC').all();
  res.json(rows);
});

router.delete('/subscribers/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM subscribers WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ========================
// MODERATED READER COMMENTS
// ========================
router.get('/comments', (req, res) => {
  const rows = db.prepare(`
    SELECT c.*, a.title AS article_title, a.slug AS article_slug
    FROM comments c
    LEFT JOIN articles a ON c.article_id = a.id
    ORDER BY (CASE WHEN c.status = 'pending' THEN 0 ELSE 1 END), c.id DESC
  `).all();
  res.json(rows);
});

router.patch('/comments/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM comments WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Comment not found.' });
  const nextStatus = ['approved', 'pending', 'rejected'].includes(req.body?.status)
    ? req.body.status
    : existing.status;
  const nextReply = req.body?.reply === undefined ? existing.reply : String(req.body.reply || '').trim();
  db.prepare('UPDATE comments SET status = ?, reply = ? WHERE id = ?').run(nextStatus, nextReply, id);
  res.json({ ok: true });
});

router.delete('/comments/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM comments WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ========================
// MEDIA LIBRARY (IMAGE UPLOAD)
// ========================
router.get('/media', (req, res) => {
  const files = fs.readdirSync(uploadsDir)
    .filter((f) => /\.(png|jpe?g|webp|gif|svg)$/i.test(f))
    .map((filename) => {
      const stat = fs.statSync(path.join(uploadsDir, filename));
      return {
        filename,
        url: `/uploads/${filename}`,
        size: stat.size,
        createdAt: stat.birthtime.toISOString()
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(files);
});

router.post('/media', (req, res) => {
  const { filename = 'image.png', dataUrl = '' } = req.body || {};
  const match = String(dataUrl).match(/^data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Invalid image payload. Supported: PNG, JPG, WEBP, GIF, SVG.' });
  }

  const mime = match[1];
  const extMap = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/svg+xml': '.svg'
  };
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length > 5 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
  }

  const safeBase = slugify(path.parse(String(filename)).name).slice(0, 40) || 'asset';
  const uniqueName = `${safeBase}-${crypto.randomBytes(4).toString('hex')}${extMap[mime]}`;
  fs.writeFileSync(path.join(uploadsDir, uniqueName), buf);

  res.status(201).json({
    filename: uniqueName,
    url: `/uploads/${uniqueName}`,
    size: buf.length,
    createdAt: new Date().toISOString()
  });
});

router.delete('/media/:filename', (req, res) => {
  const cleanName = path.basename(String(req.params.filename || ''));
  const fullPath = path.join(uploadsDir, cleanName);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found.' });
  }
  fs.unlinkSync(fullPath);
  res.json({ ok: true });
});

export default router;
