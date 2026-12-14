# Zeyttun — Design System

Status: first viewport applied (announcement bar, header, navigation, selectors, cart icon, hero, service strip). The catalogue, all later sections, backend, business parameters and API routes stay untouched.

## Direction

Mediterranean Quiet Luxury × Organic Minimalism × Contemporary Moroccan Elegance.

The identity is built like a quiet editorial object: ivory paper, bordeaux type, olive notes, champagne hairlines, generous margins and one decisive photograph. It borrows the restraint of a gastronomic book, the clarity of a premium tool and the warmth of a Moroccan riad without copying any retailer's interface.

## Visual audit of the incumbent first viewport

- Announcement bar: solid bordeaux and tight tracked type read as utility chrome rather than a brand signature.
- Header: dense uppercase navigation, boxed native selects of unequal widths and a small basket glyph compete with the logo.
- Hero: a framed text panel on a flat beige field compressed the photography; the text arrow looked like a leftover character.
- Service strip: three generic icons, all-caps microcopy and heavy separators felt administrative.
- Mobile: selectors, cart and menu crowds the same row; the hero copy frame and stacked service rows felt rigid.
- Good foundations kept: original transparent logo, local fonts, real Zeyttun photography, high-contrast bordeaux, semantic skip link, aria labels, visible focus, reduced-motion hook and explicit image dimensions.

## Palette

### Core colors

| Role | Token | Hex | Use |
| --- | --- | --- | --- |
| Bordeaux profond | `--wine` | `#730D20` | Display type, primary CTA, brand emphasis |
| Bordeaux profond hover | `--wine-deep` | `#510917` | Press/hover state only |
| Ivoire naturel | `--ivory` | `#F9F5EC` | Page and header ground |
| Beige lin | `--linen` | `#EDE7DB` | Hero copy surface, quiet panels |
| Vert olive | `--olive` | `#414B32` | Secondary type, service icons, origin notes |
| Champagne | `--champagne` | `#C6A477` | Hairlines, decorative marks, chevrons at rest |
| Noir doux | `--ink` | `#211F1A` | Body copy, UI labels |
| Papier | `--paper` | `#FFFEF9` | Raised surfaces, drawer, fields |
| Muté | `--muted` | `#6B6358` | Secondary copy, indications |
| Trait | `--line` | `#E1D9CC` | Decorative separators |
| Trait fort | `--line-strong` | `#CBBFAE` | Input underlines, active separators |
| Blanc chaud | `--warm-white` | `#FFF9F1` | Text on bordeaux |

### Contrast rules

Measured WCAG ratios:

- `#730D20` on `#F9F5EC`: **10.68:1** — safe for display and body text.
- `#211F1A` on `#F9F5EC`: **15.13:1** — safe for body text.
- `#414B32` on `#F9F5EC`: **8.48:1** — safe for body text.
- `#6B6358` on `#F9F5EC`: **5.44:1** — safe for secondary text.
- `#FFF9F1` on `#730D20`: approximately **11.3:1** — safe for CTA text.
- `#C6A477` on `#F9F5EC`: **2.15:1** — decorative only; never carries text or state.

Rules:

- Body and microcopy stay at 4.5:1 or higher. Large display type stays at 3:1 or higher.
- Champagne is used only for hairlines, empty decorative marks and non-essential dividers.
- Focus rings use bordeaux, not champagne.
- Text on photography uses an ivory plate or an olive scrim measured for legibility; no text sits directly on a light bottle area.
- Colored surfaces tint secondary text from their own hue instead of using neutral grey.

## Typography

Local fonts only:

- Display: `Cormorant Garamond`, weight 500, line-height 0.94–1.02, tracking `-0.035em`, `text-wrap: balance`.
- Body / UI: `Manrope`, weight 400 for copy and 500–600 for controls, line-height 1.6–1.75.
- Arabic: `Noto Sans Arabic`, weight 500 for display and 400 for body, line-height 1.3, tracking `0`.

| Role | Desktop | Mobile |
| --- | --- | --- |
| Hero display | `clamp(3.2rem, 6.4vw, 6rem)` | `clamp(2.6rem, 11.5vw, 3.4rem)` |
| Section display | `clamp(2.4rem, 3.8vw, 4rem)` | `clamp(2rem, 8vw, 2.8rem)` |
| Lead | `1.05rem / 1.65` | `0.98rem / 1.6` |
| Body | `15px / 1.65` | `15px / 1.6` |
| UI label | `12–13px / 1.4` | `11–12px / 1.4` |
| Micro note | `11px / 1.5` | `10.5px / 1.5` |

Rules:

- Maximum 75 characters for body copy; hero subtitle maximum 48 characters per line.
- Sentence case for navigation, buttons and labels. No tracked all-caps treatment.
- No accenting a single word in a headline; the entire line remains one bordeaux voice.
- No decorative label above the hero heading. The existing Zeyttun/Morocco translation becomes a quiet origin note after the title.
- Currency figures use `font-variant-numeric: tabular-nums`.

## Spacing

4 px rhythm:

`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128`

- Announcement bar: 8–10 px vertical.
- Header: 84 px desktop, 72–76 px mobile.
- Hero copy inset: 64–96 px desktop, 24–28 px mobile.
- Space between display title and supporting copy: 24–32 px.
- Space between supporting copy and actions: 32 px.
- Service strip: 20–24 px vertical, 24 px horizontal on mobile.
- Section transitions: ivory or linen fields separated by hairlines, not shadows.

## Borders and surfaces

- Border radius: `0` for controls and panels; `2px` maximum for the cart count only.
- Hairlines: `1px solid var(--line)`; no double borders or decorative corner frames.
- Hero copy: linen ground with one champagne vertical rule and generous clear space. No inset frame.
- Header: solid ivory with a single bottom hairline; on scroll, a 1 px bordeaux-tinted line only.
- Cards and drawers retain their existing structure; this step does not redesign them.
- Shadows: none in the first viewport. If a future surface needs elevation, use `0 12px 32px rgba(33,31,26,.08)` with a real offset, never a colored halo.

## Buttons and links

Primary CTA:

- Bordeaux ground, warm white sentence-case label, 1 px bordeaux border.
- Minimum height 52 px; padding 15 px 28 px.
- Local SVG arrow, 18 px, stroke 1.5, `currentColor`.
- Hover: bordeaux-deep ground; arrow translates 4 px along the reading direction; 220 ms ease-out.
- Active: arrow returns to 2 px offset; no scale bounce.

Secondary CTA:

- Transparent ground, ink text, visible 1 px bottom rule.
- Same arrow treatment at 18 px.
- Hover: rule becomes bordeaux and arrow translates 4 px.

Icon buttons:

- Minimum 44 × 44 px hit area even when the drawn icon is 20–22 px.
- Outline bag with a soft 1.4 px stroke; count badge uses bordeaux and warm white.
- Hover lifts the icon 1 px; no background inversion in the calm header.

Focus:

- `outline: 2px solid var(--wine)`, `outline-offset: 3px`.
- Native selects keep their semantic role; focus is shown on the control itself.

## Icon system

- Style: premium outline, 1.4–1.5 px stroke, round caps and joins, 24 × 24 viewBox.
- Sizes: 18 px CTA arrow, 20 px controls, 22 px service icons, 24 px mobile menu.
- Color: `currentColor`; bordeaux for cart, olive for service, champagne only for non-essential marks.
- Decorative SVGs carry `aria-hidden="true"`; icon-only buttons keep translated `aria-label`.
- No emoji, icon fonts or CDN import. Local SVG files live in `public/assets/icons/`; CTA and control SVGs are inlined so they inherit `currentColor`.
- Hover motion is limited to a 1–4 px translate; no glow, fill flash or rotation burst.

## Motion

One orchestrated first-viewport entrance, under 1 second:

- Hero copy elements fade in and rise 10 px with 70 ms stagger from a visible default.
- Hero photograph settles from `scale(1.03)` to `scale(1)` over 900 ms.
- Header controls do not animate on load.
- Easing: `cubic-bezier(.22,.72,.24,1)`.
- Hover transitions: 180–260 ms, properties listed explicitly (`transform`, `opacity`, `background-color`, `border-color`).
- `prefers-reduced-motion: reduce` removes the entrance, hover translations and smooth scrolling. Content remains fully visible.

## Interactive components

- Announcement bar: single centered sentence with a small champagne diamond mark; no marquee or animation.
- Navigation: sentence-case links, hairline indicator that grows from the inline start, bordeaux active state via `aria-current`.
- Selectors: native `<select>` elements with hidden labels, `appearance: none`, local chevron SVG, compact widths and logical padding. FR / EN / AR and MAD / EUR / USD remain the only values.
- Cart: outline shopping bag, live count badge, translated accessible name, opens the existing drawer unchanged.
- Mobile menu: two-line outline icon morphs to a close mark, `aria-expanded` stays synchronized, links close the menu.
- Service strip: olive outline icons, concise sentence-case copy, hairline dividers, bordeaux-free calm ground.

## Responsive rules

- **320 px:** no horizontal overflow; logo, selectors, cart and menu fit one row; hero title wraps naturally; service items stack with clear left alignment.
- **390 px:** same header rhythm with slightly wider gutters; hero photograph keeps a 1.35 aspect ratio; actions stack only if needed.
- **768 px:** navigation collapses into the menu; hero becomes a single column with photograph below the copy; service strip remains three rows.
- **1440 px:** hero split approximately 44 / 56; copy inset 80–96 px; display type reaches 90–96 px.
- **1920 px:** maximal type stays at 96 px; gutters grow to 6–7 vw so the composition does not stretch thin.
- Images keep explicit `width` and `height`; the above-fold hero keeps `fetchpriority="high"`.

## Arabic RTL

- `dir="rtl"` and `lang="ar"` are set by the existing i18n code.
- Grid tracks, padding, borders and `inset-inline-*` values mirror automatically through logical properties.
- Navigation and hero copy read right to left; the portrait/origin mark moves to the inline start.
- CTA arrows and selector chevrons mirror with a `scaleX(-1)` transform driven by a `--arrow-dir` custom property.
- Noto Sans Arabic replaces display tracking with `0` and a 1.25–1.3 line-height.
- Currency/quantity numbers remain tabular; MAD, EUR and USD labels are unchanged.

## Photography

- The original transparent Zeyttun logo and all source photographs stay byte-for-byte unchanged.
- `hero.webp` (1600 × 900) remains the single above-fold photograph; no repetition or new stock imagery is introduced.
- Desktop crop favors 52% horizontal / 48% vertical so the bottle and architectural field stay balanced.
- Mobile crop uses a 1.35 aspect ratio and `object-position: 50% 42%` to protect the bottle label.
- Later sections should alternate product minimalism, Mediterranean nature, Moroccan gastronomy, harvest craft, botanical detail, luxury packaging and editorial compositions, but that selection is outside this step.

## Boundaries

Do not change in this step: catalogue, prices, product cards, journal, FAQ, footer, cart drawer contents, order form, Google Apps Script, Google Sheets, Workers, API routes, SEO metadata, deployment configuration or framework choice. No search icon and no account icon are introduced.
