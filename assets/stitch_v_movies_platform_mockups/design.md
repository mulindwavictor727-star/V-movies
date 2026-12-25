# V MOVIES design system: Editorial Cinema

The visual contract for the whole site. Token values live in `css/style.css`
as custom properties on `:root`; component styles live in `css/components.css`;
responsive rules live in `css/responsive.css`. This file is the source of truth
for direction and markup; the CSS files are the source of truth for values.

Source material: `v_movies_design_system.md` and the screen mockups in
`screens/` in this folder. Dark theme only.

## Character

Nocturnal, minimalist, editorial. A deep charcoal canvas lets film artwork
breathe; warm ivory type reads effortlessly; restrained champagne gold marks
only primary actions and active states. Whitespace, 1px hairline dividers, and
typographic hierarchy carry the design. No heavy shadows, no glassmorphism, no
pure black.

## Voice rules

- Title Case for movie titles and section headings.
- ALL CAPS for primary CTA buttons (WATCH NOW) and the `V MOVIES` wordmark.
- Sentence case for synopses and body copy.
- Metadata is concise dot separated: `Sci-Fi · 2024 · English`.
- Never include sign in, sign up, user accounts, avatars, or admin controls.

## Color tokens

All colors are CSS custom properties `--color-*` on `:root` in
`css/style.css`. Never hardcode a hex value in a component.

| Token                               | Value     | Use                                                                                 |
| ----------------------------------- | --------- | ----------------------------------------------------------------------------------- |
| `--color-primary`                   | `#E5C483` | Accent: primary buttons, active nav underline, active chips, focus ring, wordmark V |
| `--color-on-primary`                | `#2B1E00` | Text on primary                                                                     |
| `--color-primary-container`         | `#C8A96A` | Hover state for primary buttons                                                     |
| `--color-on-primary-container`      | `#1F1500` | Text on primary container                                                           |
| `--color-secondary`                 | `#D6C4A5` | Secondary accent                                                                    |
| `--color-on-secondary`              | `#2B2210` | Text on secondary                                                                   |
| `--color-secondary-container`       | `#3A3122` | Secondary button container                                                          |
| `--color-on-secondary-container`    | `#EDE1D0` | Text on secondary container                                                         |
| `--color-background`                | `#121316` | Page canvas                                                                         |
| `--color-on-background`             | `#F3EFE6` | Primary text on background                                                          |
| `--color-surface`                   | `#121316` | Header and footer surface                                                           |
| `--color-surface-container-lowest`  | `#0D0E11` | Deepest tier, hero/player frames                                                    |
| `--color-surface-container-low`     | `#1B1B1F` | Cards, search field, poster fallback tile                                           |
| `--color-surface-container`         | `#1F1F23` | Active/hover surface tier                                                           |
| `--color-surface-container-high`    | `#292A2D` | Hover surface tier                                                                  |
| `--color-surface-container-highest` | `#343538` | Highest surface tier                                                                |
| `--color-on-surface`                | `#F3EFE6` | Primary text                                                                        |
| `--color-on-surface-variant`        | `#C7C0B2` | Metadata, muted text, placeholders                                                  |
| `--color-outline`                   | `#8C8375` | Strong borders, hover borders                                                       |
| `--color-outline-variant`           | `#35322C` | Hairline dividers and default borders                                               |
| `--color-error`                     | `#FFB4AB` | Error text and borders                                                              |
| `--color-on-error`                  | `#690005` | Text on error fills                                                                 |
| `--color-scrim`                     | `#000000` | Media overlay gradients                                                             |

Contrast rules: every text and background pair meets WCAG 2.2 AA. Gold
`--color-primary` is for accents, borders, large or bold elements; never small
body text on light surfaces.

## Typography

Three families, self hosted woff2 in `assets/fonts/`, declared with
`font-display: swap` in `css/style.css`.

| Family           | Role                                       | Weights loaded |
| ---------------- | ------------------------------------------ | -------------- |
| Playfair Display | Display serif: wordmark, headlines, titles | 500, 600       |
| Raleway          | Body sans: copy, nav, chips, metadata      | 400, 500, 600  |
| Spline Sans Mono | Mono: timecodes, technical specs           | 400            |

CSS family tokens: `--font-display`, `--font-body`, `--font-mono`.

### Type scale

Apply with the `.type-*` utility classes in `css/style.css`. Base values are
the mobile sizes; at the 768px breakpoint the three stepped styles grow to
their desktop sizes (defined in `css/responsive.css`).

| Class               | Mobile                  | Desktop (≥768px) | Family / weight      |
| ------------------- | ----------------------- | ---------------- | -------------------- |
| `.type-display-lg`  | 32/38, -0.25px          | 48/54, -0.5px    | Playfair 600         |
| `.type-headline-lg` | 24/30                   | 32/38, -0.25px   | Playfair 600         |
| `.type-headline-md` | 20/26                   | 24/30            | Playfair 500         |
| `.type-title-lg`    | 20/26                   | 20/26            | Playfair 500         |
| `.type-title-md`    | 16/22, 0.1px            | 16/22            | Raleway 600          |
| `.type-body-lg`     | 16/24, 0.15px           | same             | Raleway 400          |
| `.type-body-md`     | 14/21, 0.15px           | same             | Raleway 400          |
| `.type-body-sm`     | 13/18, 0.2px            | same             | Raleway 400          |
| `.type-label-lg`    | 13/18, 0.8px, uppercase | same             | Raleway 600          |
| `.type-label-md`    | 12/16, 0.6px, uppercase | same             | Raleway 600          |
| `.type-label-sm`    | 12/14, 0.5px, uppercase | same             | Raleway 500          |
| `.type-mono-sm`     | 12/16, 0.4px            | same             | Spline Sans Mono 400 |

Label classes already apply `text-transform: uppercase`; do not add
`text-transform` in markup or component CSS.

## Spacing, radius, motion

Spacing tokens on a 4px/8px base: `--space-xs` 4px, `--space-sm` 8px,
`--space-md` 16px, `--space-lg` 24px, `--space-xl` 32px, `--space-section`
48px, `--space-page` 24px.

Radius tokens: `--radius-sm` 4px, `--radius-default` 6px, `--radius-md` 8px,
`--radius-lg` 12px, `--radius-xl` 16px, `--radius-full` 9999px.

Motion tokens: `--duration-state` 150ms with `--ease-standard` (ease out) for
color and opacity state changes; `--duration-media` 250ms with `--ease-media`
(cubic bezier 0.2, 0, 0, 1) for poster scale on hover. Nothing loops or pulses.
All motion is disabled under `prefers-reduced-motion: reduce`.

## Breakpoints and layout

Mobile first `min-width` breakpoints defined as tokens in `css/style.css`:
`--bp-sm` 480px, `--bp-md` 768px, `--bp-lg` 1024px. Content container is
centered at `max-width: var(--container-max)` (1280px) with page padding
`--space-page` on mobile growing to `--space-xl` at 768px.

Card grids: 2 columns below 768px, 3 columns at 768px, 4 columns at 1024px,
5 columns at 1280px. Section rhythm uses `--space-section` vertical padding
and `1px` `--color-outline-variant` hairline dividers.

## Component contract

Class names are kebab case. Components are semantic HTML plus CSS and must
stay styled and usable with JavaScript disabled. Every interactive element
shows a visible `:focus-visible` ring: 2px `--color-primary` outline with 2px
offset. States: `default`, `hover`, `active`, `focus-visible`, `disabled`
where applicable. `aria-current="page"` marks the active nav link.

### Skip link

First focusable element inside `<body>`, before the header.

```html
<a class="skip-link" href="#main-content">Skip to main content</a>
```

Visually hidden until `:focus-visible`; each page's `<main>` carries
`id="main-content"`.

### Site navigation

`<header>` wrapping `<nav aria-label="Primary">`. Wordmark left, links right.
Default links: Home (`index.html`), Search (`search.html`), Genres
(`categories.html`), About (`about.html`). Set `aria-current="page"` and
`.site-nav__link--active` on the current page's link in static markup.

```html
<header class="site-header">
  <nav class="site-nav" aria-label="Primary">
    <a class="site-nav__wordmark type-headline-md" href="index.html"
      ><span>V</span> MOVIES</a
    >
    <ul class="site-nav__list">
      <li>
        <a
          class="site-nav__link site-nav__link--active type-label-md"
          href="index.html"
          aria-current="page"
          >Home</a
        >
      </li>
      <li>
        <a class="site-nav__link type-label-md" href="search.html">Search</a>
      </li>
      <li>
        <a class="site-nav__link type-label-md" href="categories.html"
          >Genres</a
        >
      </li>
      <li>
        <a class="site-nav__link type-label-md" href="about.html">About</a>
      </li>
    </ul>
  </nav>
</header>
```

The wordmark uses `.type-headline-md` with the leading `V` in
`--color-primary`; nav links use `.type-label-md`.

### Buttons

`<a>` or `<button>` with `.btn` plus one variant: `.btn--primary` (gold pill,
`--color-on-primary` label, ALL CAPS via `.type-label-lg`), `.btn--secondary`
(`--color-secondary-container` background, `.type-label-lg`), `.btn--ghost`
(transparent, `--color-outline` border, primary background on hover). Primary
hover shifts to `--color-primary-container`; disabled uses muted surface
colors and the `disabled` attribute on `<button>`.

```html
<a class="btn btn--primary type-label-lg" href="movie.html?slug=example"
  >Watch Now</a
>
<button class="btn btn--secondary type-label-lg" type="button">
  More Details
</button>
<button class="btn btn--ghost type-label-lg" type="button">Share</button>
```

### Chips

`<a>` or `<button>` with `.chip`; `.chip--active` for the selected state.
Pill radius, `.type-label-md`. Default: `--color-surface-container-low`
background, `--color-outline-variant` border, `--color-on-surface-variant`
text; hover shifts border to `--color-outline` and text to `--color-on-surface`.
Active (or `aria-pressed="true"`): `--color-primary` background,
`--color-on-primary` text, `--color-primary` border.

```html
<div class="chip-group" role="group" aria-label="Filter by genre">
  <button
    class="chip chip--active type-label-md"
    type="button"
    aria-pressed="true"
  >
    All Genres
  </button>
  <button class="chip type-label-md" type="button" aria-pressed="false">
    Drama
  </button>
</div>
```

### Search field

`<form class="search-field" action="search.html" method="get">` containing a
labelled `<input type="search">` and an optional submit `.search-field__button`.
Works without JavaScript. Inline SVG icon (24x24 viewBox, stroke width 2,
`aria-hidden="true"`), never an icon font or emoji.

```html
<form class="search-field" action="search.html" method="get" role="search">
  <label class="search-field__label type-label-md" for="site-search"
    >Search V MOVIES</label
  >
  <div class="search-field__control">
    <svg
      class="search-field__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
    <input
      class="search-field__input type-body-lg"
      id="site-search"
      name="q"
      type="search"
      placeholder="Search films, genres, or languages..."
    />
    <button
      class="search-field__button btn btn--primary type-label-lg"
      type="submit"
    >
      Search
    </button>
  </div>
</form>
```

### Footer

`<footer class="site-footer">` with the wordmark and the tagline
"One for all of us." separated by a top hairline.

```html
<footer class="site-footer">
  <div class="site-footer__inner">
    <span class="site-footer__wordmark type-title-lg"
      ><span>V</span> MOVIES</span
    >
    <p class="site-footer__tagline type-body-sm">One for all of us.</p>
  </div>
</footer>
```

### Movie card

An `<a class="movie-card" href="movie.html?slug=...">` wrapping the poster
frame and text. The poster frame is a 2:3 box: `.movie-card__poster-fallback`
(title tile on `--color-surface-container-low`, `.type-body-md` in
`--color-on-surface-variant`, centered, 24px padding, 6px radius) sits at
z-index 0 under `.movie-card__poster-img` at z-index 1. The img's `onerror`
adds `.movie-card__poster-img--hidden`, revealing the tile; without
JavaScript the `alt` text still renders. Title uses `.type-title-md` and turns
`--color-primary` on hover; meta uses `.type-body-sm` in
`--color-on-surface-variant` with the dot separated format. Poster hover
scales the image to 1.02 over `--duration-media`.

```html
<a class="movie-card" href="movie.html?slug=example">
  <span class="movie-card__poster">
    <span class="movie-card__poster-fallback type-body-md">Example Title</span>
    <img
      class="movie-card__poster-img"
      src="assets/images/posters/example.jpg"
      alt="Example Title poster"
      width="300"
      height="450"
      loading="lazy"
      onerror="this.classList.add('movie-card__poster-img--hidden')"
    />
  </span>
  <span class="movie-card__body">
    <span class="movie-card__title type-title-md">Example Title</span>
    <span class="movie-card__meta type-body-sm">Drama · 2024 · English</span>
  </span>
</a>
```

When the poster URL is empty or the file is missing, set the img `src` to the
empty string or omit it and rely on the fallback tile alone; the tile text is
the movie title (first letter only if the title is somehow absent).

## Component inventory shipped by spec 0004

Skip link, site navigation, buttons (primary, secondary, ghost), chips,
search field, footer, movie card with poster fallback. Page level sections
(hero, rows, grids) are composed by later features using these primitives.
