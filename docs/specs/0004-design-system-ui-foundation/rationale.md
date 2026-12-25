# Rationale: 0004 Design system and UI foundation

## Context

Every page feature still planned (homepage, categories, search, movie page, about, 404) needs the same visual language, and the scope marks this foundation as needing a decision before any of them can start. Two candidate sources of truth already exist and they disagree: `# V MOVIES.md` section 8 prescribes deep navy and black backgrounds, an electric blue accent, and white type, while the Stitch generated mockups and `v_movies_design_system.md` specify a complete "Editorial Cinema" system (charcoal `#121316`, champagne gold `#E5C483`, ivory `#F3EFE6`) with full tokens for color, type, spacing, radii, and motion. The scope row explicitly says the Stitch files should feed this decision, and the mockups are the more concrete artifact: they show actual screens, not just adjectives. The scaffold already has the CSS file layout (`style.css`, `components.css`, `movie.css`, `responsive.css`) and empty `assets/fonts/`, `assets/icons/`, `assets/images/` directories waiting for this work. The project constraints forbid frameworks, build steps, and external runtime dependencies, and the accessibility baseline is WCAG 2.2 AA.

## Options considered

### Option 1: Adopt the Stitch Editorial Cinema system as the single visual source

Port the Stitch tokens and component contracts into the project as CSS custom properties and plain CSS, self host the fonts, and record the contract in `design.md` inside `assets/stitch_v_movies_platform_mockups/` beside the source doc and mockups, so the living contract sits next to the artifacts it describes.

**Pros**:

- The system is already fully specified and matches the approved mockups, so zero design invention remains.
- One source of truth (`design.md` plus the tokens) keeps every later page consistent.
- Self hosting fits the no external dependency constraint.

**Cons**:

- Contradicts the product spec prose in `# V MOVIES.md` section 8, leaving a stale document to reconcile.
- Font binaries add repo weight a CDN would have hidden.

### Option 2: Build the product spec palette from scratch

Derive navy, electric blue, and white tokens directly from `# V MOVIES.md` section 8 and ignore the Stitch system.

**Pros**:

- Matches the written product spec literally.
- The blue accent reads more "streaming service" than the arthouse gold.

**Cons**:

- Throws away a complete, mockup validated token set and four approved screens; every visual decision would be re made by hand.
- The mockups would no longer match the built site, breaking the design to build handoff the scope relies on.

### Option 3: Hybrid palette

Keep the Stitch structure, type, and spacing but swap the gold accent for an electric blue.

**Pros**:

- Nods toward the product spec's accent while keeping the richer Stitch foundation.

**Cons**:

- Neither source is honored cleanly; contrast pairings (blue on charcoal, on blue labels) would need fresh verification.
- The mockups' gold accents would mismatch the built UI everywhere they appear.

## Rationale

The engineer chose the Stitch system, and the forces back it: the mockups are the artifact the scope says to feed from, they are internally consistent and complete, and adopting them removes the largest source of per page design drift. Option 2 discards approved visual work for a two line prose description, and Option 3 satisfies neither source while creating new contrast work. The real cost is a stale product spec section, which is cheaper to fix with a follow up edit than to let diverge silently. Self hosting the fonts was chosen over a CDN because the project forbids runtime dependencies and prizes a zero cost static deploy; woff2 subsets keep the added weight small. Plain CSS custom properties in the existing four files were chosen over adopting the vanilla-web skill's layered file layout because spec 0001 already recorded the file structure and the skill's conventions informed the markup and accessibility decisions without requiring a restructure.

## References

**Project sources** (verifiable, in this repo):

- `assets/stitch_v_movies_platform_mockups/v_movies_design_system.md`: the token values, type scale, spacing, radii, motion, voice rules, and component list this spec ports
- `assets/stitch_v_movies_platform_mockups/screens/`: the four approved screen mockups the system must reproduce
- `# V MOVIES.md` section 8: the superseded navy and blue direction, and sections 5 and 10 for card contents and performance constraints
- Spec 0001 (`docs/specs/0001-stack-and-architecture/`): the recorded stack, file layout, and no build constraint
- Spec 0003 (`docs/specs/0003-movie-catalogue-data-model/`): the `movies.json` field names the card contract depends on
- `.agents/skills/vanilla-web/`: markup and accessibility conventions for components that must work before JavaScript runs
- `.agents/skills/wcag-accessibility/`: WCAG 2.2 AA guidance behind the focus ring, contrast, and semantic markup requirements
- `AGENTS.md`: WCAG AA baseline, kebab case naming, purity and immutability rules, lint and format gates

**Practices & standards**:

- WCAG 2.2 AA: visible focus, keyboard reachable controls, sufficient contrast
- `prefers-reduced-motion`: user agent motion preference must gate nonessential animation
- Self hosted assets over CDN: removes third party requests, tracking surface, and single point of failure for a static site
- CSS custom properties as the single token source: one place to change a value, no preprocessor required
