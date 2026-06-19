# Trasti Design System — rules for Claude Code

When building **any** UI, deck, email or marketing artefact for Trasti, follow this system.
Read `README.md` for full brand context (voice, visuals, iconography). This file is the short version.

## Single source of tokens
- **`colors_and_type.css`** holds every token (colours, semantic roles, typography, radii,
  spacing, elevations) as CSS custom properties. **Import it and build with `var(--*)`** —
  never hardcode a hex or px that duplicates a token.
  Values are reconciled against the live Figma Brand-Book (file `VbeiNG4vpWcih7CNhmJb11`).

## Brand essentials
- **Base = navy + white.** Navy `--neutral-900` (`#03173B`) for text/dark surfaces, white for bg.
- **Red is the only accent** — `--primary` (`#F20316`). Hover `--red-600`, active `--red-700`.
  Use it sparingly: CTAs and the signature **red underline** (`.key`) on one or two key words.
- **Font = Inter** for everything. Headings = Inter **SemiBold 600** (`--h1`…`--h7`), body =
  Inter Medium 500 (`--body-1`…`--body-6`). Do not introduce Figtree or any other family.
  `--font-editorial` (Playfair Display) is allowed *only* for special editorial pieces.
- **Voice:** Polish, informal *Ty/Twój*, warm, plain, no jargon, **no emoji**. Tagline: *"Simply Fair."*
- **Shape:** radius `8px` default (`--radius`), `4px` chips, `999px` pills. Elevations are
  whisper-light (`--elevation-1/2`); depth comes from borders + the `--surface` tone. Always
  render a visible focus ring (`--focus-primary/-gray/-dark`) on interactive elements.

## Icons & illustration
- **UI icons:** Feather / Lucide (thin 1.5–2px strokes, 24px grid). Always SVG, never emoji.
- **Spot illustrations:** custom Trasti red/black line-art (Bianka, coverage icons). Not exported
  as clean files yet — pull from Figma when needed (see `components/INVENTORY.md`).

## Pulling more from Figma
For a component that exists in Figma, look up its node ID in `components/INVENTORY.md` and pull
its spec with the Figma MCP `get_design_context` before reimplementing from scratch.

## Source of truth & don'ts
- Figma Brand-Book `VbeiNG4vpWcih7CNhmJb11` wins on any conflict — re-extract and update
  `colors_and_type.css` if it drifts.
- ❌ No off-palette colours, no non-Inter fonts, no font sizes outside the scale, no heavy shadows,
  no emoji, no focus-less interactive elements.
- ⚠️ `warning/*` colours and the `--red-100` tint are not Figma variables — verify before relying on them.
