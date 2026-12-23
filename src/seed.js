import crypto from 'node:crypto';
import { db, getSetting, setSetting, hashPin } from './db.js';

export function seedIfNeeded() {
  const now = new Date().toISOString();

  // 1. Admin Auth PIN (default: 4046)
  if (!getSetting('admin_auth')) {
    const { salt, hash } = hashPin('4046');
    setSetting('admin_auth', {
      pinHash: hash,
      pinSalt: salt,
      sessionSecret: crypto.randomBytes(32).toString('hex')
    });
  }

  // 2. Navigation Items
  if (!getSetting('nav_items')) {
    setSetting('nav_items', [
      { id: 'home', label: 'Home', url: '/', visible: true, order: 1 },
      { id: 'reviews', label: 'Reviews', url: '/reviews', visible: true, order: 2 },
      { id: 'comparisons', label: 'Comparisons', url: '/comparisons', visible: true, order: 3 },
      { id: 'guides', label: 'Guides', url: '/guides', visible: true, order: 4 },
      { id: 'about', label: 'About', url: '/about', visible: true, order: 5 }
    ]);
  }

  // 3. Footer Links
  if (!getSetting('footer_links')) {
    setSetting('footer_links', [
      { id: 'affiliate-disclosure', label: 'Affiliate disclosure', url: '/affiliate-disclosure', visible: true, order: 1 },
      { id: 'privacy-policy', label: 'Privacy policy', url: '/privacy-policy', visible: true, order: 2 },
      { id: 'contact', label: 'Contact', url: '/contact', visible: true, order: 3 }
    ]);
  }

  // 4. Stores
  const storeCount = db.prepare('SELECT COUNT(*) AS count FROM stores').get().count;
  const storeMap = {};

  if (storeCount === 0) {
    const insertStore = db.prepare(`
      INSERT INTO stores (
        name, slug, tagline, color, logo_url, affiliate_url, affiliate_slug,
        cta_label, promo_badge, rating, price_rating, shipping_rating,
        returns_rating, support_rating, shipping_summary, returns_summary,
        membership_name, pros, cons, best_for, description, is_featured, is_active,
        sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedStores = [
      {
        name: 'Amazon',
        slug: 'amazon',
        tagline: 'Unmatched selection and fast Prime delivery on millions of everyday items.',
        color: '#112847',
        affiliate_url: 'https://www.amazon.com/?tag=smartstorerev-20',
        affiliate_slug: 'amazon',
        cta_label: 'Shop at Amazon',
        promo_badge: 'Prime 1-2 Day Delivery',
        rating: 4.7,
        price_rating: 4.6,
        shipping_rating: 4.9,
        returns_rating: 4.8,
        support_rating: 4.4,
        shipping_summary: 'Free 1–2 day shipping with Prime; $35 minimum without Prime.',
        returns_summary: '30-day returns on most items with Whole Foods, Kohl’s, or UPS drop-off.',
        membership_name: 'Amazon Prime ($14.99/mo or $139/yr)',
        pros: [
          'Fastest nationwide 1–2 day and same-day delivery network',
          'Massive product catalog with verified purchase review filters',
          'Frictionless label-free drop-off returns in most US cities',
          'Frequent Lightning Deals, Subscribe & Save discounts, and Prime Day sales'
        ],
        cons: [
          'Third-party marketplace quality varies — seller checks are essential',
          'Sponsored listings clutter top search results',
          'Prime membership fee increased to $139/year'
        ],
        best_for: 'Fast delivery, household essentials, everyday gadgets, and hassle-free returns.',
        description: 'Amazon remains the benchmark for online convenience in the United States, combining vast inventory with rapid fulfillment and easy drop-off returns.',
        sort_order: 1
      },
      {
        name: 'Walmart',
        slug: 'walmart',
        tagline: 'Everyday low prices on groceries, home goods, and electronics with local store pickup.',
        color: '#0d567e',
        affiliate_url: 'https://www.walmart.com/',
        affiliate_slug: 'walmart',
        cta_label: 'Shop at Walmart',
        promo_badge: 'Rollback Deals & Pickup',
        rating: 4.5,
        price_rating: 4.8,
        shipping_rating: 4.4,
        returns_rating: 4.6,
        support_rating: 4.2,
        shipping_summary: 'Free shipping on $35+ orders; free same-day pickup at 4,600+ stores.',
        returns_summary: '90-day return window for most items; easy in-store or curbside returns.',
        membership_name: 'Walmart+ ($12.95/mo or $98/yr)',
        pros: [
          'Consistently lowest everyday prices on groceries and household staples',
          'Generous 90-day return window on most merchandise',
          'Same-day curbside pickup and local delivery from nearby Supercenters',
          'Walmart+ includes Paramount+ Essential and fuel discounts'
        ],
        cons: [
          'Third-party marketplace sellers can have slower shipping and stricter returns',
          'Inventory accuracy for local store pickup occasionally lags',
          'Phone/chat support is less streamlined than in-store customer service'
        ],
        best_for: 'Budget-conscious families, groceries, bulk home essentials, and local store returns.',
        description: 'Walmart leverages over 4,600 US physical stores to pair aggressive everyday pricing with convenient local pickup and a 90-day return policy.',
        sort_order: 2
      },
      {
        name: 'Target',
        slug: 'target',
        tagline: 'Curated home decor, apparel, and everyday essentials with Circle rewards.',
        color: '#8b1d2c',
        affiliate_url: 'https://www.target.com/',
        affiliate_slug: 'target',
        cta_label: 'Shop at Target',
        promo_badge: '5% Off with Circle Card',
        rating: 4.5,
        price_rating: 4.3,
        shipping_rating: 4.5,
        returns_rating: 4.8,
        support_rating: 4.5,
        shipping_summary: 'Free 2-day shipping on $35+ or any order with Target Circle Card; 2-hour Drive Up.',
        returns_summary: '90-day standard returns (up to 1 year for Target-owned brands!).',
        membership_name: 'Target Circle (Free) / Circle 360 ($99/yr)',
        pros: [
          'Industry-leading 1-year return guarantee on Target owned brands',
          'Fast, free Drive Up curbside pickup ready in around 2 hours',
          'Extra 5% instant discount on virtually everything with Circle Card',
          'Well-curated home, beauty, and apparel brands without marketplace clutter'
        ],
        cons: [
          'Narrower catalog than Amazon or Walmart for niche hardware or parts',
          'Electronics have a shorter 30-day return window (15 days for Apple)',
          'Base prices on national brands are often similar to MSRP without Circle deals'
        ],
        best_for: 'Home decor, seasonal shopping, curated apparel, baby gear, and fast Drive Up pickup.',
        description: 'Target delivers a cleaner, curated shopping experience with standout private-label brands and one of retail’s best return guarantees.',
        sort_order: 3
      },
      {
        name: 'Best Buy',
        slug: 'best-buy',
        tagline: 'Authorized electronics retailer with Geek Squad support and reliable price matching.',
        color: '#2a3c52',
        affiliate_url: 'https://www.bestbuy.com/',
        affiliate_slug: 'best-buy',
        cta_label: 'Shop at Best Buy',
        promo_badge: 'Price Match Guarantee',
        rating: 4.4,
        price_rating: 4.2,
        shipping_rating: 4.5,
        returns_rating: 4.0,
        support_rating: 4.6,
        shipping_summary: 'Free standard shipping for My Best Buy members (free tier) and 1-hour store pickup.',
        returns_summary: '15-day return window for standard buyers (60 days for Plus/Total members).',
        membership_name: 'My Best Buy (Free) / Plus ($49.99/yr) / Total ($179.99/yr)',
        pros: [
          '100% authorized retailer — zero counterfeit or grey-market risk on expensive tech',
          'Price matches Amazon, Walmart, Target, and major competitors at checkout',
          'Same-day 1-hour store pickup and local Geek Squad repairs',
          'Open-box Certified deals offer major savings on laptops, TVs, and audio'
        ],
        cons: [
          'Strict 15-day return window unless you pay for Plus or Total membership',
          'Restocking fees (up to 15%) apply on certain drones, cameras, and unlocked phones',
          'Upsell prompts for protection plans and warranties at checkout'
        ],
        best_for: 'Laptops, TVs, appliances, Apple gear, and shoppers who want authorized warranty support.',
        description: 'Best Buy is the safest major US destination for high-ticket electronics when authenticity, price matching, and local pickup matter.',
        sort_order: 4
      }
    ];

    for (const s of seedStores) {
      const info = insertStore.run(
        s.name, s.slug, s.tagline, s.color, '', s.affiliate_url, s.affiliate_slug,
        s.cta_label, s.promo_badge, s.rating, s.price_rating, s.shipping_rating,
        s.returns_rating, s.support_rating, s.shipping_summary, s.returns_summary,
        s.membership_name, JSON.stringify(s.pros), JSON.stringify(s.cons),
        s.best_for, s.description, 1, 1, s.sort_order, now, now
      );
      storeMap[s.slug] = Number(info.lastInsertRowid);
    }

    // Create default cloaked affiliate links for each store
    const insertLink = db.prepare(`
      INSERT INTO affiliate_links (name, slug, destination_url, store_id, cta_text, notes, is_active, clicks, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
    `);

    for (const s of seedStores) {
      insertLink.run(
        `${s.name} Main Store Link`,
        s.affiliate_slug,
        s.affiliate_url,
        storeMap[s.slug],
        s.cta_label,
        `Primary affiliate link for ${s.name}`,
        now,
        now
      );
    }
    insertLink.run(
      'Amazon Prime 30-Day Free Trial',
      'amazon-prime',
      'https://www.amazon.com/amazonprime?tag=smartstorerev-20',
      storeMap.amazon,
      'Try Amazon Prime Free for 30 Days',
      'High-converting Prime trial CTA',
      now,
      now
    );
    insertLink.run(
      'Walmart+ Free Trial',
      'walmart-plus',
      'https://www.walmart.com/plus',
      storeMap.walmart,
      'Try Walmart+ Free for 30 Days',
      'Walmart+ membership CTA',
      now,
      now
    );
  } else {
    const rows = db.prepare('SELECT id, slug FROM stores').all();
    for (const r of rows) storeMap[r.slug] = r.id;
  }

  // 5. Articles (Reviews, Featured Comparison, Buying Guides)
  const articleCount = db.prepare('SELECT COUNT(*) AS count FROM articles').get().count;
  let featuredComparisonId = null;

  if (articleCount === 0) {
    const insertArticle = db.prepare(`
      INSERT INTO articles (
        title, slug, type, excerpt, content, store_id, secondary_store_id,
        card_color, card_label, featured_image, author, read_time, rating,
        verdict, pros, cons, comparison_rows, meta_title, meta_description,
        status, show_on_home, is_featured_hero, sort_order, views,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedArticles = [
      // Featured Comparison
      {
        title: 'Amazon vs. Walmart',
        slug: 'amazon-vs-walmart',
        type: 'comparison',
        excerpt: 'Prices, delivery, returns and membership, side by side.',
        store_id: storeMap.amazon || null,
        secondary_store_id: storeMap.walmart || null,
        card_color: '#0d2340',
        card_label: 'Comparison',
        read_time: 7,
        rating: 4.7,
        verdict: 'Choose Amazon for fastest 1–2 day selection on electronics, home office gear, and niche products. Choose Walmart for groceries, lower everyday prices on staples, and easy 90-day in-store returns.',
        comparison_rows: [
          { feature: 'Everyday Pricing', storeAValue: 'Competitive; fluctuates dynamically', storeBValue: 'Often cheaper on groceries & staples', winner: 'Walmart' },
          { feature: 'Shipping Speed', storeAValue: '1–2 days (same-day in major metros)', storeBValue: '2-day shipping + same-day store delivery', winner: 'Amazon' },
          { feature: 'Free Shipping Minimum', storeAValue: '$35 (free with Prime)', storeBValue: '$35 (free with Walmart+)', winner: 'Tie' },
          { feature: 'Return Window', storeAValue: '30 days standard', storeBValue: '90 days on most items', winner: 'Walmart' },
          { feature: 'Membership Cost', storeAValue: '$139/year (Prime)', storeBValue: '$98/year (Walmart+)', winner: 'Walmart' },
          { feature: 'Product Selection', storeAValue: 'Massive catalog across all categories', storeBValue: 'Strong essentials; growing marketplace', winner: 'Amazon' }
        ],
        meta_title: 'Amazon vs. Walmart (2026): Prices, Delivery, Returns & Membership Compared',
        meta_description: 'Side-by-side comparison of Amazon vs. Walmart across everyday prices, shipping speeds, return policies, and Prime vs. Walmart+ membership value.',
        show_on_home: 0,
        is_featured_hero: 1,
        sort_order: 1,
        content: `## How Amazon and Walmart stack up

Both Amazon and Walmart dominate US online retail, yet they shine in surprisingly different shopping scenarios. Rather than assuming one is always cheaper or faster, it pays to look at **total checkout price, delivery reliability, return windows, and membership perks**.

### 1. Prices and everyday value

Walmart’s core strength remains consistent **Everyday Low Prices** across pantry groceries, cleaning supplies, toiletries, and national household brands. Amazon uses dynamic pricing that frequently matches Walmart on popular items—especially during Lightning Deals—but non-sale staples can occasionally creep higher.

> **Smart tip:** Before checking out on a cart over $50, open both tabs. For household consumables, Walmart wins roughly 6 out of 10 times; for tech accessories and specialty items, Amazon usually carries better mid-tier alternatives.

### 2. Delivery speed and convenience

If you need a cable, gift, or household part by tomorrow morning, **Amazon Prime** is still unmatched. Its regional fulfillment centers deliver next-day or same-day across most US metro areas without charging extra fees.

**Walmart** fights back with its physical footprint: over 4,600 stores allow **free same-day curbside pickup**, which can be even faster than waiting for a delivery van if a Supercenter is ten minutes away.

[[cta:amazon]]

[[cta:walmart]]

### 3. Return policies compared

This is where Walmart quietly beats Amazon for casual shoppers:

- **Walmart** offers a **90-day return window** on most goods (30 days on most electronics, 14 days on postpaid phones) and lets you hand items directly to a customer service desk or curbside associate.
- **Amazon** defaults to **30 days** on most orders, though drop-offs at Whole Foods, Amazon Fresh, UPS Stores, and Kohl’s require zero box or printed label on eligible items.

### 4. Amazon Prime vs. Walmart+

| Feature | Amazon Prime ($139/yr) | Walmart+ ($98/yr) |
| --- | --- | --- |
| Free shipping | 1–2 day on millions of items | Free shipping, no order minimum |
| Grocery delivery | Amazon Fresh / Whole Foods perks | Free delivery from local store ($35+ min) |
| Streaming bonus | Prime Video + Amazon Music | Paramount+ Essential included |
| Fuel savings | 10¢/gal at select stations | 10¢/gal at Exxon, Mobil & Walmart |

### The bottom line

If your household orders weekly online packages, streams Prime Video, and values ultra-fast shipping on niche products, **Amazon Prime justifies its higher price**. If you mainly buy groceries, family staples, and want the lowest annual fee plus a 90-day return safety net, **Walmart (and Walmart+) is tough to beat**.`
      },
      // 4 Store Reviews
      {
        title: 'Amazon review: what to know before you order',
        slug: 'amazon-review',
        type: 'review',
        excerpt: 'Prices, shipping, returns and support, plus who should shop here.',
        store_id: storeMap.amazon || null,
        card_color: '#112847',
        card_label: 'Amazon',
        read_time: 6,
        rating: 4.7,
        verdict: 'Amazon remains the best all-around US retailer for fast shipping and hassle-free returns, provided you verify third-party sellers before hitting Buy Now.',
        pros: [
          'Unbeatable 1–2 day delivery reliability on Prime-eligible inventory',
          'Easy label-free returns via Whole Foods, Kohl’s, and UPS',
          'Competitive pricing with price-drop alerts and Subscribe & Save'
        ],
        cons: [
          'Search results include heavy sponsored placements',
          'Third-party marketplace items require checking seller ratings'
        ],
        meta_title: 'Amazon Review: Prices, Shipping, Returns & Customer Support',
        meta_description: 'Honest Amazon store review covering real pricing, Prime vs. non-Prime shipping, 30-day returns, customer service, and who should shop here.',
        show_on_home: 1,
        sort_order: 1,
        content: `## Is Amazon still worth using as your default online store?

Amazon’s biggest edge isn’t always having the single lowest sticker price—it’s **predictable fulfillment**. When an item says *Ships from Amazon*, you know within a tight window when it will arrive and how easily you can return it if something goes wrong.

### Prices and deals

Amazon adjusts prices multiple times per day to stay competitive with Walmart, Target, and Best Buy. You’ll get the strongest discounts through:

- **Subscribe & Save:** 5% to 15% off recurring household goods when 5+ subscriptions ship together.
- **Amazon Resale (formerly Warehouse):** Steep markdowns on inspected open-box items backed by Amazon’s normal 30-day return window.
- **Coupon checkboxes:** Always look right under the price for green instant-clip coupons before adding to cart.

### Shipping: Prime vs. standard checkout

Without Prime, orders over **$35** qualify for free shipping, though delivery typically takes **4–6 business days**. With Prime ($14.99/month or $139/year), eligible items arrive in **1–2 days**, and often same-day in major cities.

[[cta:amazon]]

### Returns and customer support

Most items shipped by Amazon carry a **30-day return window**. In most ZIP codes, you don’t even need a printer or shipping box—simply show the QR code at Whole Foods, Staples, Kohl’s, or a UPS Store. Refunds frequently trigger as soon as the barcode is scanned.

> **Watch out for third-party sellers:** Under the Buy Box, always verify who *Ships from* and *Sold by*. Third-party sellers that ship their own packages may charge return shipping or restocking fees.

### Who should shop here?

Amazon is ideal for **busy households, gift buyers on tight deadlines, and shoppers who value effortless returns**. If you’re buying high-ticket appliances or strictly bulk groceries, compare Walmart or Best Buy before committing.`
      },
      {
        title: 'Walmart review: prices, delivery and returns',
        slug: 'walmart-review',
        type: 'review',
        excerpt: 'Prices, shipping, returns and support, plus who should shop here.',
        store_id: storeMap.walmart || null,
        card_color: '#0d567e',
        card_label: 'Walmart',
        read_time: 6,
        rating: 4.5,
        verdict: 'Walmart offers the strongest everyday low pricing on staples and groceries, backed by a generous 90-day return window and nationwide store pickup.',
        pros: [
          'Consistently low everyday prices without waiting for flash sales',
          '90-day return window on most categories',
          'Free curbside pickup at thousands of US locations'
        ],
        cons: [
          'Marketplace items from independent sellers require careful filtering',
          'Phone support experiences can vary compared to in-store help'
        ],
        meta_title: 'Walmart Online Review: Prices, Delivery, Returns & Pickup',
        meta_description: 'In-depth Walmart.com review examining Rollback pricing, $35 free shipping, Walmart+, 90-day return rules, and marketplace tips.',
        show_on_home: 1,
        sort_order: 2,
        content: `## What Walmart.com gets right (and what to watch out for)

Over the past few years, Walmart transformed its website from a simple store locator into a serious online rival to Amazon. Its secret weapon is combining **online checkout with 4,600+ physical stores** across the country.

### Prices and Rollbacks

Walmart doesn’t rely heavily on inflated "list prices" followed by fake discounts. Its baseline prices on **groceries, cleaning products, storage totes, baby gear, and budget TVs** routinely beat competitors by 5% to 15%.

### Shipping, pickup, and Walmart+

You have three ways to get orders fast:

1. **Free Shipping ($35+):** Standard orders over $35 ship free in 2–4 days for everyone.
2. **Free Curbside Pickup:** Order online and pick up from a dedicated parking spot—often ready in under 4 hours.
3. **Walmart+ ($98/year):** Removes the $35 shipping minimum on Walmart-shipped items and unlocks free local store delivery on groceries over $35.

[[cta:walmart]]

### Returns and seller filtering

Walmart’s **90-day standard return window** is three times longer than Amazon’s. Even better, most items bought online can be returned directly at any Walmart store counter.

**Important filter tip:** On Walmart search pages, enable the **Retailer -> Walmart** filter if you want to hide third-party marketplace sellers, which often carry shorter return windows and separate shipping fees.

### Who should shop here?

Walmart is a top choice for **budget-focused families, grocery delivery shoppers, and anyone living near a Supercenter** who appreciates fast pickup and easy in-person returns.`
      },
      {
        title: 'Target review: is it worth it?',
        slug: 'target-review',
        type: 'review',
        excerpt: 'Prices, shipping, returns and support, plus who should shop here.',
        store_id: storeMap.target || null,
        card_color: '#8b1d2c',
        card_label: 'Target',
        read_time: 5,
        rating: 4.5,
        verdict: 'Target shines for stylish private-label home goods, effortless 2-hour Drive Up pickup, and an unbeatable 5% Circle Card discount plus 1-year own-brand returns.',
        pros: [
          'Extra 5% savings with Target Circle Card (debit or credit)',
          '1-year return guarantee on Target-owned private labels',
          'Super-clean curated catalog with minimal marketplace junk'
        ],
        cons: [
          'Smaller inventory for niche electronics or hardware tools',
          '30-day return cap on electronics (15 days on Apple products)'
        ],
        meta_title: 'Target Review: Is Target Worth Shopping Online?',
        meta_description: 'Review of Target online shopping: Target Circle 5% savings, Drive Up curbside pickup, 90-day and 1-year return policies, and pros & cons.',
        show_on_home: 1,
        sort_order: 3,
        content: `## Why shoppers stay loyal to Target

Unlike giant open marketplaces that list thousands of nearly identical generic brands, Target acts more like a **curated department store**. Its exclusive private-label lines—like *Threshold*, *Good & Gather*, *Cat & Jack*, and *Heyday*—deliver predictable quality at fair prices.

### Prices and Target Circle perks

Sticker prices at Target sit right around standard retail, **unless you stack Target Circle**:

- **Target Circle (Free):** Digital coupons, category deals, and personalized bonus offers right inside the app.
- **Target Circle Card (5% Off):** Available as a reloadable/debit card tied to your checking account, shaving an automatic **5% off nearly every order** plus giving free 2-day shipping with no minimum.

### Delivery and 2-hour Drive Up

Target’s **Drive Up** service is widely considered the smoothest curbside pickup experience in US retail. Orders usually come out in under 2 hours, and you can even hand returns to the team member right from your car window at participating stores.

[[cta:target]]

### Return policy highlights

Standard items have a **90-day return policy**, extended by 30 extra days if you paid with a Circle Card. Best of all, Target-owned brands come with a **full 1-year satisfaction guarantee** with your receipt or Target account lookup.

### Who should shop here?

Target is best for **parents, renters decorating a space, seasonal shoppers, and anyone who wants curated quality without sifting through unverified third-party sellers**.`
      },
      {
        title: 'Best Buy review: a good place to buy electronics?',
        slug: 'best-buy-review',
        type: 'review',
        excerpt: 'Prices, shipping, returns and support, plus who should shop here.',
        store_id: storeMap['best-buy'] || null,
        card_color: '#2a3c52',
        card_label: 'Best Buy',
        read_time: 6,
        rating: 4.4,
        verdict: 'Best Buy is one of the safest places to buy laptops, TVs, and appliances thanks to authorized warranties, competitor price matching, and 1-hour store pickup.',
        pros: [
          'Authorized dealer warranties with zero counterfeit risk',
          'Price matches Amazon, Walmart, and Target at checkout',
          'Great Open-Box deals and fast 1-hour local store pickup'
        ],
        cons: [
          'Short 15-day return window for non-paid members',
          'Restocking fees apply to select cameras and cellular devices'
        ],
        meta_title: 'Best Buy Review: Is It a Good Place to Buy Electronics?',
        meta_description: 'Best Buy review covering electronics pricing, price match guarantee, 15-day return policy, Geek Squad support, and Open-Box deals.',
        show_on_home: 1,
        sort_order: 4,
        content: `## Buying high-ticket tech: why Best Buy still matters

When buying a $10 phone case, marketplace sellers are fine. When spending **$1,200 on an OLED TV, laptop, or Apple device**, getting a grey-market unit with a voided manufacturer warranty is an expensive headache. Best Buy eliminates that risk entirely.

### Prices, Price Match, and Open-Box savings

Best Buy matches exact-model prices sold and shipped directly by **Amazon, Walmart, Target, and B&H Photo**—simply chat with support online or ask an associate in-store.

Also check **Open-Box Certified** listings on big-ticket gear: customer returns inspected by Geek Squad regularly sell for **10% to 25% off** with full manufacturer warranty intact.

[[cta:best-buy]]

### The catch: pay attention to the 15-day return window

Unlike Walmart or Target’s 90-day policies, standard Best Buy shoppers only get **15 days** to return most electronics. Upgrading to **My Best Buy Plus ($49.99/yr)** expands that window to **60 days** and often pays for itself with member-only sales.

### Customer support & Geek Squad

Having a physical tech counter nearby makes warranty exchanges and screen repairs far less stressful than mailing an expensive laptop across the country.

### Who should shop here?

Best Buy is the clear winner for **TVs, laptops, major appliances, gaming consoles, and anyone who wants authentic warranties and local pickup on launch day**.`
      },
      // 3 Buying Guides
      {
        title: 'How to spot fake reviews before you buy',
        slug: 'how-to-spot-fake-reviews',
        type: 'guide',
        excerpt: 'Five quick checks that take a few minutes.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 5,
        verdict: 'Checking review timestamps, photo authenticity, and 3-star complaints takes under two minutes and prevents most bad impulse buys.',
        meta_title: 'How to Spot Fake Reviews Before You Buy (5 Quick Checks)',
        meta_description: 'Learn five practical checks to spot fake, incentivized, or recycled product reviews before buying on Amazon, Walmart, or other marketplaces.',
        show_on_home: 1,
        sort_order: 1,
        content: `## Five quick checks that take a few minutes

Five-star averages don’t mean what they used to. Automated bots, refunded-via-PayPal review clubs, and recycled listings regularly inflate mediocre products to **4.7 stars**. Before spending your money, run through these five checks in two minutes.

### 1. Check the product being reviewed (variant hijacking)

Scroll through the reviewer photos and early text descriptions. If you are looking at a **USB-C hub**, yet half the 5-star reviews talk about *"great yoga pants"* or *"quiet handheld fan"*, the seller merged an old unrelated listing to inherit its high star count.

### 2. Read the 3-star and 2-star reviews first

Extreme 5-star reviews are often emotional or scripted, and 1-star reviews sometimes complain about shipping delays rather than the item itself. **Three-star reviews usually reveal the real trade-offs**—like noisy motors, flimsy hinges, or misleading dimensions.

### 3. Look for unnatural date clusters

Sort reviews by **Most Recent**. If 40 glowing, paragraph-long reviews all dropped within the exact same 48-hour window three months ago—followed by silence or 1-star complaints—that’s a classic sign of a paid burst campaign.

### 4. Inspect reviewer photos carefully

Real buyer photos look slightly messy: kitchen countertops, uneven lighting, and close-up packaging shots. Overly polished studio photos that resemble catalog banners often come from promotional seed campaigns.

### 5. Watch for vague, repetitive phrasing

Be skeptical when dozens of reviews repeat the exact product keyword phrase unnaturally (*"This Ergonomic Wireless Silent Mouse 2026 really improved my workflow!"*) without mentioning a single specific detail about battery life, size, or how they actually use it.

> **Quick checklist before checkout:** Verify the seller name, read five recent 3-star reviews, confirm reviewer photos match the exact item, and check the store’s return deadline.`
      },
      {
        title: 'Free shipping: what to check at checkout',
        slug: 'free-shipping-checklist',
        type: 'guide',
        excerpt: 'Make sure “free” really saves you money.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 4,
        verdict: 'Always compare total delivered cost—not just the shipping line—before adding filler items to hit a free-shipping threshold.',
        meta_title: 'Free Shipping: What to Check at Checkout Before Ordering',
        meta_description: 'Don’t overpay for “free” shipping. Learn how to check baked-in shipping markups, threshold math, marketplace exclusions, and return shipping traps.',
        show_on_home: 1,
        sort_order: 2,
        content: `## Make sure “free” really saves you money

“Free shipping” is one of retail’s strongest psychological triggers—shoppers will routinely spend **$18 extra** on filler items just to avoid paying a **$6 shipping fee**. Here is what to verify right before placing your order.

### 1. Check whether shipping is baked into the item price

Compare the exact item across two stores. A coffee grinder listed at **$34.99 with free shipping** isn’t a better deal than the exact same model listed at **$26.00 + $5.99 shipping** ($31.99 total). Always compare the **final pre-tax total**.

### 2. Do the threshold math honestly

If a store requires **$35** for free shipping and your cart sits at **$27** with a **$6.99** shipping fee:

- Adding a $10 item you didn’t actually need costs **$37** ($10 extra out of pocket).
- Simply paying the shipping fee costs **$33.99**—saving you real money and clutter.
- Only pad a cart with **consumables you genuinely buy every month** (toothpaste, coffee filters, trash bags).

### 3. Watch for third-party marketplace exclusions

Many big-box websites advertise *"Free shipping over $35"* in the sitewide banner, yet **third-party sellers** operating on that same site set their own shipping rates and won’t qualify for store pickup.

### 4. Verify return shipping rules too

Free *outbound* shipping doesn’t guarantee free *return* shipping. Smaller specialty stores frequently deduct **$7.95 to $12.95** from your refund for return labels—especially on shoes, furniture, and oversized items.`
      },
      {
        title: 'Return policies: a checklist for online shoppers',
        slug: 'return-policies-checklist',
        type: 'guide',
        excerpt: 'Know your options before you pay.',
        card_color: '#0d6553',
        card_label: 'Buying guide',
        read_time: 5,
        verdict: 'Check the return clock start date, restocking fees, and third-party seller rules before buying electronics, gifts, or seasonal gear.',
        meta_title: 'Return Policies: A Checklist for Online Shoppers',
        meta_description: 'A practical checklist for checking online store return policies: return windows, restocking fees, open-box penalties, and refund methods.',
        show_on_home: 1,
        sort_order: 3,
        content: `## Know your options before you pay

Most online shopping frustration doesn’t happen at checkout—it happens two weeks later when something doesn’t fit, arrives damaged, or underperforms. Spend 30 seconds scanning these five policy points before clicking Buy.

### 1. Does the clock start on order date or delivery date?

A **15-day return policy** that starts on the *order date* leaves you only 8–10 days after standard shipping arrives. Look for stores that clearly count from the **delivery date**.

### 2. Category exceptions (especially electronics!)

Even stores with generous **90-day** general policies (like Walmart and Target) shorten returns dramatically on tech:

- **TVs, laptops & cameras:** Often capped at **15 to 30 days**.
- **Apple / cellular devices:** Frequently capped at **14 or 15 days**.
- **Final sale / clearance:** Often **non-returnable** even if unopened.

### 3. Watch out for restocking fees

Before buying cameras, drones, monitors, or major appliances, search the store’s return FAQ for **"restocking fee."** Opening the factory seal on certain items can trigger a **10% to 15% deduction** unless the item is defective.

### 4. Store credit vs. original payment method

Confirm whether your refund returns to your **credit/debit card** or only issues a **store gift card / merchandise credit**. Some apparel and flash-sale sites charge a fee for card refunds while making store credit "free."

### 5. Keep original packaging until you test thoroughly

Don’t break down boxes or peel serial stickers during the first week. Many retailers require original UPC barcodes, manuals, and foam inserts for a full refund.`
      }
    ];

    for (const a of seedArticles) {
      const info = insertArticle.run(
        a.title,
        a.slug,
        a.type,
        a.excerpt,
        a.content,
        a.store_id || null,
        a.secondary_store_id || null,
        a.card_color,
        a.card_label,
        '',
        'SmartStore Editorial',
        a.read_time || 5,
        a.rating || null,
        a.verdict || '',
        JSON.stringify(a.pros || []),
        JSON.stringify(a.cons || []),
        JSON.stringify(a.comparison_rows || []),
        a.meta_title || a.title,
        a.meta_description || a.excerpt,
        'published',
        a.show_on_home ? 1 : 0,
        a.is_featured_hero ? 1 : 0,
        a.sort_order || 0,
        0,
        now,
        now,
        now
      );
      if (a.is_featured_hero) {
        featuredComparisonId = Number(info.lastInsertRowid);
      }
    }
  } else {
    const heroArt = db.prepare('SELECT id FROM articles WHERE is_featured_hero = 1 LIMIT 1').get();
    featuredComparisonId = heroArt ? heroArt.id : null;
  }

  // 6. Site Settings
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
      blogSectionTitle: 'Latest articles & deals',
      blogSectionLimit: 6,
      footerBg: '#050912',
      footerNotice: 'As an Amazon Associate I earn from qualifying purchases.',
      defaultMetaTitleSuffix: 'SmartStore Reviews',
      defaultMetaDescription: 'Clear reviews, side-by-side store comparisons, and practical buying guides for online shoppers.',
      customHeadHtml: '',
      contactEmail: 'editorial@smartstorereviews.com',
      contactFormEnabled: true,
      newsletterEnabled: false,
      newsletterTitle: 'Get weekly store & deal alerts',
      newsletterSubtitle: 'Practical buying guides and policy updates straight to your inbox.'
    });
  } else if (!existingSite.pageBg) {
    setSetting('site', {
      ...existingSite,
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
  }

  // 7. Static Pages (About, Affiliate Disclosure, Privacy Policy, Contact)
  const pageCount = db.prepare('SELECT COUNT(*) AS count FROM pages').get().count;
  if (pageCount === 0) {
    const insertPage = db.prepare(`
      INSERT INTO pages (slug, title, subtitle, content, meta_title, meta_description, is_system, is_published, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?)
    `);

    insertPage.run(
      'about',
      'About SmartStore Reviews',
      'Independent, practical evaluations of major online stores before you spend your money.',
      `## Our mission

Shopping online shouldn’t feel like guessing. **SmartStore Reviews** exists to give everyday US shoppers clear, plain-English breakdowns of popular retailers—covering real pricing, shipping thresholds, return headaches, membership math, and customer support.

### How we review stores

Every store review and buying guide focuses on the details that affect your wallet after checkout:

- **Real total cost:** Everyday pricing, membership fees, and hidden shipping minimums.
- **Delivery speed & reliability:** Standard shipping vs. store pickup and paid memberships.
- **Return friction:** Window lengths, category exceptions, restocking fees, and drop-off convenience.
- **Marketplace risk:** How easy it is to distinguish official store inventory from third-party sellers.

### Editorial independence

Some links on SmartStore Reviews are affiliate links, meaning we may earn a small commission if you purchase through them—at zero extra cost to you. Commissions never buy positive verdicts or higher store ratings.`,
      'About SmartStore Reviews',
      'Learn how SmartStore Reviews evaluates major US online retailers across pricing, delivery, returns, and support.',
      now
    );

    insertPage.run(
      'affiliate-disclosure',
      'Affiliate Disclosure',
      'How SmartStore Reviews stays free to read and transparent about commissions.',
      `## How we make money

SmartStore Reviews participates in affiliate marketing programs designed to provide a means for editorial sites to earn advertising fees by linking to partner retailers.

### What that means for you

- **No extra cost:** You pay the exact same price whether you visit a retailer directly or click a link on our site.
- **Amazon Associates Disclosure:** As an Amazon Associate I earn from qualifying purchases.
- **Other Retail Partners:** We may also earn commissions from qualifying purchases made at Walmart, Target, Best Buy, and additional retailers reviewed on this site.

### Editorial standards

Affiliate partnerships never dictate our scores, pros and cons, or buying advice. Whenever a retailer has short return windows, restocking fees, or restrictive membership rules, we highlight them clearly.`,
      'Affiliate Disclosure — SmartStore Reviews',
      'Full FTC affiliate disclosure and partner transparency statement for SmartStore Reviews.',
      now
    );

    insertPage.run(
      'privacy-policy',
      'Privacy Policy',
      'How we collect, use, and protect visitor information.',
      `## Information we collect

SmartStore Reviews respects your privacy and collects only the minimum information necessary to operate the website and answer reader inquiries.

### 1. Contact inquiries & newsletter signups

When you submit a message through our Contact page or subscribe to email updates, we collect your name, email address, and message content solely to respond or deliver requested updates. We never sell or rent email lists to third parties.

### 2. Affiliate link tracking & basic analytics

When you click an outbound retailer link (\`/go/...\`), we log aggregate click counts and basic technical metadata (such as referring article and timestamp) to measure which guides are most helpful. Partner retailers may set cookies according to their own privacy policies once you leave our site.

### 3. Your choices

You may contact us at any time via the Contact page to request deletion of any inquiry or subscription record.`,
      'Privacy Policy — SmartStore Reviews',
      'Privacy policy for SmartStore Reviews explaining cookies, affiliate link redirects, and contact data.',
      now
    );

    insertPage.run(
      'contact',
      'Contact Us',
      'Have a store you want us to review, a policy update tip, or a business inquiry?',
      `## Get in touch

We love hearing from readers. Send us a note using the form below if you spotted a store return policy change, want a specific retailer reviewed, or have a partnership question.

Typical response time is **1–2 business days**.`,
      'Contact SmartStore Reviews',
      'Send feedback, store review requests, or partnership questions to SmartStore Reviews.',
      now
    );
  }
}
