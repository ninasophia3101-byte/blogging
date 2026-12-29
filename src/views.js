import { escapeHtml, sanitizeUrl, renderArticleContent } from './renderer.js';
import { safeJsonParse } from './db.js';
import { getStoreLinkEntry } from './storeLinks.js';

function resolveStoreOutboundHref(store) {
  const slug = store?.affiliate_slug || store?.slug || '';
  const cfg = slug ? getStoreLinkEntry(slug) : null;
  const candidate = cfg?.url || store?.affiliate_url || '';
  const safe = sanitizeUrl(candidate, '');
  if (safe && safe !== '#') return safe;
  return slug ? `/go/${encodeURIComponent(slug)}` : '#';
}

function safeColor(color, fallback = '#0d2440') {
  const c = String(color || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : fallback;
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return '';
  }
}

function typeLabel(type) {
  switch (type) {
    case 'review': return 'Store Review';
    case 'comparison': return 'Comparison';
    case 'guide': return 'Buying Guide';
    case 'blog': return 'Blog Article';
    default: return 'Article';
  }
}

export function renderArticleCard(article) {
  const bannerColor = safeColor(article.card_color || article.store_color, '#0d6553');
  const label = article.card_label || article.store_name || typeLabel(article.type);
  const hasImg = Boolean(article.featured_image);
  const imgHtml = hasImg
    ? `<img class="card-banner-img" src="${escapeHtml(sanitizeUrl(article.featured_image))}" alt="${escapeHtml(article.title)}" loading="lazy" />`
    : '';

  const ratingHtml = Number(article.rating) > 0
    ? `<span class="card-rating-pill">&#9733; ${Number(article.rating).toFixed(1)}</span>`
    : '';

  const readTimeText = `${Number(article.read_time || 4)} min read`;
  const pubDate = formatDate(article.published_at || article.created_at);
  const metaLeft = pubDate ? `${pubDate} &bull; ${readTimeText}` : readTimeText;
  const ctaCue = article.type === 'comparison' || article.secondary_store_id
    ? 'Compare side by side &rarr;'
    : article.type === 'guide'
      ? 'Read guide &rarr;'
      : 'Read more &rarr;';

  return `
    <a class="article-card" href="/article/${encodeURIComponent(article.slug)}">
      <div class="card-banner ${hasImg ? 'has-image' : ''}" style="--card-bg: ${bannerColor}">
        ${imgHtml}
        <span class="card-banner-label">${escapeHtml(label)}</span>
        ${ratingHtml}
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(article.title)}</h3>
        <p class="card-excerpt">${escapeHtml(article.excerpt)}</p>
        <div class="card-meta-row">
          <span>${metaLeft}</span>
          <span class="card-read-arrow">${ctaCue}</span>
        </div>
      </div>
    </a>
  `;
}

export function renderLayout({
  site,
  navItems,
  footerLinks,
  activePath = '/',
  canonicalUrl = '',
  ogType = 'website',
  ogImage = '/images/hero-shopping.jpg',
  schemaJson = null,
  searchQuery = '',
  pageTitle = '',
  metaDescription = '',
  bodyHtml = ''
}) {
  const title = pageTitle
    ? `${pageTitle} — ${site.defaultMetaTitleSuffix || site.siteName || 'LoopBuy Blogs'}`
    : `${site.siteName || 'LoopBuy Blogs'} — ${site.heroHeadline || 'Store Comparisons & Buying Guides'}`;

  const description = metaDescription || site.defaultMetaDescription || site.tagline || '';
  const baseOrigin = String(site.baseUrl || 'https://www.loopbuyblogs.com').replace(/\/+$/, '');
  const resolvedCanonical = canonicalUrl || `${baseOrigin}${activePath === '/' ? '/' : activePath}`;
  const resolvedOgImage = ogImage.startsWith('http') ? ogImage : `${baseOrigin}${ogImage}`;

  const visibleNav = (navItems || [])
    .filter((n) => n.visible !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const visibleFooter = (footerLinks || [])
    .filter((f) => f.visible !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const disclosureHtml = site.disclosureEnabled
    ? `
      <div class="disclosure-bar" style="--disclosure-bg: ${safeColor(site.disclosureBg, '#050912')}; --disclosure-color: ${safeColor(site.disclosureTextColor, '#94a3b8')}">
        <div class="container">
          <p><span class="disclosure-dot" aria-hidden="true"></span><span>${escapeHtml(site.disclosureText)}</span></p>
        </div>
      </div>
    `
    : '';

  const searchHtml = site.searchEnabled
    ? `
      <div class="header-search-row">
        <form class="search-form" action="/search" method="GET" role="search">
          <input
            class="search-input"
            type="search"
            name="q"
            value="${escapeHtml(searchQuery)}"
            placeholder="${escapeHtml(site.searchPlaceholder || 'Search articles')}"
            aria-label="${escapeHtml(site.searchPlaceholder || 'Search articles')}"
          />
          <button class="search-submit-btn" type="submit" aria-label="Search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.3-4.3"></path>
            </svg>
          </button>
        </form>
        <div class="header-trust-pills" aria-hidden="true">
          <span class="trust-chip">Store Comparisons</span>
          <span class="trust-chip">Buying Guides</span>
        </div>
      </div>
    `
    : '';

  const navLinksHtml = visibleNav
    .map((item) => {
      const url = sanitizeUrl(item.url, '/');
      const isActive = url === '/'
        ? activePath === '/'
        : activePath === url || activePath.startsWith(`${url}/`);
      return `<a class="nav-link ${isActive ? 'active' : ''}" href="${escapeHtml(url)}">${escapeHtml(item.label)}</a>`;
    })
    .join('');

  const footerLinksHtml = visibleFooter
    .map((item) => `<a href="${escapeHtml(sanitizeUrl(item.url, '/'))}">${escapeHtml(item.label)}</a>`)
    .join('');

  const brandPrimary = site.brandPrimary ?? 'LoopBuy';
  const brandSecondary = site.brandSecondary ?? 'Blogs';

  const pageBg = safeColor(site.pageBg, '#090e1a');
  const cardBg = safeColor(site.cardBg, '#111a2e');

  const defaultSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'LoopBuy',
    alternateName: site.siteName || 'LoopBuy Blogs',
    url: baseOrigin,
    email: site.contactEmail || 'loopdailybuy@gmail.com'
  };
  const jsonLdBlock = JSON.stringify(schemaJson || defaultSchema).replace(/</g, '\\u003c');

  const socialChannels = [
    ['YouTube', site.youtubeUrl],
    ['Instagram', site.instagramUrl],
    ['TikTok', site.tiktokUrl],
    ['Pinterest', site.pinterestUrl]
  ].filter(([, u]) => Boolean(String(u || '').trim()));

  const socialLinksHtml = socialChannels.length
    ? `<div class="footer-social-row">${socialChannels.map(([label, url]) => `<a class="social-pill" href="${escapeHtml(sanitizeUrl(url))}" target="_blank" rel="noopener">${escapeHtml(label)}</a>`).join('')}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${escapeHtml(resolvedCanonical)}" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.siteName || 'LoopBuy Blogs')} RSS" href="${escapeHtml(baseOrigin)}/feed.xml" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:site_name" content="${escapeHtml(site.siteName || 'LoopBuy Blogs')}" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(resolvedCanonical)}" />
  <meta property="og:image" content="${escapeHtml(resolvedOgImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,600;6..72,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/styles.css" />
  <style>:root { --bg-page: ${pageBg}; --bg-card: ${cardBg}; }</style>
  <script type="application/ld+json">${jsonLdBlock}</script>
  ${site.customHeadHtml || ''}
</head>
<body>
  ${disclosureHtml}

  <header class="site-header">
    <div class="container">
      <div class="header-top">
        <a class="brand-logo" href="/">
          <strong>${escapeHtml(brandPrimary)}</strong>
          ${brandSecondary ? `<span>${escapeHtml(brandSecondary)}</span>` : ''}
        </a>
        <nav class="main-nav" aria-label="Main Navigation">
          ${navLinksHtml}
        </nav>
      </div>
      ${searchHtml}
    </div>
  </header>

  <main class="site-main">
    <div class="container">
      ${bodyHtml}
    </div>
  </main>

  <footer class="site-footer" style="--footer-bg: ${safeColor(site.footerBg, '#050912')}">
    <div class="container">
      <div class="footer-brand">${escapeHtml(site.footerBrandName || site.siteName || 'LoopBuy Blogs')}</div>
      <div class="footer-links">
        ${footerLinksHtml}
      </div>
      ${socialLinksHtml}
      ${site.footerNotice ? `<p class="footer-notice">${escapeHtml(site.footerNotice)}</p>` : ''}
      <p class="footer-copyright">&copy; ${new Date().getFullYear()} LoopBuy. Independent store comparisons &amp; shopping guides.${site.contactEmail ? ` Contact: <a href="mailto:${escapeHtml(site.contactEmail)}">${escapeHtml(site.contactEmail)}</a>` : ''}</p>
    </div>
  </footer>
  <script>
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[data-track-slug]') : null;
      if (!a || !navigator.sendBeacon) return;
      try {
        var payload = JSON.stringify({
          slug: a.getAttribute('data-track-slug'),
          from: a.getAttribute('data-article-slug') || ''
        });
        navigator.sendBeacon('/api/track-click', new Blob([payload], { type: 'application/json' }));
      } catch (_) {}
    });
  </script>
  ${(site.skimlinksId ?? '315649X1804548')
    ? `<script type="text/javascript" src="https://s.skimresources.com/js/${encodeURIComponent(String(site.skimlinksId || '315649X1804548').trim())}.skimlinks.js"></script>`
    : ''}
</body>
</html>`;
}

export function renderHomePage({
  site,
  featuredArticle,
  reviews,
  guides,
  comparisons,
  blogs,
  newsletterStatus = ''
}) {
  const heroBg = safeColor(site.heroBg, '#0f1c33');
  const ctaBg = safeColor(site.heroCtaBg, '#f59e0b');
  const ctaColor = safeColor(site.heroCtaColor, '#090e1a');
  const featuredBg = safeColor(site.heroFeaturedBg, '#14223b');
  const featuredAccent = safeColor(site.heroFeaturedAccentColor, '#f59e0b');

  let featuredBoxHtml = '';
  if (site.heroFeaturedEnabled && featuredArticle) {
    const fTitle = site.heroFeaturedTitleOverride || featuredArticle.title;
    const fExcerpt = site.heroFeaturedExcerptOverride || featuredArticle.excerpt;
    featuredBoxHtml = `
      <a class="featured-comparison-box" href="/article/${encodeURIComponent(featuredArticle.slug)}" style="--hero-featured-bg: ${featuredBg}; --featured-accent: ${featuredAccent}">
        <div class="featured-eyebrow">${escapeHtml(site.heroFeaturedEyebrow || 'Featured comparison')}</div>
        <h2 class="featured-title">${escapeHtml(fTitle)}</h2>
        <p class="featured-excerpt">${escapeHtml(fExcerpt)}</p>
        <span class="featured-cta-cue">Read full comparison &rarr;</span>
      </a>
    `;
  }

  const heroHtml = `
    <section class="hero-card" style="--hero-bg: ${heroBg}">
      <div class="hero-grid">
        <div class="hero-copy">
          <div class="hero-eyebrow">Smart Shopping Intelligence</div>
          <h1 class="hero-title">${escapeHtml(site.heroHeadline || 'Shop with confidence.')}</h1>
          <p class="hero-subtitle">${escapeHtml(site.heroSubtitle || '')}</p>
          <div class="hero-actions">
            ${site.heroCtaText ? `<a class="hero-cta-btn" href="${escapeHtml(sanitizeUrl(site.heroCtaUrl, '/reviews'))}" style="--hero-cta-bg: ${ctaBg}; --hero-cta-color: ${ctaColor}">${escapeHtml(site.heroCtaText)} &rarr;</a>` : ''}
            <a class="hero-secondary-btn" href="/blog">Read Blog Comparisons</a>
          </div>
          ${featuredBoxHtml}
        </div>
        <div class="hero-visual-col">
          <div class="hero-visual-frame">
            <img src="/images/hero-shopping.jpg" alt="Everyday tech, home goods, and delivery packages" />
            <div class="hero-visual-caption">
              <span>Store Comparisons &amp; Buying Guides</span>
              <strong>Published by LoopBuy</strong>
            </div>
          </div>
        </div>
      </div>
    </section>

    <nav class="topic-strip" aria-label="Browse topics">
      <a class="topic-pill active" href="/blog">All Blog Posts</a>
      <a class="topic-pill" href="/article/walmart-vs-target">Everyday Shopping</a>
      <a class="topic-pill" href="/article/best-buy-vs-newegg">Tech &amp; PC Parts</a>
      <a class="topic-pill" href="/article/wayfair-vs-ikea">Furniture &amp; Home</a>
      <a class="topic-pill" href="/article/chewy-vs-petco">Pet Supplies</a>
      <a class="topic-pill" href="/guides">Buying Guides</a>
      <a class="topic-pill" href="/stores">Stores Directory</a>
    </nav>
  `;

  const reviewsHtml = reviews.length
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">${escapeHtml(site.latestReviewsTitle || 'Latest reviews')}</h2>
          ${reviews.length >= 4 ? `<a class="section-view-all" href="/reviews">All reviews &rarr;</a>` : ''}
        </div>
        <div class="card-grid">
          ${reviews.map(renderArticleCard).join('')}
        </div>
      </section>
    `
    : '';

  const guidesHtml = guides.length
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">${escapeHtml(site.buyingGuidesTitle || 'Buying guides')}</h2>
          ${guides.length >= 3 ? `<a class="section-view-all" href="/guides">All guides &rarr;</a>` : ''}
        </div>
        <div class="card-grid">
          ${guides.map(renderArticleCard).join('')}
        </div>
      </section>
    `
    : '';

  const comparisonsHtml = site.showComparisonsSection && comparisons.length
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">${escapeHtml(site.comparisonsSectionTitle || 'Store comparisons')}</h2>
          <a class="section-view-all" href="/comparisons">All comparisons &rarr;</a>
        </div>
        <div class="card-grid">
          ${comparisons.map(renderArticleCard).join('')}
        </div>
      </section>
    `
    : '';

  const blogsHtml = site.showBlogSection && blogs.length
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">${escapeHtml(site.blogSectionTitle || 'Latest articles & deals')}</h2>
          <a class="section-view-all" href="/blog">All articles &rarr;</a>
        </div>
        <div class="card-grid">
          ${blogs.map(renderArticleCard).join('')}
        </div>
      </section>
    `
    : '';

  let newsletterHtml = '';
  if (site.newsletterEnabled) {
    const statusBanner = newsletterStatus === 'ok'
      ? `<div class="alert-banner alert-success" style="width:100%;margin-bottom:0">Thanks for subscribing! We will only send genuinely useful updates.</div>`
      : '';
    newsletterHtml = `
      <section class="newsletter-box">
        <div>
          <h3 class="newsletter-title">${escapeHtml(site.newsletterTitle || 'Get weekly store & deal alerts')}</h3>
          <p class="newsletter-subtitle">${escapeHtml(site.newsletterSubtitle || '')}</p>
        </div>
        <form class="newsletter-form" action="/api/subscribe" method="POST">
          <input type="email" name="email" required placeholder="Enter your email address" aria-label="Email address" />
          <button type="submit">Subscribe</button>
        </form>
        ${statusBanner}
      </section>
    `;
  }

  const featuredReelHtml = site.featuredVideoUrl
    ? buildVideoEmbedHtml(site.featuredVideoUrl)
    : '';

  const handleLabel = site.creatorHandle || '@sincerelyninasophia';
  const creatorHandles = [
    site.instagramUrl ? `<a class="social-pill" href="${escapeHtml(sanitizeUrl(site.instagramUrl))}" target="_blank" rel="noopener">Instagram (${escapeHtml(handleLabel)}) &rarr;</a>` : '',
    site.tiktokUrl ? `<a class="social-pill" href="${escapeHtml(sanitizeUrl(site.tiktokUrl))}" target="_blank" rel="noopener">TikTok (${escapeHtml(handleLabel)}) &rarr;</a>` : '',
    site.youtubeUrl ? `<a class="social-pill" href="${escapeHtml(sanitizeUrl(site.youtubeUrl))}" target="_blank" rel="noopener">YouTube &rarr;</a>` : ''
  ].filter(Boolean).join('');

  const creatorSectionHtml = (featuredReelHtml || creatorHandles)
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">Creator Reels &amp; Video Clips</h2>
          ${site.instagramUrl ? `<a class="section-view-all" href="${escapeHtml(sanitizeUrl(site.instagramUrl))}" target="_blank" rel="noopener">Follow ${escapeHtml(site.creatorHandle || '@sincerelyninasophia')} &rarr;</a>` : ''}
        </div>
        <div class="creator-spotlight-card">
          <div class="creator-spotlight-info">
            <span class="cta-badge">Creator Spotlight &bull; ${escapeHtml(site.creatorHandle || '@sincerelyninasophia')}</span>
            <h3 class="creator-spotlight-title">Watch Shopping Reels &amp; Store Highlights</h3>
            <p class="creator-spotlight-desc">Short-form shopping clips, everyday finds, and store spotlights shared across Instagram Reels and TikTok by <strong>${escapeHtml(site.creatorHandle || '@sincerelyninasophia')}</strong> for LoopBuy Blogs.</p>
            <div class="creator-social-actions">
              ${creatorHandles}
            </div>
          </div>
          ${featuredReelHtml ? `<div class="creator-spotlight-media">${featuredReelHtml}</div>` : ''}
        </div>
      </section>
    `
    : '';

  const credibilityHtml = `
    <section class="credibility-strip" aria-label="Editorial standards">
      <div class="cred-item">
        <strong>Side-by-Side Comparisons</strong>
        <span>Clear summaries comparing store strengths, memberships, and online vs. in-store options.</span>
      </div>
      <div class="cred-item">
        <strong>Marketplace &amp; Policy Checks</strong>
        <span>Practical reminders to check third-party sellers, delivery costs, and return terms before buying.</span>
      </div>
      <div class="cred-item">
        <strong>Transparent Disclosures</strong>
        <span>Affiliate disclosures on every post and direct links to official store websites.</span>
      </div>
    </section>
  `;

  return `${heroHtml}${blogsHtml}${creatorSectionHtml}${reviewsHtml}${guidesHtml}${comparisonsHtml}${credibilityHtml}${newsletterHtml}`;
}

export function renderArchivePage({ title, subtitle, articles, stores = [], emptyText = 'No articles published yet.' }) {
  const storesHtml = stores.length
    ? `
      <section class="content-section">
        <div class="section-header-row">
          <h2 class="section-heading">Reviewed stores</h2>
        </div>
        <div class="card-grid">
          ${stores.map((s) => `
            <a class="article-card" href="/store/${encodeURIComponent(s.slug)}">
              <div class="card-banner" style="--card-bg: ${safeColor(s.color, '#112847')}">
                <span class="card-banner-label">${escapeHtml(s.name)}</span>
                ${Number(s.rating) > 0 ? `<span class="card-rating-pill">&#9733; ${Number(s.rating).toFixed(1)}</span>` : ''}
              </div>
              <div class="card-body">
                <h3 class="card-title">${escapeHtml(s.name)} Store Profile</h3>
                <p class="card-excerpt">${escapeHtml(s.tagline || s.best_for)}</p>
              </div>
            </a>
          `).join('')}
        </div>
      </section>
    `
    : '';

  const gridHtml = articles.length
    ? `<div class="card-grid">${articles.map(renderArticleCard).join('')}</div>`
    : `<div class="empty-state">${escapeHtml(emptyText)}</div>`;

  return `
    <section class="page-intro">
      <div class="breadcrumb"><a href="/">Home</a><span>/</span><span>${escapeHtml(title)}</span></div>
      <h1 class="page-title">${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="page-subtitle">${escapeHtml(subtitle)}</p>` : ''}
    </section>
    ${storesHtml}
    <section class="content-section">
      ${gridHtml}
    </section>
  `;
}

function buildVideoEmbedHtml(videoUrl) {
  const raw = String(videoUrl || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let embedSrc = '';
    let isVertical = false;
    let sourceLabel = 'Watch original video';

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      sourceLabel = 'Watch on YouTube';
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        if (id) {
          embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
          isVertical = true;
        }
      } else {
        const v = parsed.searchParams.get('v');
        if (v) embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      }
    } else if (host === 'youtu.be') {
      sourceLabel = 'Watch on YouTube';
      const id = parsed.pathname.slice(1);
      if (id) embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(id)}`;
    } else if (host === 'vimeo.com') {
      sourceLabel = 'Watch on Vimeo';
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) embedSrc = `https://player.vimeo.com/video/${id}`;
    } else if (host === 'tiktok.com') {
      sourceLabel = 'Watch on TikTok';
      const m = parsed.pathname.match(/\/video\/(\d+)/);
      if (m) {
        embedSrc = `https://www.tiktok.com/embed/v2/${m[1]}`;
        isVertical = true;
      }
    } else if (host === 'instagram.com') {
      sourceLabel = 'Watch on Instagram';
      const m = parsed.pathname.match(/^\/(reel|p|tv)\/([A-Za-z0-9_-]+)/);
      if (m) {
        embedSrc = `https://www.instagram.com/${m[1]}/${encodeURIComponent(m[2])}/embed/`;
        isVertical = true;
      }
    }

    if (!embedSrc) return '';
    return `
      <div class="article-video-card">
        <div class="article-video-wrap ${isVertical ? 'is-vertical' : ''}">
          <iframe
            src="${escapeHtml(embedSrc)}"
            title="Embedded creator video"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
        <div class="video-watch-bar">
          <a class="video-watch-link" href="${escapeHtml(sanitizeUrl(raw))}" target="_blank" rel="noopener">
            ${escapeHtml(sourceLabel)} &rarr;
          </a>
        </div>
      </div>
    `;
  } catch {
    return '';
  }
}

export function renderArticlePage({ article, store, secondaryStore, relatedArticles = [], comments = [], commentStatus = '' }) {
  const heroColor = safeColor(article.card_color || store?.color, '#0d2440');
  const hasImg = Boolean(article.featured_image);
  const heroStyle = hasImg
    ? `style="--article-color: ${heroColor}; background-image: url('${escapeHtml(sanitizeUrl(article.featured_image))}')"`
    : `style="--article-color: ${heroColor}"`;

  const pros = safeJsonParse(article.pros, []);
  const cons = safeJsonParse(article.cons, []);
  const comparisonRows = safeJsonParse(article.comparison_rows, []);

  const typeRouteMap = {
    review: { label: 'Reviews', href: '/reviews' },
    comparison: { label: 'Comparisons', href: '/comparisons' },
    guide: { label: 'Guides', href: '/guides' },
    blog: { label: 'Blog', href: '/blog' }
  };
  const catLink = typeRouteMap[article.type] || { label: 'Articles', href: '/' };

  const verdictHtml = article.verdict
    ? `
      <div class="verdict-box">
        <div class="verdict-label">Bottom-line verdict</div>
        <p class="verdict-text">${escapeHtml(article.verdict)}</p>
      </div>
    `
    : '';

  const prosConsHtml = pros.length || cons.length
    ? `
      <div class="pros-cons-grid">
        ${pros.length ? `
          <div class="pros-card">
            <h3>What we like</h3>
            <ul>${pros.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
          </div>
        ` : ''}
        ${cons.length ? `
          <div class="cons-card">
            <h3>Things to watch out for</h3>
            <ul>${cons.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
          </div>
        ` : ''}
      </div>
    `
    : '';

  const storeAName = store?.name || 'Store A';
  const storeBName = secondaryStore?.name || 'Store B';

  const matrixHtml = comparisonRows.length
    ? `
      <div class="comparison-matrix-wrap">
        <table class="comparison-matrix">
          <thead>
            <tr>
              <th>Category</th>
              <th>${escapeHtml(storeAName)}</th>
              <th>${escapeHtml(storeBName)}</th>
              <th>Edge</th>
            </tr>
          </thead>
          <tbody>
            ${comparisonRows.map((row) => `
              <tr>
                <td><strong>${escapeHtml(row.feature)}</strong></td>
                <td>${escapeHtml(row.storeAValue)}</td>
                <td>${escapeHtml(row.storeBValue)}</td>
                <td>${row.winner ? `<span class="winner-pill">${escapeHtml(row.winner)}</span>` : '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `
    : '';

  let storeButtonsHtml = '';
  if (store && secondaryStore) {
    const slugA = store.affiliate_slug || store.slug;
    const slugB = secondaryStore.affiliate_slug || secondaryStore.slug;
    const hrefA = resolveStoreOutboundHref(store);
    const hrefB = resolveStoreOutboundHref(secondaryStore);
    storeButtonsHtml = `
      <aside class="dual-cta-bar" aria-label="Check prices at compared stores">
        <a class="affiliate-cta-btn" href="${escapeHtml(hrefA)}" data-track-slug="${escapeHtml(slugA)}" data-article-slug="${escapeHtml(article.slug)}" target="_blank" rel="sponsored nofollow noopener">
          Check price at ${escapeHtml(store.name)} &rarr;
        </a>
        <a class="affiliate-cta-btn" href="${escapeHtml(hrefB)}" data-track-slug="${escapeHtml(slugB)}" data-article-slug="${escapeHtml(article.slug)}" target="_blank" rel="sponsored nofollow noopener">
          Check price at ${escapeHtml(secondaryStore.name)} &rarr;
        </a>
      </aside>
    `;
  } else if (store && (store.affiliate_slug || store.affiliate_url)) {
    const slug = store.affiliate_slug || store.slug;
    const href = resolveStoreOutboundHref(store);
    const ratingSuffix = Number(store.rating) > 0 ? ` (${Number(store.rating).toFixed(1)} / 5)` : '';
    storeButtonsHtml = `
      <aside class="affiliate-cta-box" style="--cta-accent: ${safeColor(store.color, '#0d2440')}">
        <div class="affiliate-cta-info">
          ${store.promo_badge ? `<span class="cta-badge">${escapeHtml(store.promo_badge)}</span>` : ''}
          <div class="affiliate-cta-title">${escapeHtml(store.name)}${escapeHtml(ratingSuffix)}</div>
          <p class="affiliate-cta-desc">${escapeHtml(store.best_for || store.tagline)}</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <a class="nav-link" href="/store/${encodeURIComponent(store.slug)}" style="font-size:13.5px;">Store profile</a>
          <a class="affiliate-cta-btn" href="${escapeHtml(href)}" data-track-slug="${escapeHtml(slug)}" data-article-slug="${escapeHtml(article.slug)}" target="_blank" rel="sponsored nofollow noopener">
            Check price at ${escapeHtml(store.name)} &rarr;
          </a>
        </div>
      </aside>
    `;
  }

  const bodyContentHtml = renderArticleContent(article.content, article.slug);
  const videoEmbedHtml = buildVideoEmbedHtml(article.video_url);

  const leadImageHtml = hasImg && !videoEmbedHtml
    ? `
      <figure class="article-lead-figure">
        <img src="${escapeHtml(sanitizeUrl(article.featured_image))}" alt="${escapeHtml(article.title)}" />
      </figure>
    `
    : '';

  const sidebarStores = [store, secondaryStore].filter(Boolean);
  const sidebarStoreCards = sidebarStores.map((s) => {
    const sSlug = s.affiliate_slug || s.slug;
    const sHref = resolveStoreOutboundHref(s);
    return `
      <div class="sidebar-store-item">
        <div class="sidebar-store-head">
          <span class="sidebar-store-dot" style="background:${safeColor(s.color, '#10b981')}"></span>
          <strong>${escapeHtml(s.name)}</strong>
        </div>
        ${s.tagline ? `<p class="sidebar-store-desc">${escapeHtml(s.tagline)}</p>` : ''}
        <div class="sidebar-store-actions">
          <a class="affiliate-cta-btn sidebar-cta-full" href="${escapeHtml(sHref)}" data-track-slug="${escapeHtml(sSlug)}" data-article-slug="${escapeHtml(article.slug)}" target="_blank" rel="sponsored nofollow noopener">
            Check price at ${escapeHtml(s.name)} &rarr;
          </a>
          <a class="sidebar-profile-link" href="/store/${encodeURIComponent(s.slug)}">Store overview</a>
        </div>
      </div>
    `;
  }).join('');

  const sidebarHtml = `
    <aside class="article-sidebar" aria-label="Quick store links">
      ${sidebarStores.length ? `
        <div class="sidebar-card">
          <div class="sidebar-card-title">${sidebarStores.length > 1 ? 'Stores in this comparison' : 'Store quick link'}</div>
          ${sidebarStoreCards}
        </div>
      ` : ''}
      <div class="sidebar-card">
        <div class="sidebar-card-title">Published by LoopBuy</div>
        <p class="sidebar-note">Side-by-side store comparisons and practical shopping checklists. Always verify current prices and return terms directly on the store&rsquo;s site.</p>
        <div class="sidebar-nav-list">
          <a href="/blog">All blog posts &rarr;</a>
          <a href="/guides">Buying guides &rarr;</a>
          <a href="/affiliate-disclosure">Affiliate disclosure &rarr;</a>
          <a href="/contact">Contact LoopBuy &rarr;</a>
        </div>
      </div>
    </aside>
  `;

  const relatedHtml = relatedArticles.length
    ? `
      <section class="content-section" style="margin-top: 48px;">
        <div class="section-header-row">
          <h2 class="section-heading">Keep reading</h2>
        </div>
        <div class="card-grid">
          ${relatedArticles.map(renderArticleCard).join('')}
        </div>
      </section>
    `
    : '';

  return `
    <div class="breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <a href="${escapeHtml(catLink.href)}">${escapeHtml(catLink.label)}</a>
      <span>/</span>
      <span>${escapeHtml(article.title)}</span>
    </div>

    <div class="article-shell-grid">
      <article class="article-layout">
        <header class="article-hero-banner" style="--article-color: ${heroColor}">
          <div class="article-hero-inner">
            <div class="article-badge-row">
              <span class="article-type-pill">${escapeHtml(article.card_label || typeLabel(article.type))}</span>
              ${Number(article.rating) > 0 ? `<span class="article-score-pill">Rating: ${Number(article.rating).toFixed(1)} / 5</span>` : ''}
            </div>
            <h1 class="article-detail-title">${escapeHtml(article.title)}</h1>
            ${article.excerpt ? `<p class="article-detail-excerpt">${escapeHtml(article.excerpt)}</p>` : ''}
            <div class="article-byline">
              <span>Published by LoopBuy</span>
              <span>&bull;</span>
              <span>${Number(article.read_time || 4)} min read</span>
              ${article.updated_at ? `<span>&bull;</span><span>Updated ${escapeHtml(formatDate(article.updated_at))}</span>` : ''}
            </div>
          </div>
        </header>

        <div class="article-body-wrap">
          <p class="post-disclosure">Disclosure: This post may contain affiliate links. We may earn a commission at no extra cost to you.</p>
          ${videoEmbedHtml}
          ${leadImageHtml}
          <div class="prose">
            ${bodyContentHtml}
          </div>
          ${matrixHtml}
          ${prosConsHtml}
          ${verdictHtml}
          ${storeButtonsHtml}

          <div class="author-eeat-box">
            <div>
              <strong>Published by LoopBuy</strong>
              <p>Plain-language retail comparisons and buying guides. Have a correction or feedback? <a href="/contact">Contact us</a> or read our <a href="/affiliate-disclosure">Affiliate Disclosure</a>.</p>
            </div>
          </div>

          <section id="comments" class="comments-section" aria-label="Reader discussion">
            <h2 class="comments-heading">Reader Questions &amp; Discussion (${comments.length})</h2>
            ${commentStatus === 'submitted' ? `<div class="alert-banner alert-success">Thank you! Your comment has been submitted for moderation.</div>` : ''}
            ${commentStatus === 'error' ? `<div class="alert-banner alert-error">Please enter your name and comment.</div>` : ''}
            ${comments.length ? `
              <div class="comments-list">
                ${comments.map((c) => `
                  <div class="comment-card">
                    <div class="comment-meta">
                      <strong>${escapeHtml(c.author_name)}</strong>
                      <span>${escapeHtml(formatDate(c.created_at))}</span>
                    </div>
                    <p class="comment-body">${escapeHtml(c.body)}</p>
                    ${c.reply ? `
                      <div class="comment-reply-box">
                        <strong>LoopBuy Reply:</strong>
                        <p>${escapeHtml(c.reply)}</p>
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : `<p class="comments-empty">Have a question about this comparison? Leave a note below.</p>`}
            <form class="comment-form" action="/api/comments" method="POST">
              <input type="hidden" name="article_slug" value="${escapeHtml(article.slug)}" />
              <div class="form-field">
                <label for="comment-author">Your name</label>
                <input id="comment-author" type="text" name="author_name" required maxlength="80" placeholder="Enter your name" />
              </div>
              <div class="form-field">
                <label for="comment-body">Question or comment</label>
                <textarea id="comment-body" name="body" rows="3" required maxlength="1000" placeholder="Ask a question or share your experience..."></textarea>
              </div>
              <button class="btn-primary-navy" type="submit">Post comment</button>
            </form>
          </section>
        </div>
      </article>

      ${sidebarHtml}
    </div>

    ${relatedHtml}
  `;
}

export function renderStoreDetailPage({ store, articles }) {
  const heroColor = safeColor(store.color, '#112847');
  const pros = safeJsonParse(store.pros, []);
  const cons = safeJsonParse(store.cons, []);
  const slug = store.affiliate_slug || store.slug;
  const ctaHref = resolveStoreOutboundHref(store);
  const hasRatings = Number(store.rating) > 0;

  return `
    <div class="breadcrumb">
      <a href="/">Home</a>
      <span>/</span>
      <a href="/stores">Stores</a>
      <span>/</span>
      <span>${escapeHtml(store.name)}</span>
    </div>

    <article class="article-layout">
      <header class="article-hero-banner" style="--article-color: ${heroColor}">
        <div class="article-hero-inner">
          <div class="article-badge-row">
            <span class="article-type-pill">Store Profile</span>
            ${hasRatings ? `<span class="article-score-pill">Overall ${Number(store.rating).toFixed(1)} / 5</span>` : ''}
            ${store.promo_badge ? `<span class="article-type-pill">${escapeHtml(store.promo_badge)}</span>` : ''}
          </div>
          <h1 class="article-detail-title">${escapeHtml(store.name)}</h1>
          ${store.tagline ? `<p class="article-detail-excerpt">${escapeHtml(store.tagline)}</p>` : ''}
          ${(store.affiliate_url || store.affiliate_slug) ? `
            <a class="hero-cta-btn" href="${escapeHtml(ctaHref)}" data-track-slug="${escapeHtml(slug)}" data-article-slug="store-${escapeHtml(store.slug)}" target="_blank" rel="sponsored nofollow noopener">
              Check price at ${escapeHtml(store.name)} &rarr;
            </a>
          ` : ''}
        </div>
      </header>

      <div class="article-body-wrap">
        <p class="post-disclosure">Disclosure: This post may contain affiliate links. We may earn a commission at no extra cost to you.</p>
        ${hasRatings ? `
          <div class="store-metrics-grid">
            <div class="metric-tile">
              <div class="metric-label">Pricing</div>
              <div class="metric-value">${Number(store.price_rating).toFixed(1)} / 5</div>
            </div>
            <div class="metric-tile">
              <div class="metric-label">Shipping</div>
              <div class="metric-value">${Number(store.shipping_rating).toFixed(1)} / 5</div>
            </div>
            <div class="metric-tile">
              <div class="metric-label">Returns</div>
              <div class="metric-value">${Number(store.returns_rating).toFixed(1)} / 5</div>
            </div>
            <div class="metric-tile">
              <div class="metric-label">Support</div>
              <div class="metric-value">${Number(store.support_rating).toFixed(1)} / 5</div>
            </div>
          </div>
        ` : ''}

        ${store.best_for ? `
          <div class="verdict-box">
            <div class="verdict-label">Best for</div>
            <p class="verdict-text">${escapeHtml(store.best_for)}</p>
          </div>
        ` : ''}

        <div class="store-facts-grid">
          ${store.shipping_summary ? `
            <div class="fact-box">
              <strong>Shipping policy</strong>
              <span>${escapeHtml(store.shipping_summary)}</span>
            </div>
          ` : ''}
          ${store.returns_summary ? `
            <div class="fact-box">
              <strong>Return window</strong>
              <span>${escapeHtml(store.returns_summary)}</span>
            </div>
          ` : ''}
          ${store.membership_name ? `
            <div class="fact-box">
              <strong>Membership</strong>
              <span>${escapeHtml(store.membership_name)}</span>
            </div>
          ` : ''}
        </div>

        ${pros.length || cons.length ? `
          <div class="pros-cons-grid">
            ${pros.length ? `
              <div class="pros-card">
                <h3>Pros</h3>
                <ul>${pros.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
              </div>
            ` : ''}
            ${cons.length ? `
              <div class="cons-card">
                <h3>Cons</h3>
                <ul>${cons.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${store.description ? `
          <div class="prose">
            ${renderArticleContent(store.description, `store-${store.slug}`)}
          </div>
        ` : ''}
      </div>
    </article>

    ${articles.length ? `
      <section class="content-section" style="margin-top: 44px;">
        <div class="section-header-row">
          <h2 class="section-heading">Reviews &amp; comparisons featuring ${escapeHtml(store.name)}</h2>
        </div>
        <div class="card-grid">
          ${articles.map(renderArticleCard).join('')}
        </div>
      </section>
    ` : ''}
  `;
}

export function renderSearchPage({ query, articles, stores }) {
  const hasResults = articles.length > 0 || stores.length > 0;
  return `
    <section class="page-intro">
      <div class="breadcrumb"><a href="/">Home</a><span>/</span><span>Search</span></div>
      <h1 class="page-title">${query ? `Results for “${escapeHtml(query)}”` : 'Search articles'}</h1>
      <p class="page-subtitle">
        ${query
          ? `Found ${articles.length} article${articles.length === 1 ? '' : 's'} and ${stores.length} store${stores.length === 1 ? '' : 's'}.`
          : 'Enter a store name, topic, or buying guide keyword above.'}
      </p>
    </section>

    ${!hasResults && query ? `
      <div class="empty-state">
        No articles or stores matched “${escapeHtml(query)}”. Try searching for <strong>Amazon</strong>, <strong>Walmart</strong>, <strong>returns</strong>, or <strong>shipping</strong>.
      </div>
    ` : ''}

    ${stores.length ? `
      <section class="content-section">
        <div class="section-header-row"><h2 class="section-heading">Matching stores</h2></div>
        <div class="card-grid">
          ${stores.map((s) => `
            <a class="article-card" href="/store/${encodeURIComponent(s.slug)}">
              <div class="card-banner" style="--card-bg: ${safeColor(s.color, '#112847')}">
                <span class="card-banner-label">${escapeHtml(s.name)}</span>
                ${Number(s.rating) > 0 ? `<span class="card-rating-pill">&#9733; ${Number(s.rating).toFixed(1)}</span>` : ''}
              </div>
              <div class="card-body">
                <h3 class="card-title">${escapeHtml(s.name)}</h3>
                <p class="card-excerpt">${escapeHtml(s.tagline)}</p>
              </div>
            </a>
          `).join('')}
        </div>
      </section>
    ` : ''}

    ${articles.length ? `
      <section class="content-section">
        <div class="section-header-row"><h2 class="section-heading">Matching articles</h2></div>
        <div class="card-grid">
          ${articles.map(renderArticleCard).join('')}
        </div>
      </section>
    ` : ''}
  `;
}

export function renderStaticPage({ page, site, contactStatus = '' }) {
  const showContactForm = page.slug === 'contact' && site.contactFormEnabled !== false;
  const emailNote = page.slug === 'contact' && site.contactEmail
    ? `<p style="margin-top:12px;">Direct email: <a href="mailto:${escapeHtml(site.contactEmail)}">${escapeHtml(site.contactEmail)}</a></p>`
    : '';
  let formHtml = '';
  if (showContactForm) {
    const statusHtml = contactStatus === 'sent'
      ? `<div class="alert-banner alert-success">Thank you! Your message has been received.</div>`
      : contactStatus === 'error'
        ? `<div class="alert-banner alert-error">Please fill in your name, a valid email, and your message.</div>`
        : '';

    formHtml = `
      <div class="contact-form-card">
        ${statusHtml}
        <form action="/api/contact" method="POST">
          <div class="form-grid">
            <div class="form-field">
              <label for="contact-name">Your name</label>
              <input id="contact-name" type="text" name="name" required placeholder="Enter your name" />
            </div>
            <div class="form-field">
              <label for="contact-email">Email address</label>
              <input id="contact-email" type="email" name="email" required placeholder="you@example.com" />
            </div>
          </div>
          <div class="form-field">
            <label for="contact-subject">Subject</label>
            <input id="contact-subject" type="text" name="subject" placeholder="Question or store correction" />
          </div>
          <div class="form-field">
            <label for="contact-message">Message</label>
            <textarea id="contact-message" name="message" rows="5" required placeholder="How can we help?"></textarea>
          </div>
          <button class="btn-primary-navy" type="submit">Send message</button>
        </form>
      </div>
    `;
  }

  return `
    <div class="breadcrumb">
      <a href="/">Home</a><span>/</span><span>${escapeHtml(page.title)}</span>
    </div>

    <article class="article-layout">
      <div class="article-body-wrap">
        <h1 class="page-title" style="margin-bottom:10px">${escapeHtml(page.title)}</h1>
        ${page.subtitle ? `<p class="page-subtitle" style="margin-bottom:26px">${escapeHtml(page.subtitle)}</p>` : ''}
        <div class="prose">
          ${renderArticleContent(page.content, page.slug)}
          ${emailNote}
        </div>
        ${formHtml}
      </div>
    </article>
  `;
}

export function renderNotFoundPage() {
  return `
    <div class="empty-state" style="padding: 64px 24px;">
      <h1 class="page-title" style="margin-bottom:10px;">Page not found</h1>
      <p class="page-subtitle" style="margin: 0 auto 24px;">The article or page you are looking for doesn’t exist or may have moved.</p>
      <a class="hero-cta-btn" href="/">Back to Home</a>
    </div>
  `;
}
