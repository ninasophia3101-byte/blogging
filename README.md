# SmartStore Reviews

An affiliate store review, comparison, and buying-guide blogging platform built with Node.js, Express, built-in SQLite (`node:sqlite`), and a hidden PIN-protected React Admin Dashboard.

## Features

- **Dark Editorial Storefront:** Eye-comfortable midnight-slate theme with top affiliate disclosure bar, live article search, hero + featured comparison card, store reviews, buying guides, comparison matrices, store directory (`/stores`, `/store/:slug`), and static pages (`/about`, `/affiliate-disclosure`, `/privacy-policy`, `/contact`).
- **Tracked Affiliate Links (`/go/:slug`):** Automatic cloaked redirects with click logging by link, store, and referring article.
- **Hidden PIN-Protected Admin Dashboard (`/admin`):** Unlinked from the public site and protected by a PIN gate (default PIN: `4046`, customizable inside Settings). Manage stores, blog posts, reviews, comparisons, buying guides, affiliate links, homepage colors/copy, header/footer menus, custom pages, contact messages, subscribers, and media uploads.

## Quick Start

```bash
npm install
npm run build:admin
npm start
```

- Public blog: `http://localhost:3000/`
- Hidden Admin Console: `http://localhost:3000/admin` (Default PIN: `4046`)
