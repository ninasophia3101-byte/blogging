import crypto from 'node:crypto';
import { db, getSetting, setSetting, hashPin } from './db.js';
import { loadStoreLinksConfig } from './storeLinks.js';

export function seedIfNeeded() {
  const now = new Date().toISOString();
  const storeConfig = loadStoreLinksConfig();
  const getCfgUrl = (slug, fallback) => storeConfig[slug]?.url || fallback;

  // 1. Admin Auth PIN (default: 4046)
  if (!getSetting('admin_auth')) {
    const { salt, hash } = hashPin('4046');
    setSetting('admin_auth', {
      pinHash: hash,
      pinSalt: salt,
      sessionSecret: crypto.randomBytes(32).toString('hex')
    });
  }

  // 2. Navigation Items (includes Blog list alongside Home, Reviews, Comparisons, Guides, About)
  const currentNav = getSetting('nav_items');
  if (!currentNav) {
    setSetting('nav_items', [
      { id: 'home', label: 'Home', url: '/', visible: true, order: 1 },
      { id: 'blog', label: 'Blog', url: '/blog', visible: true, order: 2 },
      { id: 'reviews', label: 'Reviews', url: '/reviews', visible: true, order: 3 },
      { id: 'comparisons', label: 'Comparisons', url: '/comparisons', visible: true, order: 4 },
      { id: 'guides', label: 'Guides', url: '/guides', visible: true, order: 5 },
      { id: 'about', label: 'About', url: '/about', visible: true, order: 6 }
    ]);
  } else if (!currentNav.some((item) => item.url === '/blog')) {
    const withBlog = [
      currentNav[0],
      { id: 'blog', label: 'Blog', url: '/blog', visible: true, order: 2 },
      ...currentNav.slice(1)
    ].filter(Boolean).map((item, idx) => ({ ...item, order: idx + 1 }));
    setSetting('nav_items', withBlog);
  }

  // 3. Footer Links (About, Contact, Privacy Policy, Affiliate Disclosure)
  const currentFooter = getSetting('footer_links');
  if (!currentFooter) {
    setSetting('footer_links', [
      { id: 'about', label: 'About', url: '/about', visible: true, order: 1 },
      { id: 'contact', label: 'Contact', url: '/contact', visible: true, order: 2 },
      { id: 'privacy-policy', label: 'Privacy Policy', url: '/privacy-policy', visible: true, order: 3 },
      { id: 'affiliate-disclosure', label: 'Affiliate Disclosure', url: '/affiliate-disclosure', visible: true, order: 4 }
    ]);
  } else if (!currentFooter.some((item) => item.url === '/about')) {
    setSetting('footer_links', [
      { id: 'about', label: 'About', url: '/about', visible: true, order: 1 },
      { id: 'contact', label: 'Contact', url: '/contact', visible: true, order: 2 },
      { id: 'privacy-policy', label: 'Privacy Policy', url: '/privacy-policy', visible: true, order: 3 },
      { id: 'affiliate-disclosure', label: 'Affiliate Disclosure', url: '/affiliate-disclosure', visible: true, order: 4 },
      ...currentFooter.filter((f) => !['/about', '/contact', '/privacy-policy', '/affiliate-disclosure'].includes(f.url))
    ].map((item, idx) => ({ ...item, order: idx + 1 })));
  }

  // 4. Stores (ensure all stores exist and use official homepage URLs from store-links.json)
  const insertStore = db.prepare(`
    INSERT INTO stores (
      name, slug, tagline, color, logo_url, affiliate_url, affiliate_slug,
      cta_label, promo_badge, rating, price_rating, shipping_rating,
      returns_rating, support_rating, shipping_summary, returns_summary,
      membership_name, pros, cons, best_for, description, is_featured, is_active,
      sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLink = db.prepare(`
    INSERT INTO affiliate_links (name, slug, destination_url, store_id, cta_text, notes, is_active, clicks, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
  `);

  const seedStores = [
    {
      name: 'Amazon',
      slug: 'amazon',
      tagline: 'Wide selection across everyday categories with Prime delivery options.',
      color: '#112847',
      affiliate_url: getCfgUrl('amazon', 'https://www.amazon.com/'),
      affiliate_slug: 'amazon',
      cta_label: 'Check price at Amazon',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Shipping speeds and eligibility vary by item, seller, and Prime membership.',
      returns_summary: 'Return eligibility and drop-off options depend on item category and seller.',
      membership_name: 'Amazon Prime',
      pros: [
        'Broad catalog across household, electronics, and everyday categories',
        'Fast delivery options on eligible items',
        'Multiple drop-off return locations in many cities'
      ],
      cons: [
        'Third-party marketplace sellers vary — check seller and fulfillment details',
        'Sponsored results appear alongside standard listings'
      ],
      best_for: 'Wide product selection and fast fulfillment on eligible orders.',
      description: 'Amazon offers a broad marketplace covering household staples, electronics, books, and everyday goods.',
      sort_order: 1
    },
    {
      name: 'Walmart',
      slug: 'walmart',
      tagline: 'Low everyday prices and wide range across groceries, home goods, and electronics.',
      color: '#0d567e',
      affiliate_url: getCfgUrl('walmart', 'https://www.walmart.com/'),
      affiliate_slug: 'walmart',
      cta_label: 'Check price at Walmart',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Online delivery and local store pickup options vary by item and location.',
      returns_summary: 'Check whether an item is sold by Walmart or a third-party seller, as terms can differ.',
      membership_name: 'Walmart+',
      pros: [
        'Low everyday prices across a wide range of groceries and household staples',
        'Online ordering paired with physical store pickup options'
      ],
      cons: [
        'Large marketplace includes outside third-party sellers with varying terms'
      ],
      best_for: 'Everyday budgets, large grocery lists, and household essentials.',
      description: 'Walmart combines broad everyday inventory online with physical store access and Walmart+ membership options.',
      sort_order: 2
    },
    {
      name: 'Target',
      slug: 'target',
      tagline: 'Style, home and apparel labels, and a curated everyday shopping experience.',
      color: '#8b1d2c',
      affiliate_url: getCfgUrl('target', 'https://www.target.com/'),
      affiliate_slug: 'target',
      cta_label: 'Check price at Target',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Shipping, Drive Up, and pickup availability depend on item and local store stock.',
      returns_summary: 'Check item category and Target return terms at checkout.',
      membership_name: 'Target Circle 360',
      pros: [
        'Own home and apparel labels focused on style and design',
        'More curated online selection'
      ],
      cons: [
        'Narrower catalog than larger open marketplaces'
      ],
      best_for: 'Stylish basics, home goods, apparel, and a curated browsing experience.',
      description: 'Target focuses on style, exclusive in-house home and clothing labels, and a curated online and in-store selection.',
      sort_order: 3
    },
    {
      name: 'Best Buy',
      slug: 'best-buy',
      tagline: 'TVs, laptops, appliances, physical US stores, and Geek Squad support.',
      color: '#2a3c52',
      affiliate_url: getCfgUrl('best-buy', 'https://www.bestbuy.com/'),
      affiliate_slug: 'best-buy',
      cta_label: 'Check price at Best Buy',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Shipping and in-store pickup options depend on store inventory.',
      returns_summary: 'Review return window and category exceptions before ordering.',
      membership_name: 'My Best Buy',
      pros: [
        'Physical stores across the US to see TVs and laptops before buying',
        'In-store pickup and Geek Squad support services'
      ],
      cons: [
        'Smaller standalone PC component selection compared to specialized PC part retailers'
      ],
      best_for: 'TVs, laptops, appliances, in-store pickup, and Geek Squad services.',
      description: 'Best Buy pairs online electronics shopping with physical US stores and Geek Squad services.',
      sort_order: 4
    },
    {
      name: 'Newegg',
      slug: 'newegg',
      tagline: 'Mainly online retailer focused on PC parts, components, specs, and filters.',
      color: '#1e3a5f',
      affiliate_url: getCfgUrl('newegg', 'https://www.newegg.com/'),
      affiliate_slug: 'newegg',
      cta_label: 'Check price at Newegg',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Mainly online fulfillment; shipping speeds vary by Newegg vs. marketplace seller.',
      returns_summary: 'Check seller and return policy first, especially on marketplace listings.',
      membership_name: '',
      pros: [
        'Detailed filters for comparing processors, graphics cards, and motherboards',
        'Buyer reviews and specs geared toward PC builders'
      ],
      cons: [
        'Includes third-party marketplace sellers with separate return terms',
        'Mainly online with no broad physical retail storefront network'
      ],
      best_for: 'Building or upgrading a PC and comparing component specifications.',
      description: 'Newegg specializes in PC parts and computer components with detailed technical filters.',
      sort_order: 5
    },
    {
      name: 'Wayfair',
      slug: 'wayfair',
      tagline: 'Huge online selection of furniture and decor across many brands and styles.',
      color: '#5b21b6',
      affiliate_url: getCfgUrl('wayfair', 'https://www.wayfair.com/'),
      affiliate_slug: 'wayfair',
      cta_label: 'Check price at Wayfair',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Large-item delivery fees and freight scheduling vary by item.',
      returns_summary: 'Check large-item return shipping fees and terms before ordering.',
      membership_name: '',
      pros: [
        'Huge catalog covering many furniture brands and interior styles'
      ],
      cons: [
        'Limited physical stores to see items before buying',
        'Assembly requirements and build quality vary across brands'
      ],
      best_for: 'Hunting for a specific furniture look across many styles and brands.',
      description: 'Wayfair offers a large online selection of furniture and home goods across multiple brands.',
      sort_order: 6
    },
    {
      name: 'IKEA',
      slug: 'ikea',
      tagline: 'Focused in-house furniture designs, physical showrooms, and mostly flat-pack assembly.',
      color: '#0051ba',
      affiliate_url: getCfgUrl('ikea', 'https://www.ikea.com/'),
      affiliate_slug: 'ikea',
      cta_label: 'Check price at IKEA',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Delivery costs vary by order size and distance; store pickup also available.',
      returns_summary: 'Review IKEA return policies for opened vs. unopened items.',
      membership_name: 'IKEA Family',
      pros: [
        'Showrooms where you can inspect designs in person before buying',
        'Consistent in-house designs suited to modern rooms and small spaces'
      ],
      cons: [
        'Mostly flat-pack furniture requiring self-assembly'
      ],
      best_for: 'Simple modern rooms, small spaces, and seeing furniture in a showroom first.',
      description: 'IKEA designs its own furniture lines with physical showrooms and mostly flat-pack packaging.',
      sort_order: 7
    },
    {
      name: 'Chewy',
      slug: 'chewy',
      tagline: 'Online pet food and supplies store with Autoship repeat delivery.',
      color: '#1d4ed8',
      affiliate_url: getCfgUrl('chewy', 'https://www.chewy.com/'),
      affiliate_slug: 'chewy',
      cta_label: 'Check price at Chewy',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Online delivery to your door, including scheduled Autoship orders.',
      returns_summary: 'Check Chewy return terms for food, prescriptions, and supplies.',
      membership_name: 'Autoship',
      pros: [
        'Convenient online ordering and scheduled Autoship for heavy bags and supplies'
      ],
      cons: [
        'Limited in-person vet care locations compared to store chains'
      ],
      best_for: 'Hassle-free online delivery and scheduled repeat pet supplies.',
      description: 'Chewy focuses on online convenience and scheduled Autoship delivery for pet food and supplies.',
      sort_order: 8
    },
    {
      name: 'Petco',
      slug: 'petco',
      tagline: 'Physical stores plus online shopping with grooming, training, and vet services.',
      color: '#0f766e',
      affiliate_url: getCfgUrl('petco', 'https://www.petco.com/'),
      affiliate_slug: 'petco',
      cta_label: 'Check price at Petco',
      promo_badge: '',
      rating: 0,
      price_rating: 0,
      shipping_rating: 0,
      returns_rating: 0,
      support_rating: 0,
      shipping_summary: 'Online shipping, Repeat Delivery, and local store pickup options.',
      returns_summary: 'In-store and online return options depending on item.',
      membership_name: 'Repeat Delivery',
      pros: [
        'Physical stores plus online shopping and Repeat Delivery',
        'In-person grooming, training, and vet services at many locations'
      ],
      cons: [
        'First-order repeat-delivery discounts may not continue on later orders'
      ],
      best_for: 'Pet parents wanting in-store help, grooming, training, or vet services.',
      description: 'Petco combines online Repeat Delivery with physical retail stores offering pet services.',
      sort_order: 9
    }
  ];

  const storeMap = {};
  for (const s of seedStores) {
    let existing = db.prepare('SELECT id, affiliate_url FROM stores WHERE slug = ?').get(s.slug);
    if (!existing) {
      const info = insertStore.run(
        s.name, s.slug, s.tagline, s.color, '', s.affiliate_url, s.affiliate_slug,
        s.cta_label, s.promo_badge, s.rating, s.price_rating, s.shipping_rating,
        s.returns_rating, s.support_rating, s.shipping_summary, s.returns_summary,
        s.membership_name, JSON.stringify(s.pros), JSON.stringify(s.cons),
        s.best_for, s.description, 1, 1, s.sort_order, now, now
      );
      storeMap[s.slug] = Number(info.lastInsertRowid);
    } else {
      storeMap[s.slug] = existing.id;
      // Clean out any earlier invented affiliate tag so store-links.json homepage URL is used
      if (existing.affiliate_url && existing.affiliate_url.includes('smartstorerev-20')) {
        db.prepare('UPDATE stores SET affiliate_url = ?, updated_at = ? WHERE id = ?').run(s.affiliate_url, now, existing.id);
      }
    }

    const linkExisting = db.prepare('SELECT id, destination_url FROM affiliate_links WHERE slug = ?').get(s.affiliate_slug);
    if (!linkExisting) {
      insertLink.run(
        `${s.name} Official Store`,
        s.affiliate_slug,
        s.affiliate_url,
        storeMap[s.slug],
        s.cta_label,
        `Store link managed via store-links.json for ${s.name}`,
        now,
        now
      );
    } else if (linkExisting.destination_url && linkExisting.destination_url.includes('smartstorerev-20')) {
      db.prepare('UPDATE affiliate_links SET destination_url = ?, updated_at = ? WHERE id = ?').run(s.affiliate_url, now, linkExisting.id);
    }
  }

  // Also clean any old invented Amazon Prime affiliate link tag if present
  db.prepare(`
    UPDATE affiliate_links
    SET destination_url = 'https://www.amazon.com/amazonprime', updated_at = ?
    WHERE slug = 'amazon-prime' AND destination_url LIKE '%smartstorerev-20%'
  `).run(now);

  // 5. Seed initial articles if DB is completely empty, AND always ensure the 4 requested blog comparison posts exist
  const insertArticle = db.prepare(`
    INSERT INTO articles (
      title, slug, type, excerpt, content, store_id, secondary_store_id,
      card_color, card_label, featured_image, author, read_time, rating,
      verdict, pros, cons, comparison_rows, meta_title, meta_description,
      status, show_on_home, is_featured_hero, sort_order, views,
      published_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const articleCount = db.prepare('SELECT COUNT(*) AS count FROM articles').get().count;
  let featuredComparisonId = null;

  if (articleCount === 0) {
    const initialArticles = [
      {
        title: 'Amazon vs. Walmart',
        slug: 'amazon-vs-walmart',
        type: 'comparison',
        excerpt: 'Delivery, returns, marketplace sellers, and membership options, side by side.',
        store_id: storeMap.amazon || null,
        secondary_store_id: storeMap.walmart || null,
        card_color: '#0d2340',
        card_label: 'Comparison',
        read_time: 5,
        rating: null,
        verdict: 'Choose Amazon for fast delivery across a broad catalog and convenient drop-off options. Choose Walmart for groceries, everyday budgets, and local store pickup or returns.',
        comparison_rows: [
          { feature: 'Strength', storeAValue: 'Wide product selection and fast fulfillment', storeBValue: 'Low everyday prices and groceries', winner: '' },
          { feature: 'Membership', storeAValue: 'Amazon Prime', storeBValue: 'Walmart+', winner: '' },
          { feature: 'Physical Footprint', storeAValue: 'Drop-off partner locations', storeBValue: 'Physical stores across the US', winner: '' },
          { feature: 'Marketplace Note', storeAValue: 'Check who ships and sells each listing', storeBValue: 'Filter third-party sellers when needed', winner: '' }
        ],
        meta_title: 'Amazon vs. Walmart: Delivery, Returns & Membership Compared',
        meta_description: 'Side-by-side comparison of Amazon vs. Walmart covering selection, fulfillment, return rules, and memberships.',
        show_on_home: 0,
        is_featured_hero: 1,
        sort_order: 1,
        content: `## How Amazon and Walmart compare

Both Amazon and Walmart cover everyday essentials, electronics, and household supplies, though each has different strengths depending on what you buy.

### Everyday groceries vs. broad catalog

Walmart is commonly used for weekly groceries and household basics alongside physical store pickup. Amazon shines when you want broad variety across electronics, accessories, and specialty items.

### Watch out for third-party sellers

Both platforms include independent marketplace sellers whose shipping speeds and return policies can differ from items sold directly by the store.

[[cta:amazon|Check price at Amazon]]

[[cta:walmart|Check price at Walmart]]`
      },
      {
        title: 'Amazon overview: what to know before you order',
        slug: 'amazon-review',
        type: 'review',
        excerpt: 'Fulfillment options, third-party sellers, returns, and membership basics.',
        store_id: storeMap.amazon || null,
        card_color: '#112847',
        card_label: 'Amazon',
        read_time: 4,
        rating: null,
        verdict: 'Check whether an item ships from and is sold by Amazon or a third-party seller before placing your order.',
        meta_title: 'Amazon Overview: What to Know Before You Order',
        meta_description: 'Key things to check before ordering from Amazon, including seller listings, Prime delivery, and return steps.',
        show_on_home: 1,
        sort_order: 1,
        content: `## Ordering from Amazon

Before checking out, confirm who sells and ships the product listed under the buy button. Items fulfilled by third-party sellers can have different return requirements.

[[cta:amazon|Check price at Amazon]]`
      },
      {
        title: 'Walmart overview: pickup, delivery and marketplace tips',
        slug: 'walmart-review',
        type: 'review',
        excerpt: 'Everyday essentials, local store pickup, and seller checks.',
        store_id: storeMap.walmart || null,
        card_color: '#0d567e',
        card_label: 'Walmart',
        read_time: 4,
        rating: null,
        verdict: 'Use the retailer filter on Walmart.com when you want to view items sold directly by Walmart rather than outside marketplace sellers.',
        meta_title: 'Walmart Overview: Pickup, Delivery & Marketplace Tips',
        meta_description: 'What to know before shopping at Walmart online, including store pickup, Walmart+, and third-party seller checks.',
        show_on_home: 1,
        sort_order: 2,
        content: `## Shopping at Walmart online

Walmart combines online shipping with store pickup and local delivery options across thousands of US locations.

[[cta:walmart|Check price at Walmart]]`
      },
      {
        title: 'Target overview: store brands and pickup options',
        slug: 'target-review',
        type: 'review',
        excerpt: 'Curated home and apparel labels, Target Circle 360, and Drive Up.',
        store_id: storeMap.target || null,
        card_color: '#8b1d2c',
        card_label: 'Target',
        read_time: 4,
        rating: null,
        verdict: 'Target is a strong fit when you prefer curated home and apparel brands paired with Drive Up curbside pickup.',
        meta_title: 'Target Overview: Store Brands & Pickup Options',
        meta_description: 'Overview of shopping at Target online, including its own home and clothing labels and Drive Up pickup.',
        show_on_home: 1,
        sort_order: 3,
        content: `## Shopping at Target

Target carries its own home and apparel brands alongside everyday essentials and Drive Up pickup options.

[[cta:target|Check price at Target]]`
      },
      {
        title: 'Best Buy overview: electronics and in-store support',
        slug: 'best-buy-review',
        type: 'review',
        excerpt: 'TVs, laptops, appliances, physical stores, and Geek Squad services.',
        store_id: storeMap['best-buy'] || null,
        card_color: '#2a3c52',
        card_label: 'Best Buy',
        read_time: 4,
        rating: null,
        verdict: 'Best Buy makes sense when you want to see TVs or laptops in person, pick up locally, or use Geek Squad services.',
        meta_title: 'Best Buy Overview: Electronics & In-Store Support',
        meta_description: 'What to know before buying electronics at Best Buy, including store pickup, Geek Squad services, and return windows.',
        show_on_home: 1,
        sort_order: 4,
        content: `## Buying tech at Best Buy

With physical stores across the US, Best Buy allows buyers to compare displays in person, pick up orders locally, and access Geek Squad services.

[[cta:best-buy|Check price at Best Buy]]`
      },
      {
        title: 'How to spot fake reviews before you buy',
        slug: 'how-to-spot-fake-reviews',
        type: 'guide',
        excerpt: 'Five quick checks that take a few minutes.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 4,
        rating: null,
        verdict: 'Checking review dates, product variants, and mid-tier reviews helps avoid misleading listings.',
        meta_title: 'How to Spot Fake Reviews Before You Buy',
        meta_description: 'Quick checks to spot mismatched product reviews, suspicious timing clusters, and generic feedback before ordering.',
        show_on_home: 1,
        sort_order: 1,
        content: `## Quick checks before ordering

1. Confirm the reviews match the exact product variant shown in the photos.
2. Read mid-tier reviews for practical details about sizing, build, and trade-offs.
3. Sort by most recent to spot unusual bursts of identical phrasing.`
      },
      {
        title: 'Free shipping: what to check at checkout',
        slug: 'free-shipping-checklist',
        type: 'guide',
        excerpt: 'Make sure shipping thresholds and totals actually work in your favor.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 3,
        rating: null,
        verdict: 'Compare final pre-tax totals across stores and watch for third-party seller shipping exclusions.',
        meta_title: 'Free Shipping: What to Check at Checkout',
        meta_description: 'How to compare delivered totals, check free shipping minimums, and watch for marketplace exclusions.',
        show_on_home: 1,
        sort_order: 2,
        content: `## Before paying at checkout

1. Compare the final delivered total rather than looking only at the item subtotal.
2. Check whether third-party marketplace items are excluded from sitewide free shipping banners.
3. Review outbound and return shipping rules together.`
      },
      {
        title: 'Return policies: a checklist for online shoppers',
        slug: 'return-policies-checklist',
        type: 'guide',
        excerpt: 'Know your options before you pay.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 4,
        rating: null,
        verdict: 'Check category exceptions, return shipping fees, and seller-specific rules before buying.',
        meta_title: 'Return Policies: A Checklist for Online Shoppers',
        meta_description: 'A practical checklist for checking return deadlines, electronics exceptions, and restocking rules.',
        show_on_home: 1,
        sort_order: 3,
        content: `## Five checks before buying

1. Check when the return window starts and ends.
2. Look for shorter electronics or final-sale category exceptions.
3. Confirm whether return shipping fees apply on oversized or large items.`
      }
    ];

    for (const a of initialArticles) {
      const info = insertArticle.run(
        a.title, a.slug, a.type, a.excerpt, a.content, a.store_id || null, a.secondary_store_id || null,
        a.card_color, a.card_label, a.featured_image || '', 'LoopBuy', a.read_time || 4, a.rating ?? null,
        a.verdict || '', JSON.stringify(a.pros || []), JSON.stringify(a.cons || []),
        JSON.stringify(a.comparison_rows || []), a.meta_title || a.title, a.meta_description || a.excerpt,
        'published', a.show_on_home ? 1 : 0, a.is_featured_hero ? 1 : 0, a.sort_order || 0, 0,
        now, now, now
      );
      if (a.is_featured_hero) {
        featuredComparisonId = Number(info.lastInsertRowid);
      }
    }
  } else {
    const heroArt = db.prepare('SELECT id FROM articles WHERE is_featured_hero = 1 LIMIT 1').get();
    featuredComparisonId = heroArt ? heroArt.id : null;
  }

  // Always ensure the 4 requested blog comparison posts exist and show on both Home & Blog List
  const requestedBlogPosts = [
    {
      title: 'Walmart vs Target: Which Is Better for Everyday Shopping?',
      slug: 'walmart-vs-target',
      type: 'blog',
      excerpt: 'Walmart vs Target compared on price, style, groceries and membership.',
      store_id: storeMap.walmart || null,
      secondary_store_id: storeMap.target || null,
      card_color: '#0d567e',
      card_label: 'Walmart vs Target',
      read_time: 3,
      rating: null,
      verdict: 'Choose Walmart to stretch your budget. Choose Target for a nicer browsing experience and stylish basics.',
      meta_title: 'Walmart vs Target: Which Is Better for Everyday Shopping?',
      meta_description: 'Walmart vs Target compared on price, style, groceries and membership.',
      sort_order: 1,
      content: `Walmart and Target both sell almost everything a home needs, but they suit different shoppers.

| Store | Strength | Membership | Online |
| --- | --- | --- | --- |
| Walmart | Low everyday prices, wide range | Walmart+ | Large marketplace with outside sellers |
| Target | Style and store brands | Target Circle 360 | More curated selection |

### Price and groceries

Walmart is usually the first stop for a tight budget and a big grocery list. Compare the exact item, since sales can change the winner.

### Home and clothing

Target is a good pick if design matters to you, with its own home and apparel labels.

> **Watch out:** On Walmart.com, check whether Walmart or a third-party seller is selling the item, because terms can differ.`
    },
    {
      title: 'Best Buy vs Newegg: Where Should You Buy Tech?',
      slug: 'best-buy-vs-newegg',
      type: 'blog',
      excerpt: 'Best Buy vs Newegg for laptops, TVs and PC parts.',
      store_id: storeMap['best-buy'] || null,
      secondary_store_id: storeMap.newegg || null,
      card_color: '#2a3c52',
      card_label: 'Best Buy vs Newegg',
      read_time: 3,
      rating: null,
      verdict: 'Best Buy for convenience and support. Newegg for building or upgrading a PC.',
      meta_title: 'Best Buy vs Newegg: Where Should You Buy Tech?',
      meta_description: 'Best Buy vs Newegg for laptops, TVs and PC parts.',
      sort_order: 2,
      content: `| Store | Strength | Physical stores | Help |
| --- | --- | --- | --- |
| Best Buy | TVs, laptops, appliances | Yes, across the US | Geek Squad services |
| Newegg | PC parts and components | Mainly online | Specs, filters and buyer reviews |

### For most buyers

Best Buy lets you see a TV or laptop before buying and pick it up in store.

### For PC builders

Newegg's filters make it easier to compare processors, graphics cards and motherboards.

> **Watch out:** Newegg also has marketplace sellers. Check the seller and return policy first.`
    },
    {
      title: 'Wayfair vs IKEA: Which Is Better for Furniture?',
      slug: 'wayfair-vs-ikea',
      type: 'blog',
      excerpt: 'Wayfair vs IKEA on style, assembly, range and delivery.',
      store_id: storeMap.wayfair || null,
      secondary_store_id: storeMap.ikea || null,
      card_color: '#5b21b6',
      card_label: 'Wayfair vs IKEA',
      read_time: 3,
      rating: null,
      verdict: 'Wayfair for choice. IKEA for consistent designs you can see in person.',
      meta_title: 'Wayfair vs IKEA: Which Is Better for Furniture?',
      meta_description: 'Wayfair vs IKEA on style, assembly, range and delivery.',
      sort_order: 3,
      content: `| Store | Range | Try before buying | Assembly |
| --- | --- | --- | --- |
| Wayfair | Huge, many brands and styles | Limited physical stores | Varies by product |
| IKEA | Focused in-house designs | Showrooms | Mostly flat-pack |

### Style

Wayfair suits people hunting for a specific look. IKEA suits simple, modern rooms and small spaces.

### Quality

Both vary by product. Read materials and dimensions, not only the photos.

> **Watch out:** Large-item delivery and return costs can change the real price.`
    },
    {
      title: 'Chewy vs Petco: Where Should Pet Parents Shop?',
      slug: 'chewy-vs-petco',
      type: 'blog',
      excerpt: 'Chewy vs Petco on repeat delivery, stores and pet services.',
      store_id: storeMap.chewy || null,
      secondary_store_id: storeMap.petco || null,
      card_color: '#0d6553',
      card_label: 'Chewy vs Petco',
      read_time: 3,
      rating: null,
      verdict: 'Chewy for hassle-free delivery. Petco for hands-on help.',
      meta_title: 'Chewy vs Petco: Where Should Pet Parents Shop?',
      meta_description: 'Chewy vs Petco on repeat delivery, stores and pet services.',
      sort_order: 4,
      content: `| Store | Strength | Repeat orders | In-person services |
| --- | --- | --- | --- |
| Chewy | Online convenience | Autoship | Limited vet care locations |
| Petco | Stores plus online | Repeat Delivery | Grooming, training, vet services at many stores |

### Food and supplies

Chewy is handy for heavy bags delivered to your door on a schedule.

### Services

Petco makes sense if you want grooming or training and like to shop in person.

> **Watch out:** First-order repeat-delivery discounts may not continue on later orders.`
    }
  ];

  for (const post of requestedBlogPosts) {
    const existingPost = db.prepare('SELECT id FROM articles WHERE slug = ?').get(post.slug);
    if (!existingPost) {
      insertArticle.run(
        post.title,
        post.slug,
        post.type,
        post.excerpt,
        post.content,
        post.store_id,
        post.secondary_store_id,
        post.card_color,
        post.card_label,
        post.featured_image || '',
        'LoopBuy',
        post.read_time,
        post.rating,
        post.verdict,
        '[]',
        '[]',
        '[]',
        post.meta_title,
        post.meta_description,
        'published',
        1,
        0,
        post.sort_order,
        0,
        now,
        now,
        now
      );
    }
  }

  // Ensure seeded & comparison posts have editorial product images assigned if empty
  const defaultImages = {
    'walmart-vs-target': '/images/walmart-vs-target.jpg',
    'best-buy-vs-newegg': '/images/best-buy-vs-newegg.jpg',
    'wayfair-vs-ikea': '/images/wayfair-vs-ikea.jpg',
    'chewy-vs-petco': '/images/chewy-vs-petco.jpg',
    'amazon-vs-walmart': '/images/hero-shopping.jpg',
    'amazon-review': '/images/retail-essentials.jpg',
    'walmart-review': '/images/walmart-vs-target.jpg',
    'target-review': '/images/wayfair-vs-ikea.jpg',
    'best-buy-review': '/images/best-buy-vs-newegg.jpg',
    'how-to-spot-fake-reviews': '/images/hero-shopping.jpg',
    'free-shipping-checklist': '/images/guide-shipping.jpg',
    'return-policies-checklist': '/images/retail-essentials.jpg'
  };
  const setImgStmt = db.prepare("UPDATE articles SET featured_image = ? WHERE slug = ? AND (featured_image IS NULL OR featured_image = '')");
  for (const [slug, imgPath] of Object.entries(defaultImages)) {
    setImgStmt.run(imgPath, slug);
  }

  // 6. Site Settings (dark palette defaults, zero invented contact email)
  const existingSite = getSetting('site');
  if (!existingSite) {
    setSetting('site', {
      siteName: 'SmartStore Reviews',
      brandPrimary: 'SmartStore',
      brandSecondary: 'Reviews',
      footerBrandName: 'Smart Store Reviews',
      tagline: 'Clear reviews and comparisons of popular US stores, so you know what to expect before you buy.',
      baseUrl: 'http://localhost:3000',
      pageBg: '#090e1a',
      cardBg: '#111a2e',
      disclosureEnabled: true,
      disclosureText: 'Disclosure: we may earn a commission from links on this site, at no extra cost to you.',
      disclosureBg: '#050912',
      disclosureTextColor: '#94a3b8',
      searchEnabled: true,
      searchPlaceholder: 'Search articles',
      heroHeadline: 'Shop with confidence.',
      heroSubtitle: 'Clear reviews and comparisons of popular US stores, so you know what to expect before you buy.',
      heroCtaText: 'Read store reviews',
      heroCtaUrl: '/reviews',
      heroBg: '#0f1c33',
      heroCtaBg: '#f59e0b',
      heroCtaColor: '#090e1a',
      heroFeaturedEnabled: true,
      heroFeaturedEyebrow: 'Featured comparison',
      heroFeaturedArticleId: featuredComparisonId,
      heroFeaturedTitleOverride: '',
      heroFeaturedExcerptOverride: '',
      heroFeaturedBg: '#14223b',
      heroFeaturedAccentColor: '#f59e0b',
      latestReviewsTitle: 'Latest reviews',
      latestReviewsLimit: 8,
      buyingGuidesTitle: 'Buying guides',
      buyingGuidesLimit: 6,
      showComparisonsSection: false,
      comparisonsSectionTitle: 'Store comparisons',
      comparisonsSectionLimit: 4,
      showBlogSection: true,
      blogSectionTitle: 'Latest blog posts',
      blogSectionLimit: 8,
      footerBg: '#050912',
      footerNotice: 'Disclosure: This site may contain affiliate links. We may earn a commission at no extra cost to you.',
      defaultMetaTitleSuffix: 'SmartStore Reviews',
      defaultMetaDescription: 'Clear store comparisons and practical buying guides for online shoppers.',
      customHeadHtml: '',
      skimlinksId: '315649X1804548',
      contactEmail: 'loopdailybuy@gmail.com',
      contactFormEnabled: true,
      newsletterEnabled: false,
      newsletterTitle: 'Get weekly store updates',
      newsletterSubtitle: 'Practical buying guides and store comparison updates straight to your inbox.'
    });
  } else {
    const nextSite = { ...existingSite };
    let changed = false;
    if (!nextSite.pageBg) {
      Object.assign(nextSite, {
        pageBg: '#090e1a',
        cardBg: '#111a2e',
        disclosureBg: '#050912',
        disclosureTextColor: '#94a3b8',
        heroBg: '#0f1c33',
        heroCtaBg: '#f59e0b',
        heroCtaColor: '#090e1a',
        heroFeaturedBg: '#14223b',
        heroFeaturedAccentColor: '#f59e0b',
        footerBg: '#050912'
      });
      changed = true;
    }
    if (!nextSite.contactEmail || nextSite.contactEmail === 'editorial@smartstorereviews.com') {
      nextSite.contactEmail = 'loopdailybuy@gmail.com';
      changed = true;
    }
    if (nextSite.blogSectionTitle === 'Latest articles & deals') {
      nextSite.blogSectionTitle = 'Latest blog posts';
      changed = true;
    }
    if ((nextSite.blogSectionLimit || 0) < 8) {
      nextSite.blogSectionLimit = 8;
      changed = true;
    }
    if (nextSite.skimlinksId === undefined) {
      nextSite.skimlinksId = '315649X1804548';
      changed = true;
    }
    if (changed) {
      setSetting('site', nextSite);
    }
  }

  // 7. Static Pages (About, Affiliate Disclosure, Privacy Policy, Contact — no invented names/emails)
  const pageCount = db.prepare('SELECT COUNT(*) AS count FROM pages').get().count;
  if (pageCount === 0) {
    const insertPage = db.prepare(`
      INSERT INTO pages (slug, title, subtitle, content, meta_title, meta_description, is_system, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?)
    `);

    insertPage.run(
      'about',
      'About LoopBuy & SmartStore Reviews',
      'Clear comparisons and practical shopping guides published by LoopBuy.',
      `## About LoopBuy

**SmartStore Reviews** is operated by **LoopBuy**. We publish plain-language store comparisons and buying guides designed to help shoppers compare retailers on selection, delivery options, memberships, and return considerations before buying.

### How our content is organized

- **Store comparisons:** Side-by-side overviews showing where different retailers fit best.
- **Buying guides:** Practical checklists covering shipping totals, return windows, and marketplace seller checks.
- **Official store links:** Direct outbound links to store websites so you can check current prices and policies directly on the retailer's site.

### Transparency & contact

Some outbound links on this site may be affiliate links, meaning LoopBuy may earn a commission from qualifying purchases at no extra cost to you. Questions or corrections can be sent to [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com) or via our [Contact](/contact) page.`,
      'About LoopBuy — SmartStore Reviews',
      'About LoopBuy and how SmartStore Reviews organizes store comparisons and buying guides.',
      now
    );

    insertPage.run(
      'affiliate-disclosure',
      'Affiliate Disclosure',
      'How outbound store links and commissions work for LoopBuy.',
      `## Affiliate disclosure

This website is operated by **LoopBuy** and may contain affiliate links. We may earn a commission at no extra cost to you if you click a store link and make a qualifying purchase.

### What this means for readers

- **Same price for you:** Using a link on this site does not increase the price you pay at the store.
- **Official retailer checkouts:** All purchases, shipping, and returns happen directly on the retailer's own website under their terms.
- **Independent comparisons:** We highlight trade-offs, marketplace seller cautions, and policy details to help you choose what fits your needs.

If you have questions about our affiliate partnerships, contact **LoopBuy** at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com).`,
      'Affiliate Disclosure — LoopBuy',
      'Affiliate disclosure for LoopBuy explaining how outbound store links and commissions work.',
      now
    );

    insertPage.run(
      'privacy-policy',
      'Privacy Policy',
      'How LoopBuy handles visitor inquiries and basic site data.',
      `## Information we collect

**LoopBuy** (operator of SmartStore Reviews) collects only the minimum information required to operate this website and respond to messages you choose to send.

### 1. Contact messages & email signups

If you submit a message through our Contact page or email [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com), we store your name, email address, subject, and message so we can reply to your inquiry. We do not sell or rent email addresses to third parties.

### 2. Outbound store links

When you click an outbound store link (\`/go/...\`), we may log aggregate click counts and basic technical metadata (such as the referring article) before redirecting you to the store's website. External stores maintain their own privacy policies and cookies once you visit their sites.

### 3. Questions or removal requests

You can email [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com) or use our [Contact](/contact) page at any time to ask questions about your inquiry data or request deletion.`,
      'Privacy Policy — LoopBuy',
      'Privacy policy for LoopBuy covering contact inquiries, outbound links, and cookies.',
      now
    );

    insertPage.run(
      'contact',
      'Contact LoopBuy',
      'Have a question, correction, or partnership inquiry? Reach out to LoopBuy below.',
      `## Get in touch

**LoopBuy** welcomes reader feedback, store policy corrections, and partnership inquiries. Send a message using the form below or email us directly.`,
      'Contact LoopBuy — SmartStore Reviews',
      'Contact LoopBuy with feedback, corrections, or store inquiries.',
      now
    );
  }
}
