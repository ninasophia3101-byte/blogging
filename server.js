import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, getSetting, uploadsDir } from './src/db.js';
import { seedIfNeeded } from './src/seed.js';
import { sanitizeUrl } from './src/renderer.js';
import { getStoreLinkEntry } from './src/storeLinks.js';
import {
  renderLayout,
  renderHomePage,
  renderArchivePage,
  renderArticlePage,
  renderStoreDetailPage,
  renderSearchPage,
  renderStaticPage,
  renderNotFoundPage
} from './src/views.js';
import adminApiRouter from './src/adminApi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
seedIfNeeded();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Static public assets & uploaded media
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

app.get('/favicon.ico', (req, res) => {
  res.type('image/svg+xml').sendFile(path.join(__dirname, 'public', 'favicon.svg'));
});

function getSiteBundle() {
  return {
    site: getSetting('site', {}),
    navItems: getSetting('nav_items', []),
    footerLinks: getSetting('footer_links', [])
  };
}

function queryArticlesByType(type, limit = 50, homeOnly = false) {
  const whereHome = homeOnly ? 'AND a.show_on_home = 1' : '';
  return db.prepare(`
    SELECT a.*, s.name AS store_name, s.color AS store_color
    FROM articles a
    LEFT JOIN stores s ON a.store_id = s.id
    WHERE a.status = 'published' AND a.type = ? ${whereHome}
    ORDER BY a.sort_order ASC, a.id DESC
    LIMIT ?
  `).all(type, limit);
}

// ==========================================
// HIDDEN ADMIN API & ADMIN SPA (/admin)
// ==========================================
app.use('/api/admin', adminApiRouter);

const adminDistDir = path.join(__dirname, 'admin-dist');
app.use('/admin', express.static(adminDistDir));

app.get(['/admin', '/admin/*splat'], (req, res) => {
  const indexFile = path.join(adminDistDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    return res.sendFile(indexFile);
  }
  res.status(503).send('Admin bundle is not built yet. Run "npm run build:admin" first.');
});

// ==========================================
// TRACKED AFFILIATE REDIRECTS (/go/:slug)
// ==========================================
app.get('/go/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const link = db.prepare('SELECT * FROM affiliate_links WHERE slug = ? AND is_active = 1 LIMIT 1').get(slug);
  const configEntry = getStoreLinkEntry(slug);

  let targetUrl = configEntry?.url || link?.destination_url;
  let linkId = link?.id || null;
  let storeId = link?.store_id || null;

  if (!targetUrl) {
    const store = db.prepare('SELECT * FROM stores WHERE (affiliate_slug = ? OR slug = ?) AND is_active = 1 LIMIT 1').get(slug, slug);
    if (store?.affiliate_url) {
      targetUrl = store.affiliate_url;
      storeId = store.id;
    }
  }

  if (!targetUrl) {
    return res.status(404).redirect('/');
  }

  const safeTarget = sanitizeUrl(targetUrl, '');
  if (!safeTarget || safeTarget === '#') {
    return res.status(404).redirect('/');
  }

  try {
    const now = new Date().toISOString();
    if (linkId) {
      db.prepare('UPDATE affiliate_links SET clicks = clicks + 1 WHERE id = ?').run(linkId);
      const ipHash = crypto
        .createHash('sha256')
        .update(String(req.ip || req.socket?.remoteAddress || ''))
        .digest('hex')
        .slice(0, 16);

      db.prepare(`
        INSERT INTO affiliate_clicks (link_id, store_id, article_slug, referrer, user_agent, ip_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        linkId,
        storeId,
        String(req.query.from || ''),
        String(req.get('referer') || ''),
        String(req.get('user-agent') || '').slice(0, 200),
        ipHash,
        now
      );
    }
  } catch (err) {
    console.error('Failed to log affiliate click:', err);
  }

  res.redirect(302, safeTarget);
});

// ==========================================
// PUBLIC FORM SUBMISSIONS & SEO FILES
// ==========================================
app.post('/api/track-click', (req, res) => {
  try {
    const slug = String(req.body?.slug || '').trim().toLowerCase();
    const from = String(req.body?.from || '').trim();
    if (!slug) return res.status(204).end();

    const link = db.prepare('SELECT id, store_id FROM affiliate_links WHERE slug = ? AND is_active = 1 LIMIT 1').get(slug);
    if (link) {
      db.prepare('UPDATE affiliate_links SET clicks = clicks + 1 WHERE id = ?').run(link.id);
      const ipHash = crypto
        .createHash('sha256')
        .update(String(req.ip || req.socket?.remoteAddress || ''))
        .digest('hex')
        .slice(0, 16);
      db.prepare(`
        INSERT INTO affiliate_clicks (link_id, store_id, article_slug, referrer, user_agent, ip_hash, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        link.id,
        link.store_id || null,
        from,
        String(req.get('referer') || ''),
        String(req.get('user-agent') || '').slice(0, 200),
        ipHash,
        new Date().toISOString()
      );
    }
  } catch (err) {
    console.error('Click beacon error:', err);
  }
  res.status(204).end();
});

app.post('/api/contact', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();

  if (!name || !email || !message || !email.includes('@')) {
    return res.redirect('/contact?status=error');
  }

  db.prepare(`
    INSERT INTO contact_messages (name, email, subject, message, is_read, created_at)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(name, email, subject, message, new Date().toISOString());

  res.redirect('/contact?status=sent');
});

app.post('/api/comments', (req, res) => {
  const articleSlug = String(req.body?.article_slug || '').trim();
  const authorName = String(req.body?.author_name || '').trim().slice(0, 80);
  const body = String(req.body?.body || '').trim().slice(0, 1000);
  const article = db.prepare("SELECT id, slug FROM articles WHERE slug = ? AND status = 'published'").get(articleSlug);

  if (!article) return res.redirect('/');
  if (!authorName || !body) {
    return res.redirect(`/article/${encodeURIComponent(article.slug)}?comment=error#comments`);
  }

  db.prepare(`
    INSERT INTO comments (article_id, author_name, body, reply, status, created_at)
    VALUES (?, ?, ?, '', 'pending', ?)
  `).run(article.id, authorName, body, new Date().toISOString());

  res.redirect(`/article/${encodeURIComponent(article.slug)}?comment=submitted#comments`);
});

app.post('/api/subscribe', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.redirect('/?newsletter=error');
  }
  db.prepare(`
    INSERT OR IGNORE INTO subscribers (email, created_at)
    VALUES (?, ?)
  `).run(email, new Date().toISOString());

  res.redirect('/?newsletter=ok');
});

function getResolvedBaseUrl(req, site) {
  const configured = String(site?.baseUrl || '').trim().replace(/\/+$/, '');
  if (configured && !configured.includes('localhost')) {
    return configured;
  }
  const host = req.get('host');
  if (host) {
    return `${req.protocol}://${host}`;
  }
  return configured || `http://localhost:${PORT}`;
}

app.get('/robots.txt', (req, res) => {
  const { site } = getSiteBundle();
  const baseUrl = getResolvedBaseUrl(req, site);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const { site } = getSiteBundle();
  const baseUrl = getResolvedBaseUrl(req, site);

  const urls = [
    '/',
    '/reviews',
    '/comparisons',
    '/guides',
    '/blog',
    '/stores'
  ];

  const articles = db.prepare("SELECT slug, updated_at FROM articles WHERE status = 'published'").all();
  const stores = db.prepare('SELECT slug, updated_at FROM stores WHERE is_active = 1').all();
  const pages = db.prepare('SELECT slug, is_system, updated_at FROM pages WHERE is_published = 1').all();

  const entries = [
    ...urls.map((u) => ({ loc: `${baseUrl}${u}`, lastmod: '' })),
    ...articles.map((a) => ({ loc: `${baseUrl}/article/${a.slug}`, lastmod: a.updated_at?.slice(0, 10) || '' })),
    ...stores.map((s) => ({ loc: `${baseUrl}/store/${s.slug}`, lastmod: s.updated_at?.slice(0, 10) || '' })),
    ...pages.map((p) => ({
      loc: `${baseUrl}${p.is_system ? `/${p.slug}` : `/page/${p.slug}`}`,
      lastmod: p.updated_at?.slice(0, 10) || ''
    }))
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>`;

  res.type('application/xml').send(xml);
});

app.get('/feed.xml', (req, res) => {
  const { site } = getSiteBundle();
  const baseUrl = getResolvedBaseUrl(req, site);
  const articles = db.prepare("SELECT title, slug, excerpt, published_at, updated_at FROM articles WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 50").all();
  const escXml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escXml(site.siteName || 'LoopBuy Blogs')}</title>
    <link>${escXml(baseUrl)}/</link>
    <description>${escXml(site.defaultMetaDescription || site.tagline || '')}</description>
    <language>en-us</language>
${articles.map((a) => `    <item>
      <title>${escXml(a.title)}</title>
      <link>${escXml(baseUrl)}/article/${escXml(a.slug)}</link>
      <guid>${escXml(baseUrl)}/article/${escXml(a.slug)}</guid>
      <pubDate>${new Date(a.published_at || a.updated_at || Date.now()).toUTCString()}</pubDate>
      <description>${escXml(a.excerpt)}</description>
    </item>`).join('\n')}
  </channel>
</rss>`;
  res.type('application/rss+xml').send(rss);
});

// ==========================================
// PUBLIC SSR BLOGGING SITE ROUTES
// ==========================================
app.get('/', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();

  let featuredArticle = null;
  if (site.heroFeaturedArticleId) {
    featuredArticle = db.prepare("SELECT * FROM articles WHERE id = ? AND status = 'published'").get(Number(site.heroFeaturedArticleId));
  }
  if (!featuredArticle) {
    featuredArticle = db.prepare("SELECT * FROM articles WHERE is_featured_hero = 1 AND status = 'published' LIMIT 1").get();
  }
  if (!featuredArticle) {
    featuredArticle = db.prepare("SELECT * FROM articles WHERE type = 'comparison' AND status = 'published' ORDER BY id ASC LIMIT 1").get();
  }

  const reviews = queryArticlesByType('review', Number(site.latestReviewsLimit || 8), true);
  const guides = queryArticlesByType('guide', Number(site.buyingGuidesLimit || 6), true);
  const comparisons = site.showComparisonsSection
    ? queryArticlesByType('comparison', Number(site.comparisonsSectionLimit || 4), true)
    : [];
  const blogs = site.showBlogSection !== false
    ? queryArticlesByType('blog', Number(site.blogSectionLimit || 6), true)
    : [];

  const bodyHtml = renderHomePage({
    site,
    featuredArticle,
    reviews,
    guides,
    comparisons,
    blogs,
    newsletterStatus: String(req.query.newsletter || '')
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/',
    bodyHtml
  }));
});

app.get('/reviews', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const reviews = queryArticlesByType('review', 100);
  const stores = db.prepare('SELECT * FROM stores WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();

  const bodyHtml = renderArchivePage({
    title: 'Store Reviews',
    subtitle: 'In-depth evaluations of US online retailers covering pricing, delivery speed, returns, and customer support.',
    articles: reviews,
    stores,
    emptyText: 'No store reviews published yet.'
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/reviews',
    pageTitle: 'Store Reviews',
    bodyHtml
  }));
});

app.get('/comparisons', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const comparisons = db.prepare(`
    SELECT a.*, s.name AS store_name, s.color AS store_color
    FROM articles a
    LEFT JOIN stores s ON a.store_id = s.id
    WHERE a.status = 'published' AND (a.type = 'comparison' OR a.secondary_store_id IS NOT NULL)
    ORDER BY a.sort_order ASC, a.id DESC
    LIMIT 100
  `).all();

  const bodyHtml = renderArchivePage({
    title: 'Store Comparisons',
    subtitle: 'Side-by-side comparisons of major stores so you know how they differ before you buy.',
    articles: comparisons,
    emptyText: 'No comparisons published yet.'
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/comparisons',
    pageTitle: 'Store Comparisons',
    bodyHtml
  }));
});

app.get('/guides', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const guides = queryArticlesByType('guide', 100);

  const bodyHtml = renderArchivePage({
    title: 'Buying Guides',
    subtitle: 'Quick, practical checklists to help you avoid fake reviews, hidden shipping fees, and return traps.',
    articles: guides,
    emptyText: 'No buying guides published yet.'
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/guides',
    pageTitle: 'Buying Guides',
    bodyHtml
  }));
});

app.get('/blog', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const blogs = queryArticlesByType('blog', 100);

  const bodyHtml = renderArchivePage({
    title: 'Blog',
    subtitle: 'Store comparisons and shopping guides.',
    articles: blogs,
    emptyText: 'No blog posts published yet.'
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/blog',
    pageTitle: 'Blog',
    bodyHtml
  }));
});

app.get('/stores', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const stores = db.prepare('SELECT * FROM stores WHERE is_active = 1 ORDER BY sort_order ASC, id ASC').all();

  const bodyHtml = renderArchivePage({
    title: 'All Reviewed Stores',
    subtitle: 'Browse every retailer directory profile, rating breakdown, and verified affiliate deal.',
    articles: [],
    stores,
    emptyText: ''
  });

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: '/stores',
    pageTitle: 'Stores',
    bodyHtml
  }));
});

app.get('/store/:slug', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const store = db.prepare('SELECT * FROM stores WHERE slug = ? AND is_active = 1').get(req.params.slug);

  if (!store) {
    return res.status(404).send(renderLayout({
      site,
      navItems,
      footerLinks,
      pageTitle: 'Store Not Found',
      bodyHtml: renderNotFoundPage()
    }));
  }

  const articles = db.prepare(`
    SELECT a.*, s.name AS store_name, s.color AS store_color
    FROM articles a
    LEFT JOIN stores s ON a.store_id = s.id
    WHERE a.status = 'published' AND (a.store_id = ? OR a.secondary_store_id = ?)
    ORDER BY a.sort_order ASC, a.id DESC
  `).all(store.id, store.id);

  const baseOrigin = getResolvedBaseUrl(req, site);
  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: `/store/${store.slug}`,
    canonicalUrl: `${baseOrigin}/store/${store.slug}`,
    pageTitle: `${store.name} Store Profile`,
    metaDescription: store.tagline,
    bodyHtml: renderStoreDetailPage({ store, articles })
  }));
});

app.get('/article/:slug', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const article = db.prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published'").get(req.params.slug);

  if (!article) {
    return res.status(404).send(renderLayout({
      site,
      navItems,
      footerLinks,
      pageTitle: 'Article Not Found',
      bodyHtml: renderNotFoundPage()
    }));
  }

  // Track article views
  db.prepare('UPDATE articles SET views = views + 1 WHERE id = ?').run(article.id);

  const store = article.store_id
    ? db.prepare('SELECT * FROM stores WHERE id = ?').get(article.store_id)
    : null;
  const secondaryStore = article.secondary_store_id
    ? db.prepare('SELECT * FROM stores WHERE id = ?').get(article.secondary_store_id)
    : null;

  const relatedArticles = db.prepare(`
    SELECT a.*, s.name AS store_name, s.color AS store_color
    FROM articles a
    LEFT JOIN stores s ON a.store_id = s.id
    WHERE a.status = 'published' AND a.id != ?
    ORDER BY (CASE WHEN a.type = ? THEN 0 ELSE 1 END), a.sort_order ASC, a.id DESC
    LIMIT 2
  `).all(article.id, article.type);

  const comments = db.prepare("SELECT * FROM comments WHERE article_id = ? AND status = 'approved' ORDER BY id ASC").all(article.id);

  const activeMap = {
    review: '/reviews',
    comparison: '/comparisons',
    guide: '/guides',
    blog: '/blog'
  };

  const baseOrigin = getResolvedBaseUrl(req, site);
  const articleUrl = `${baseOrigin}/article/${article.slug}`;
  const ogImage = article.featured_image || '/images/hero-shopping.jpg';
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.meta_title || article.title,
    description: article.meta_description || article.excerpt,
    image: ogImage.startsWith('http') ? ogImage : `${baseOrigin}${ogImage}`,
    author: {
      '@type': 'Organization',
      name: 'LoopBuy',
      url: baseOrigin
    },
    publisher: {
      '@type': 'Organization',
      name: site.siteName || 'LoopBuy Blogs',
      url: baseOrigin
    },
    datePublished: article.published_at || article.created_at,
    dateModified: article.updated_at || article.published_at,
    mainEntityOfPage: articleUrl
  };

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: activeMap[article.type] || '/',
    canonicalUrl: articleUrl,
    ogType: 'article',
    ogImage,
    schemaJson: articleSchema,
    pageTitle: article.meta_title || article.title,
    metaDescription: article.meta_description || article.excerpt,
    bodyHtml: renderArticlePage({
      article,
      store,
      secondaryStore,
      relatedArticles,
      comments,
      commentStatus: String(req.query.comment || '')
    })
  }));
});

app.get('/search', (req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  const q = String(req.query.q || '').trim();
  let articles = [];
  let stores = [];

  if (q) {
    const like = `%${q}%`;
    articles = db.prepare(`
      SELECT a.*, s.name AS store_name, s.color AS store_color
      FROM articles a
      LEFT JOIN stores s ON a.store_id = s.id
      WHERE a.status = 'published'
        AND (a.title LIKE ? OR a.excerpt LIKE ? OR a.content LIKE ? OR a.card_label LIKE ?)
      ORDER BY a.sort_order ASC, a.id DESC
    `).all(like, like, like, like);

    stores = db.prepare(`
      SELECT * FROM stores
      WHERE is_active = 1 AND (name LIKE ? OR tagline LIKE ? OR best_for LIKE ? OR description LIKE ?)
      ORDER BY sort_order ASC, id ASC
    `).all(like, like, like, like);
  }

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    searchQuery: q,
    pageTitle: q ? `Search: ${q}` : 'Search',
    bodyHtml: renderSearchPage({ query: q, articles, stores })
  }));
});

// System & Custom Pages
app.get(['/about', '/affiliate-disclosure', '/privacy-policy', '/contact', '/terms'], (req, res) => {
  const slug = req.path.slice(1);
  const { site, navItems, footerLinks } = getSiteBundle();
  const page = db.prepare('SELECT * FROM pages WHERE slug = ? AND is_published = 1').get(slug);

  if (!page) {
    return res.status(404).send(renderLayout({
      site,
      navItems,
      footerLinks,
      pageTitle: 'Page Not Found',
      bodyHtml: renderNotFoundPage()
    }));
  }

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: `/${slug}`,
    pageTitle: page.meta_title || page.title,
    metaDescription: page.meta_description || page.subtitle,
    bodyHtml: renderStaticPage({
      page,
      site,
      contactStatus: String(req.query.status || '')
    })
  }));
});

app.get(['/page/:slug', '/:slug'], (req, res, next) => {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  if (!slug || slug === 'admin' || slug.startsWith('api')) return next();

  const { site, navItems, footerLinks } = getSiteBundle();
  const page = db.prepare('SELECT * FROM pages WHERE slug = ? AND is_published = 1').get(slug);
  if (!page) return next();

  res.send(renderLayout({
    site,
    navItems,
    footerLinks,
    activePath: req.path,
    pageTitle: page.meta_title || page.title,
    metaDescription: page.meta_description || page.subtitle,
    bodyHtml: renderStaticPage({ page, site })
  }));
});

// 404 Fallback
app.use((req, res) => {
  const { site, navItems, footerLinks } = getSiteBundle();
  res.status(404).send(renderLayout({
    site,
    navItems,
    footerLinks,
    pageTitle: 'Page Not Found',
    bodyHtml: renderNotFoundPage()
  }));
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`SmartStore Reviews server listening on http://localhost:${PORT}`);
  });
}

export default app;
