# Rationale: 0006 Homepage

## Context

Spec 0005 proved the walking skeleton: `index.html` loads `data/movies.json` and renders every entry as a movie card in one grid. That proves the pipe works but it is not yet a homepage. A visitor landing on the site today sees a wall of cards with no guidance about what to watch first, which is the opposite of what a movie discovery site should do.

The product spec and the scope row for this feature describe a discovery page: a featured hero with Watch and More Details actions, genre shortcuts, a Trending Now row, and a Recently Added row sorted by date. The scope flags one open decision: how featured and trending selections are determined from the catalogue. The schema from spec 0003 already carries `featured`, `trending`, and `dateAdded` fields, so the question is which rule reads them, not whether new fields are needed.

Two neighbouring features bound this design. The categories page (Slice 3) does not exist yet; `categories.html` is a stub with hardcoded chips, so genre links must target a URL contract (`categories.html?genre=X`) that Slice 3 will honour. The design system from spec 0004 already fixed the visual language and shared components, so this spec adds page composition, not a new look.

## Options considered

### Option 1: Flag driven editorial selection

Featured and trending are explicit booleans in `movies.json`, curated by hand when a movie is added. Recently Added is purely derived from `dateAdded`. This is what the schema was designed for in spec 0003.

**Pros**:

- Curation is a data edit, matching how a small editorial catalogue actually works.
- Deterministic and trivial to verify: the rule is "read the flag".
- No new fields, no new concepts for the content workflow.

**Cons**:

- Someone must remember to flip flags when adding movies; forgetting means stale picks.
- `trending` is a manual label, not real trending data (accepted: sophistication is deferred in scope).

### Option 2: Fully derived selection

No flags are read at all: hero is the newest movie by `dateAdded`, Trending Now is the newest N, Recently Added is also newest N. Everything is computed from one field.

**Pros**:

- Zero curation effort; the homepage can never show a stale pick.
- Simplest possible rule set.

**Cons**:

- Trending Now becomes a duplicate of Recently Added, defeating the section's purpose.
- No editorial control: a poorly received new upload would headline the site automatically.
- Wastes the `featured` and `trending` fields the schema already defines.

### Option 3: Flags with automatic fallbacks everywhere

Both hero and trending read their flags, but each falls back to a derived pick (newest by `dateAdded`) when nothing is flagged, so no section ever hides for lack of flags.

**Pros**:

- Sections stay populated even when nobody curates.
- Still honours editorial picks when they exist.

**Cons**:

- Trending Now silently becomes Recently Added when unflagged, which is misleading rather than helpful.
- Hiding empty sections was chosen instead for trending, keeping each row meaningful.

## Rationale

The catalogue is small and hand curated, so editorial flags are the honest model: a human decides what is featured and trending, and the flags make that decision visible in the data where the content workflow already operates. Deriving trending from `dateAdded` would collapse Trending Now and Recently Added into the same list, and auto featuring the newest movie removes the one lever a curator has over the first thing a visitor sees.

The engineer chose a middle path on the edges: the hero falls back to the newest movie by `dateAdded` when nothing is flagged (the top of the page should never be bare), while Trending Now hides entirely when nothing is flagged (an unflagged trending row would just lie). Multiple `featured: true` entries resolve to first in file order, which is deterministic and good enough until the validator grows a warning for it.
