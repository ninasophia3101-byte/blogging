import { marked } from 'marked';
import { db } from './db.js';

marked.setOptions({
  gfm: true,
  breaks: false
});

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url, fallback = '#') {
  const val = String(url ?? '').trim();
  if (!val) return fallback;
  if (val.startsWith('/') || val.startsWith('#')) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return val;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Render Markdown content and replace [[cta:slug]] or [[store:slug]] shortcodes
 * with rich affiliate call-to-action cards tied to tracked /go/:slug links.
 */
export function renderArticleContent(markdown, articleSlug = '') {
  const raw = String(markdown || '');
  const ctaMatches = [];

  // Temporarily replace [[cta:slug]] or [[cta:slug|Custom Label]] shortcodes with placeholders
  const tokenized = raw.replace(/\[\[(cta|store):([a-zA-Z0-9_-]+)(?:\|([^\]]+))?\]\]/g, (_, kind, slug, customLabel) => {
    const token = `<!--CTA_TOKEN_${ctaMatches.length}-->`;
    ctaMatches.push({ kind, slug: slug.toLowerCase(), customLabel: customLabel?.trim() || '' });
    return `\n\n${token}\n\n`;
  });

  let html = marked.parse(tokenized);

  // Replace CTA placeholders with tracked affiliate CTA cards
  ctaMatches.forEach((item, idx) => {
    const token = `<!--CTA_TOKEN_${idx}-->`;
    const link = db.prepare(`
      SELECT al.*, s.name AS store_name, s.color AS store_color, s.promo_badge AS store_promo, s.tagline AS store_tagline, s.rating AS store_rating
      FROM affiliate_links al
      LEFT JOIN stores s ON al.store_id = s.id
      WHERE al.slug = ? AND al.is_active = 1
      LIMIT 1
    `).get(item.slug);

    let replacement = '';
    if (link) {
      const href = `/go/${encodeURIComponent(link.slug)}${articleSlug ? `?from=${encodeURIComponent(articleSlug)}` : ''}`;
      const label = item.customLabel || link.cta_text || `Visit ${link.store_name || link.name}`;
      const badge = link.store_promo ? `<span class="cta-badge">${escapeHtml(link.store_promo)}</span>` : '';
      const accent = /^#[0-9a-fA-F]{3,8}$/.test(link.store_color || '') ? link.store_color : '#0d2440';
      const titleText = link.store_name ? `${link.store_name} — Official Storefront` : link.name;
      const subText = link.store_tagline || link.notes || 'Check current pricing, shipping options, and live deals.';
      replacement = `
        <aside class="affiliate-cta-box" style="--cta-accent: ${accent}">
          <div class="affiliate-cta-info">
            ${badge}
            <div class="affiliate-cta-title">${escapeHtml(titleText)}</div>
            <p class="affiliate-cta-desc">${escapeHtml(subText)}</p>
          </div>
          <a class="affiliate-cta-btn" href="${escapeHtml(href)}" target="_blank" rel="nofollow sponsored noopener">
            ${escapeHtml(label)} &rarr;
          </a>
        </aside>
      `;
    } else {
      const store = db.prepare('SELECT * FROM stores WHERE slug = ? AND is_active = 1 LIMIT 1').get(item.slug);
      if (store && store.affiliate_url) {
        const href = store.affiliate_slug
          ? `/go/${encodeURIComponent(store.affiliate_slug)}${articleSlug ? `?from=${encodeURIComponent(articleSlug)}` : ''}`
          : sanitizeUrl(store.affiliate_url);
        const label = item.customLabel || store.cta_label || `Shop at ${store.name}`;
        const accent = /^#[0-9a-fA-F]{3,8}$/.test(store.color || '') ? store.color : '#0d2440';
        replacement = `
          <aside class="affiliate-cta-box" style="--cta-accent: ${accent}">
            <div class="affiliate-cta-info">
              ${store.promo_badge ? `<span class="cta-badge">${escapeHtml(store.promo_badge)}</span>` : ''}
              <div class="affiliate-cta-title">${escapeHtml(store.name)}</div>
              <p class="affiliate-cta-desc">${escapeHtml(store.tagline)}</p>
            </div>
            <a class="affiliate-cta-btn" href="${escapeHtml(href)}" target="_blank" rel="nofollow sponsored noopener">
              ${escapeHtml(label)} &rarr;
            </a>
          </aside>
        `;
      }
    }
    html = html.replace(token, replacement);
  });

  // Ensure external links open safely
  html = html.replace(/<a href="(https?:\/\/[^"]+)"/gi, '<a href="$1" target="_blank" rel="nofollow sponsored noopener"');

  return html;
}
