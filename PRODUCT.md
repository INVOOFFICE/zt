# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Confirmed this session: the primary visitor is a premium-curious grocer discovering Zeyttun oils; the first screen must make quality feel immediate.
- Confirmed by the project: visitors can switch between FR, EN and AR, with Arabic rendered RTL, and between MAD, EUR and USD.
- Inferred from the brief: visitors browse on small phones through wide desktops, and may arrive without prior knowledge of the brand.

## Product Purpose

Zeyttun V7 is a static, responsive demo storefront for olive oil. It lets a visitor discover formats, add products to a local cart, and place a simulated order or one relayed through a Cloudflare Worker to Google Apps Script and Google Sheets. Success for this first intervention is a calm, premium first impression that does not invent commercial facts.

## Positioning

Confirmed: this is a demonstration, not a live merchant. Products, prices, delivery terms and contact details remain indicative. The visual identity must feel gastronomic and premium without adding claims about origin, certification, awards or availability beyond the existing copy.

## Operating Context

- Local development: Wrangler at `http://127.0.0.1:8787`.
- Browser assets live in `public/`; API routes are handled by `src/worker.js`.
- GitHub-compatible static HTML, CSS and vanilla JavaScript; no framework.
- Order flow: browser → Cloudflare Worker → Google Apps Script → Google Sheets in connected mode; demo mode sends no real order.

## Capabilities and Constraints

- Preserve the original transparent logo and all Zeyttun photographs.
- Preserve FR / EN / AR with full Arabic RTL; preserve MAD / EUR / USD conversion and formatting.
- Preserve the four products and their prices, the cart, the short order form, Google Apps Script, Google Sheets, Workers, existing API routes and static architecture.
- No search or account icon, no framework, no CDN dependency, no backend changes, no SEO work, no automatic deployment.
- Scope of this step: announcement bar, header, navigation, language/currency selectors, cart icon, hero and service strip only.

## Brand Commitments

- Name: Zeyttun.
- Original transparent logo at `public/assets/images/logo.png` stays unmodified.
- Visual direction pinned by the brief: “Mediterranean Quiet Luxury × Organic Minimalism × Contemporary Moroccan Elegance”.
- Reference palette pinned by the brief: bordeaux `#730D20`, natural ivory `#F9F5EC`, olive `#414B32`, champagne `#C6A477`, soft black `#211F1A`, linen beige `#EDE7DB`.
- Existing local fonts are retained: Cormorant Garamond, Manrope and Noto Sans Arabic.

## Evidence on Hand

- `public/index.html`: current sections, announcement bar, header, hero and service strip.
- `public/css/` and `public/js/`: incumbent design tokens, translations, i18n, currency and cart behavior.
- `public/assets/images/`: logo and Zeyttun WebP library; `hero.webp` is 1600×900.
- `screenshots/`: before captures from the existing desktop and mobile layouts.
- `README.md`, `tests/worker.test.js`, `wrangler.jsonc`: confirmed dev, check and test commands.

## Product Principles

- Show the product and photography before chrome.
- Let typography carry the identity; keep interface marks quiet.
- Keep the demo status visible without undermining the craft.
- Respect language, currency, RTL and persisted cart behavior exactly.
- Change only the agreed first viewport in this step.

## Accessibility & Inclusion

- FR / EN / AR and RTL are required, not optional.
- Keyboard focus must remain visible; icon-only controls need accessible names; decorative SVGs must be hidden from assistive technology.
- Reduced-motion users must receive a static first viewport.
- Touch targets should remain at least 44 px.
