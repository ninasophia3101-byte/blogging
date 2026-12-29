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

  // 3. Footer Links (About, Contact, Privacy Policy, Affiliate Disclosure, Terms of Use)
  const currentFooter = getSetting('footer_links');
  const requiredFooter = [
    { id: 'about', label: 'About', url: '/about', visible: true, order: 1 },
    { id: 'contact', label: 'Contact', url: '/contact', visible: true, order: 2 },
    { id: 'privacy-policy', label: 'Privacy Policy', url: '/privacy-policy', visible: true, order: 3 },
    { id: 'affiliate-disclosure', label: 'Affiliate Disclosure', url: '/affiliate-disclosure', visible: true, order: 4 },
    { id: 'terms', label: 'Terms of Use', url: '/terms', visible: true, order: 5 }
  ];
  if (!currentFooter) {
    setSetting('footer_links', requiredFooter);
  } else if (!currentFooter.some((item) => item.url === '/terms')) {
    const existingUrls = new Set(requiredFooter.map((r) => r.url));
    setSetting('footer_links', [
      ...requiredFooter,
      ...currentFooter.filter((f) => !existingUrls.has(f.url))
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

  const enrichedStandardArticles = [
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

Both Amazon and Walmart cover everyday essentials, electronics, and household supplies, though each has different strengths depending on what you buy and how quickly you need your order.

### Everyday groceries vs. broad catalog

Walmart is commonly used for weekly groceries, pantry staples, and household basics alongside physical store pickup options across the US. Amazon is widely used when you want broad variety across electronics, home office accessories, books, and specialty categories in one checkout.

### Delivery, pickup, and memberships

Both retailers offer paid membership programs—**Amazon Prime** and **Walmart+**—that include shipping perks and additional benefits. If you live near a Walmart Supercenter, curbside or in-store pickup can also eliminate waiting on carrier delivery for eligible in-stock items.

### Watch out for third-party sellers

Both platforms host independent third-party marketplace sellers alongside direct retail inventory. Before ordering, check who ships and sells the listing, since shipping timelines, warranty coverage, and return rules can vary by seller.

### How to decide before checkout

Open both product pages when buying higher-ticket items or weekly essentials. Compare the final pre-tax total with shipping included, confirm the seller name, and check the exact return deadline on the item listing.`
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
      content: `## Ordering from Amazon: key checks before checkout

Amazon carries one of the broadest product selections online, spanning electronics, home goods, books, and everyday consumables. Because listings mix direct Amazon inventory with outside marketplace sellers, a quick inspection before clicking Buy helps avoid surprises.

### 1. Check who ships and sells the item

Right near the checkout box, Amazon displays both **Ships from** and **Sold by** details. Items sold and shipped directly by Amazon typically follow standard Amazon return workflows, whereas third-party sellers who handle their own shipping may have separate return policies or timelines.

### 2. Review product variations and recent buyer photos

Multi-option product pages sometimes group different sizes, colors, or models together. Make sure the photos and customer feedback you read match the exact option currently selected in your cart.

### 3. Understand shipping and return drop-offs

Eligible orders qualify for standard free shipping thresholds or Amazon Prime shipping speeds, and many returns can be dropped off at participating partner locations depending on your ZIP code and item category.`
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

Walmart pairs an expansive online catalog with thousands of physical US stores, making it practical for groceries, household staples, and everyday essentials.

### 1. Online shipping vs. local store pickup

When an item is stocked at a nearby Walmart store, you can often choose curbside pickup or local store delivery alongside standard shipping. Comparing both options at checkout helps you pick the fastest or most convenient fulfillment method.

### 2. Filter out third-party sellers when needed

Walmart.com hosts many outside marketplace sellers. If you prefer items fulfilled and supported directly by Walmart, use the **Retailer** filter on search pages and check the seller line on the product page before paying.

### 3. Check category return exceptions

While many standard household goods carry generous return windows, electronics, marketplace items, and seasonal clearance merchandise can follow shorter timelines—always read the return line listed on the item page.`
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
      content: `## Shopping at Target online and in-store

Target stands out for a curated shopping experience centered around its in-house home decor, apparel, kitchenware, and everyday basic brands.

### 1. Curated catalog and private-label brands

Rather than overwhelming shoppers with thousands of identical unbranded listings, Target highlights a narrower selection of national brands alongside its own design-focused store labels.

### 2. Drive Up and Order Pickup

For local shoppers, Target's Drive Up curbside pickup and Order Pickup options let you buy online and pick up from your local store without waiting on parcel carriers. Membership tiers such as **Target Circle 360** also expand delivery options for eligible orders.

### 3. Review electronics and seasonal return windows

Target's standard return rules and owned-brand policies differ from electronics return deadlines, so verify the specific return window printed in your cart before buying high-ticket tech or gifts.`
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
      content: `## Buying electronics and appliances at Best Buy

With physical locations across the US, Best Buy combines online ordering with in-store product displays, local pickup, and technical support.

### 1. See big-ticket electronics in person

For TVs, laptops, monitors, and kitchen appliances, visiting a showroom lets you inspect screen finishes, keyboard feel, and physical dimensions before committing.

### 2. In-store pickup and Geek Squad services

Buying directly from an authorized electronics retailer helps avoid grey-market warranty issues. Best Buy also offers **Geek Squad** setup, repair, and protection services at local store counters.

### 3. Check return windows and restocking rules

Electronics return policies can be shorter than general merchandise policies, and specific categories such as unlocked phones, cameras, or drones may carry restocking terms—always check the product's return policy link before opening factory seals.`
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
      content: `## Five quick checks before ordering online

Star averages alone don't tell the full story on large marketplaces. Spending two minutes scanning the details below helps filter out recycled listings and low-value feedback.

### 1. Match reviews to the exact item variation

Check buyer photos and opening sentences to make sure the feedback actually describes the item you are viewing—not an unrelated older product merged into the same listing.

### 2. Read middle-ground reviews first

Extreme positive or angry one-line reviews often miss practical context. Mid-tier reviews usually highlight real-world build quirks, sizing details, or missing accessories.

### 3. Look at timestamps when sorting by Most Recent

Unnatural bursts of glowing reviews posted within the same short timeframe—followed by complaints—can be a warning sign.

### 4. Inspect real buyer photos

Unedited home photos show real material finishes, scale, and packaging far more accurately than studio renders.

### 5. Watch for repetitive keyword phrasing

Be cautious when multiple reviewers repeat the exact title string of the listing word-for-word without sharing specific usage details.`
    },
    {
      title: 'Free shipping: what to check at checkout',
      slug: 'free-shipping-checklist',
      type: 'guide',
      excerpt: 'Make sure shipping thresholds and totals actually work in your favor.',
      card_color: '#0d6553',
      card_label: 'Buying guide',
      read_time: 4,
      rating: null,
      verdict: 'Compare final pre-tax totals across stores and watch for third-party seller shipping exclusions.',
      meta_title: 'Free Shipping: What to Check at Checkout',
      meta_description: 'How to compare delivered totals, check free shipping minimums, and watch for marketplace exclusions.',
      show_on_home: 1,
      sort_order: 2,
      content: `## What to check before paying at checkout

Free shipping banners are easy to misread when comparing two retailers. Run through these quick checks before submitting your order.

### 1. Compare total delivered cost, not just the shipping line

Some sellers build delivery costs directly into the item price while advertising free shipping. Always compare the final pre-tax cart total across two stores before assuming one is a better value.

### 2. Check whether cart-padding makes sense

If you only need one item and are short of a free shipping threshold, adding unnecessary filler items often costs more out of pocket than simply paying the standard shipping charge. Only pad a cart with everyday consumables you already use regularly.

### 3. Watch for third-party marketplace exclusions

Sitewide free shipping banners frequently apply only to items shipped directly by the retailer. Independent marketplace sellers may set their own shipping rates and delivery speeds.

### 4. Check return shipping rules at the same time

Free outbound shipping does not always mean free return shipping—especially for oversized furniture, rugs, or heavy home items.`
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
      content: `## Five checks before you pay

Checking a store's return rules takes less than a minute and helps avoid costly surprises if an item doesn't fit or arrives damaged.

### 1. Check when the return clock starts

Confirm whether the return window counts from the **order date** or the **delivery date**, especially when shipping takes several days.

### 2. Watch for category exceptions

Electronics, appliances, mattresses, and clearance or final-sale items frequently carry shorter return windows than everyday clothing or home decor.

### 3. Look for restocking or return label fees

Large items such as furniture or specialized electronics may deduct return freight or restocking charges unless an item arrived defective.

### 4. Verify third-party seller terms

When buying from a marketplace listing, confirm whether returns are handled by the primary retailer or must be shipped directly back to the third-party seller.

### 5. Keep original packaging until you decide

Retain boxes, foam inserts, tags, and serial stickers until you confirm everything works as expected.`
    }
  ];

  const articleCount = db.prepare('SELECT COUNT(*) AS count FROM articles').get().count;
  let featuredComparisonId = null;

  if (articleCount === 0) {
    for (const a of enrichedStandardArticles) {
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
    // Upgrade older thin seeded stubs automatically if they are still short
    for (const a of enrichedStandardArticles) {
      const existing = db.prepare('SELECT id, content FROM articles WHERE slug = ?').get(a.slug);
      if (existing && String(existing.content || '').length < 700) {
        db.prepare('UPDATE articles SET content = ?, author = ?, updated_at = ? WHERE id = ?')
          .run(a.content, 'LoopBuy', now, existing.id);
      }
    }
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

  // 6. Site Settings (dark palette defaults, LoopBuy Blogs brand aligned with loopbuyblogs.com)
  const existingSite = getSetting('site');
  if (!existingSite) {
    setSetting('site', {
      siteName: 'LoopBuy Blogs',
      brandPrimary: 'LoopBuy',
      brandSecondary: 'Blogs',
      footerBrandName: 'LoopBuy Blogs',
      tagline: 'Clear comparisons and buying guides for popular US stores, so you know what to expect before you buy.',
      baseUrl: 'https://www.loopbuyblogs.com',
      pageBg: '#090e1a',
      cardBg: '#111a2e',
      disclosureEnabled: true,
      disclosureText: 'Disclosure: This site may contain affiliate links. We may earn a commission at no extra cost to you.',
      disclosureBg: '#050912',
      disclosureTextColor: '#94a3b8',
      searchEnabled: true,
      searchPlaceholder: 'Search articles',
      heroHeadline: 'Shop with confidence.',
      heroSubtitle: 'Clear comparisons and buying guides for popular US stores, so you know what to expect before you buy.',
      heroCtaText: 'Read store guides',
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
      latestReviewsTitle: 'Store guides',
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
      defaultMetaTitleSuffix: 'LoopBuy Blogs',
      defaultMetaDescription: 'Clear store comparisons and practical buying guides for online shoppers, published by LoopBuy.',
      customHeadHtml: '',
      skimlinksId: '315649X1804548',
      creatorHandle: '@sincerelyninasophia',
      featuredVideoUrl: 'https://www.instagram.com/reel/Cs9xdCavy51/?cnvx=MWloZXMwOGJtanJueg==',
      youtubeUrl: '',
      instagramUrl: 'https://www.instagram.com/sincerelyninasophia/',
      tiktokUrl: 'https://www.tiktok.com/@sincerelyninasophia',
      pinterestUrl: '',
      contactEmail: 'loopdailybuy@gmail.com',
      contactFormEnabled: true,
      newsletterEnabled: true,
      newsletterTitle: 'Get new store comparisons & updates',
      newsletterSubtitle: 'Follow LoopBuy Blogs for new shopping guides and store updates.'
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
    if (nextSite.siteName === 'SmartStore Reviews') {
      nextSite.siteName = 'LoopBuy Blogs';
      nextSite.brandPrimary = 'LoopBuy';
      nextSite.brandSecondary = 'Blogs';
      nextSite.footerBrandName = 'LoopBuy Blogs';
      nextSite.defaultMetaTitleSuffix = 'LoopBuy Blogs';
      changed = true;
    }
    if (!nextSite.baseUrl || nextSite.baseUrl.includes('localhost')) {
      nextSite.baseUrl = 'https://www.loopbuyblogs.com';
      changed = true;
    }
    if (nextSite.latestReviewsTitle === 'Latest reviews') {
      nextSite.latestReviewsTitle = 'Store guides';
      changed = true;
    }
    if (nextSite.heroCtaText === 'Read store reviews') {
      nextSite.heroCtaText = 'Read store guides';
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
    if (nextSite.youtubeUrl === undefined) {
      nextSite.youtubeUrl = '';
      nextSite.instagramUrl = 'https://www.instagram.com/sincerelyninasophia/';
      nextSite.tiktokUrl = 'https://www.tiktok.com/@sincerelyninasophia';
      nextSite.pinterestUrl = '';
      changed = true;
    } else {
      if (!nextSite.instagramUrl) {
        nextSite.instagramUrl = 'https://www.instagram.com/sincerelyninasophia/';
        changed = true;
      }
      if (!nextSite.tiktokUrl) {
        nextSite.tiktokUrl = 'https://www.tiktok.com/@sincerelyninasophia';
        changed = true;
      }
    }
    if (!nextSite.creatorHandle) {
      nextSite.creatorHandle = '@sincerelyninasophia';
      changed = true;
    }
    if (!nextSite.featuredVideoUrl) {
      nextSite.featuredVideoUrl = 'https://www.instagram.com/reel/Cs9xdCavy51/?cnvx=MWloZXMwOGJtanJueg==';
      changed = true;
    }
    if (nextSite.newsletterEnabled === false && nextSite.newsletterTitle === 'Get weekly store updates') {
      nextSite.newsletterEnabled = true;
      nextSite.newsletterTitle = 'Get new store comparisons & updates';
      nextSite.newsletterSubtitle = 'Follow LoopBuy Blogs for new shopping guides and store updates.';
      changed = true;
    }
    if (changed) {
      setSetting('site', nextSite);
    }
  }

  // 7. Compliance & Informational Pages (About, Affiliate Disclosure, Privacy Policy, Contact, Terms of Use)
  const insertPage = db.prepare(`
    INSERT INTO pages (slug, title, subtitle, content, meta_title, meta_description, is_system, is_published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?)
  `);

  const compliancePages = [
    {
      slug: 'about',
      title: 'About LoopBuy Blogs',
      subtitle: 'Clear store comparisons and practical shopping guides published by LoopBuy.',
      meta_title: 'About LoopBuy Blogs — LoopBuy',
      meta_description: 'About LoopBuy Blogs (loopbuyblogs.com), operated by LoopBuy, covering store comparisons and shopping checklists.',
      content: `## About LoopBuy Blogs

**LoopBuy Blogs** (` + '`https://www.loopbuyblogs.com`' + `) is owned and operated by **LoopBuy**. We publish plain-language retail comparisons and practical shopping guides to help everyday shoppers understand store strengths, memberships, pickup options, and return considerations before purchasing online.

### Editorial approach

- **Side-by-side store comparisons:** Clear breakdowns comparing everyday stores, electronics retailers, furniture brands, and pet supply stores.
- **Shopping checklists:** Practical tips on inspecting product variations, understanding shipping thresholds, checking marketplace sellers, and verifying return policies.
- **Direct store access:** Outbound links point to official store websites so readers can confirm current prices, stock, and exact checkout terms directly with the retailer.

### Editorial independence & monetization

LoopBuy Blogs participates in affiliate marketing programs and publisher monetization networks such as Skimlinks. This means we may earn a commission when readers click outbound store links and make qualifying purchases, at no additional cost to the reader. Affiliate relationships never guarantee positive placement or override factual trade-offs.

### Creator channels & contact

Follow LoopBuy on Instagram at [@sincerelyninasophia](https://www.instagram.com/sincerelyninasophia/) and on TikTok at [@sincerelyninasophia](https://www.tiktok.com/@sincerelyninasophia). Questions, content corrections, or business inquiries can be sent to [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com) or through our [Contact](/contact) page.`
    },
    {
      slug: 'affiliate-disclosure',
      title: 'Affiliate Disclosure',
      subtitle: 'How outbound store links and affiliate commissions work on LoopBuy Blogs.',
      meta_title: 'Affiliate Disclosure — LoopBuy Blogs',
      meta_description: 'FTC affiliate disclosure for LoopBuy Blogs operated by LoopBuy.',
      content: `## Affiliate & monetization disclosure

**LoopBuy Blogs** (` + '`https://www.loopbuyblogs.com`' + `), operated by **LoopBuy**, contains affiliate links and uses affiliate monetization technology (including Skimlinks and direct merchant affiliate programs). We may earn a commission at no extra cost to you when you click links to partner stores and complete a qualifying purchase.

### What this means for you

- **No extra cost:** Clicking an outbound link on LoopBuy Blogs does not increase the price you pay at any store.
- **Direct retailer transactions:** All purchases, shipping, customer support, warranties, and returns are handled directly by the respective merchant under their terms and policies.
- **Transparent editorial notes:** Every post includes a clear affiliate disclosure notice at the top of the article, and we regularly highlight marketplace seller cautions and return rules to help shoppers make informed decisions.

For affiliate partnership or compliance questions, please contact **LoopBuy** at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com).`
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      subtitle: 'How LoopBuy collects, uses, and protects visitor information on LoopBuy Blogs.',
      meta_title: 'Privacy Policy — LoopBuy Blogs',
      meta_description: 'Privacy Policy for LoopBuy Blogs explaining cookies, Skimlinks affiliate tracking, contact inquiries, and user rights.',
      content: `## Privacy Policy for LoopBuy Blogs

This Privacy Policy describes how **LoopBuy** ("we," "us," or "our") handles information collected on **LoopBuy Blogs** (` + '`https://www.loopbuyblogs.com`' + `).

### 1. Information you voluntarily provide

When you submit a message through our [Contact](/contact) page or email us at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com), we collect your name, email address, subject, and message solely to respond to your inquiry or feedback. We do not sell, rent, or trade your email address or contact information to third parties.

### 2. Affiliate links, cookies, and third-party tracking

LoopBuy Blogs uses affiliate monetization scripts (including **Skimlinks**) and outbound store links. When you visit our site or click an outbound retailer link, third-party affiliate networks and partner stores may place cookies or use similar tracking technologies in your browser to attribute qualifying referrals. These external services operate under their own privacy policies once you click through to a merchant website.

You can manage or disable cookies through your browser settings at any time.

### 3. Basic operational logs

When you click store links or submit forms, basic non-sensitive technical metadata (such as referring article slug and timestamp) may be logged to measure site usage and keep links working properly.

### 4. Your privacy rights & contact

Depending on your jurisdiction (including GDPR/CCPA rights where applicable), you may request access to, correction of, or deletion of any personal inquiry data you have submitted. Contact **LoopBuy** at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com) or via our [Contact](/contact) page.`
    },
    {
      slug: 'contact',
      title: 'Contact LoopBuy',
      subtitle: 'Reach out to LoopBuy for reader questions, corrections, or affiliate inquiries.',
      meta_title: 'Contact LoopBuy — LoopBuy Blogs',
      meta_description: 'Contact LoopBuy via loopdailybuy@gmail.com or our contact form.',
      content: `## Get in touch with LoopBuy

We welcome reader feedback, store policy updates, editorial corrections, and affiliate partnership inquiries. Use the contact form below or email **LoopBuy** directly at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com).`
    },
    {
      slug: 'terms',
      title: 'Terms of Use',
      subtitle: 'Terms governing your use of LoopBuy Blogs.',
      meta_title: 'Terms of Use — LoopBuy Blogs',
      meta_description: 'Terms of Use for LoopBuy Blogs operated by LoopBuy.',
      content: `## Terms of Use

By accessing **LoopBuy Blogs** (` + '`https://www.loopbuyblogs.com`' + `), operated by **LoopBuy**, you agree to these Terms of Use.

### 1. Informational purpose

All store comparisons, overviews, and buying guides on this website are provided for general informational purposes only. Product availability, prices, shipping thresholds, membership perks, and return windows change frequently—always verify final details directly on the retailer's website before purchasing.

### 2. Third-party websites

LoopBuy Blogs links to independent third-party retail websites. We are not responsible for the products, checkout processes, shipping fulfillment, or privacy practices of external merchants.

### 3. Contact

For questions regarding these terms, contact **LoopBuy** at [loopdailybuy@gmail.com](mailto:loopdailybuy@gmail.com).`
    }
  ];

  for (const pg of compliancePages) {
    const existingPage = db.prepare('SELECT id, content, meta_title FROM pages WHERE slug = ?').get(pg.slug);
    if (!existingPage) {
      insertPage.run(
        pg.slug,
        pg.title,
        pg.subtitle,
        pg.content,
        pg.meta_title,
        pg.meta_description,
        now
      );
    } else if (
      (
        (String(existingPage.content || '').includes('SmartStore Reviews') && !String(existingPage.meta_title || '').includes('LoopBuy Blogs')) ||
        (pg.slug === 'about' && !String(existingPage.content || '').includes('tiktok.com/@sincerelyninasophia'))
      )
    ) {
      db.prepare(`
        UPDATE pages
        SET title = ?, subtitle = ?, content = ?, meta_title = ?, meta_description = ?, updated_at = ?
        WHERE id = ?
      `).run(pg.title, pg.subtitle, pg.content, pg.meta_title, pg.meta_description, now, existingPage.id);
    }
  }
}
