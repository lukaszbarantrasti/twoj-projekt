# Trasti — Design System

A working design system for **Trasti**, a Polish direct-to-consumer **car-insurance**
brand whose promise is **"Simply Fair."** This folder turns the Trasti *Brand Book*
Figma into reusable foundations, components and assets so any designer or agent can
produce on-brand interfaces, decks and marketing artefacts.

> **Brand in one line:** navy + white as the calm base, a single confident **red**
> accent, a partner-like voice that talks to you like an equal, and a hand-drawn
> red/black line-illustration style. The product persona is **Bianka**, Trasti's
> virtual assistant.

---

## What Trasti is

- **Sector:** motor insurance sold directly online (OC, AC, NNW, Assistance,
  Holowanie/towing, Opony/tyres, Szyby/glass, OC + Zielona Karta / Green Card).
- **Products represented in the source file:**
  - **Website** — marketing pages, **Blog**, error pages.
  - **Bianka** — the digital assistant, shipped as **Bianka Mobile** and **Bianka Desktop**.
  - **Sales paths** — *Direct* and *Portal*.
  - **FNOL** (First Notice Of Loss) — the claims-reporting flow.
  - **Emails & socials**, print materials (calendar, cards), QR cards.
- **Language:** product copy is **Polish**. Keep that in mind when writing sample UI.

## Sources

Everything here was reconstructed from one attached Figma file:

- **Figma:** *Brand Book.fig* (mounted read-only). Key pages used:
  - `styleguide` — the real design system: **colors, typography, buttons, inputs,
    elevations, icons, date-picker, grid**.
  - `Brand-Book` — logo lockups, colour rules, tone of voice, examples.
  - `Ilustracje` — the custom illustration & icon library (Bianka, coverage icons,
    spot illustrations, blog imagery).
  - `Project-Overview-Links` — links to the live design files for each surface
    (Website, Bianka, FNOL, Blog, print, etc.). *Those external files were referenced
    but not embedded, so product screens here are component-accurate reconstructions,
    not 1:1 copies of live screens.*

If you have access to the originals, prefer them for pixel-truth on full product flows.

---

## CONTENT FUNDAMENTALS

**Voice:** *Swobodny* (relaxed), *Bezpośredni* (direct), *Przyjazny* (friendly).

**Characteristic traits (from the brand book):**
- **Partnerski / Partner-like** — "the brand speaks to the customer as an equal."
- **Bliski / Close** — builds a one-to-one feeling.
- **Prosty / Simple** — *bez nadęcia, bez korporacyjnych zwrotów* — no pomposity, no
  corporate jargon.

**How copy is written**
- **Address the reader informally** — Polish *Ty/Twój* ("you/your"), never the stiff
  formal register. English equivalent: warm, second-person "you."
- **Short, plain sentences.** Lead with the benefit, drop the legalese.
- **Sentence case** for headlines and UI. **UPPERCASE only** for tiny eyebrow/caption
  labels (with wide letter-spacing).
- **No emoji** in product or brand communication.
- **Reassuring, low-stress framing** — insurance is stressful; the copy removes friction.

**Real examples from the file**
- *"Zgłaszaj szkody bez papierowych oświadczeń, bez stresu."*
  (Report claims with no paper statements, no stress.)
- *"W Trasti dopasujemy ubezpieczenie do Twoich potrzeb."*
  (At Trasti we'll tailor insurance to your needs.)
- *"Poznaj swoją wirtualną asystentkę, Biankę."* (Meet your virtual assistant, Bianka.)
- Tagline / signature: **"Simply Fair."**

---

## VISUAL FOUNDATIONS

**Colour**
- **Navy `#03173B` + White are the base** of all communication — used for backgrounds
  and typography. **Red `#F20316` is the single accent**, reserved for CTAs and for
  *underlining / highlighting the key words.* Use red sparingly; it loses power if
  everywhere.
- Supporting blue `#3A81FC` and green `#0EAA76` exist for data/states but stay quiet.
- Full scales + semantic ramps live in `colors_and_type.css`.

**Signature move — the red underline.** The most recognisable Trasti device is a
**red underline (or highlight bar) under the key word in a headline.** Implemented as
`.key` in the CSS. Use it on one or two words, never the whole line.

**Typography**
- **Inter** — the single brand/UI font. The Figma styleguide `typography` variables use
  **Inter for every text style**: headings are **Inter SemiBold (600)**, body is Inter
  Medium (500). (An earlier reconstruction guessed *Figtree* for display — corrected
  against the live Figma file.)
- **Playfair Display** (optional) — the brand book permits an elegant serif for
  special editorial pieces only.
- Headings run tight (line-height ≈ font-size) with slightly negative tracking;
  eyebrow/caption labels are UPPERCASE with +0.10–0.15em tracking.

**Shape & elevation**
- **Corner radius:** `8px` is the workhorse (buttons, inputs, cards); `4px` for chips
  and swatches; pill/`999px` for tags and the circular logo discs.
- **Cards:** white surface, `8px` radius, a hairline border `#E4E7ED`, and a *very*
  soft shadow. Two documented elevations:
  - **Elevation 1:** `0 1px 5px rgba(97,88,88,.05)` + 1px border.
  - **Elevation 2:** `0 1px 5px`, `0 8px 16px` (both `rgba(88,89,97,.05)`) + 1px border.
  Shadows are whisper-light — depth comes from borders and the soft `#F7F9FB` surface,
  not heavy drop shadows.
- **Focus rings** are a solid 4px spread, not a glow: primary `#ECF0FF`, gray
  `#EFF0F5`, dark `#4D4C5B`.

**Backgrounds & texture**
- Mostly flat **white** or the subtle **`#F7F9FB`** panel tone.
- Brand/hero moments use a **deep navy field** with a soft off-screen radial glow and a
  faint **grain overlay** (`assets/grain-texture.png`, `mix-blend-mode: overlay`) plus
  organic blob shapes. Gradients are subtle and tonal — never rainbow or purple.
- Big circular "disc" shapes (logo on a coloured circle) are a recurring motif.

**Imagery vibe**
- Custom **line illustrations**: thin black/navy strokes with **red fills as the
  accent**, on transparent or pale-grey rounded backplates. Warm, friendly, a little
  hand-drawn — never stock photography or 3D.
- Photography, when used, is bright and human.

**Motion & states**
- **Hover:** primary buttons darken one step (`#F20316 → #E00012`); ghost/secondary
  fill with a light `#F2F4F7` wash. Links/icons darken rather than fade.
- **Press/active:** darken a further step (`→ #C2000F`); no aggressive scale.
- **Transitions:** quick, calm fades/eases (~120–200ms). No bounces, no infinite
  decorative loops.
- **Disabled:** reduced opacity / muted neutral fill.

**Layout**
- 4-pt spacing base (see `--space-*`). Generous 64px section padding on marketing
  surfaces. Content is left-aligned and airy; one idea per block.

---

## ICONOGRAPHY

Trasti uses **two distinct icon registers**:

1. **UI icons — Feather Icons.** The styleguide's icon set is literally Feather (every
   component is prefixed `Fi…`: `FiCheck`, `FiArrowRight`, `FiShield`, `FiUser`,
   `FiMail`, etc.) — thin 1.5–2px rounded strokes, 24px grid. We load Feather from CDN
   (`feathericons`/`lucide`) rather than re-drawing. Brand/social glyphs (Facebook,
   Instagram, LinkedIn, TikTok, YouTube, Behance, Dribbble, Discord, Telegram, Google,
   Twitter) are also present.
2. **Spot illustrations — custom Trasti line-art.** A large bespoke library of
   red/black line illustrations for insurance scenarios (car, shield-car, towing truck,
   ambulance, storm, warning triangle, tyre, windshield/door, phone-claim, piggy bank,
   handshake, house, calendar/clock, customer-service rep) plus flat red-tinted people
   illustrations, the **Bianka** assistant, and the **coverage icons** (AC, NNW,
   Assistance, Holowanie, Opony, Szyby, OC/Zielona Karta).

- **Emoji:** not used. **Unicode glyphs as icons:** not used — icons are always SVG.

> ℹ️ **Custom illustrations — located & documented.** The bespoke red/black line-art
> (claims / damage-type icons, FNOL) lives at Figma node `5347:3834` and is catalogued in
> `assets/illustrations/README.md` with a rendered reference (`claims-damage-icons.png`)
> and all ~22 damage-type labels. They're built from many clipped sub-vectors, so bulk
> clean export is unreliable — ask for a specific icon by name to pull it individually.
> The CDN **Feather/Lucide** set still covers all generic UI iconography.

---

## Substitutions & flags

- **Fonts:** Inter and Playfair Display are loaded from **Google Fonts**. The live Figma
  `typography` variables use **Inter** for every text style, so the earlier *Figtree*
  display font was a wrong guess and has been removed. If Trasti ships licensed webfont
  files, drop them into `fonts/` and update the `@import` / `@font-face`.
- **Token values reconciled with Figma (2026-06-03):** colours (green ramp, neutrals,
  `red-200`, `success`/`error`), the heading scale, and heading/button weights were
  corrected to the live Figma Brand-Book variables. `warning/*` and the `red-100` tint
  are not present as Figma variables — treat them as unverified extras.
- **Logo:** the **official 2020 vector pack** (`gfx_pack/Logo + tagline`) is now the source of
  truth. The full lockup ("Trasti" + red sygnet + *Simply Fair* tagline) lives in `assets/` in four
  colour variants — `trasti-logo-lockup.svg` (default red+black), `-white.svg` (on dark),
  `-red.svg`, `-black.svg` — plus the square **sygnet** `assets/logo-mark.png`. The earlier
  hand-built `logo-mark*.svg` reconstructions were removed. Use the white lockup on dark surfaces.
- **Bianka:** the virtual-assistant persona is represented in Figma by **stock photography**
  (node `4325:16164`), not vector art — so there's no clean mascot asset to export. Treat
  those images as licensed stock.
- **Product screens:** the live Website/Bianka/FNOL files were linked, not embedded, so
  the UI kit reconstructs Trasti's *components* and assembles plausible screens; it is
  not a pixel copy of shipping product.

---

## Index — what's in this folder

| Path | What it is |
|------|------------|
| `README.md` | This file — context, voice, visual + icon guidelines. |
| `CLAUDE.md` | Rules for Claude Code when building Trasti UI. |
| `colors_and_type.css` | All design tokens: colour scales, semantic roles, type scale, radii, spacing, elevations. **Import this in everything.** |
| `assets/` | Official logo lockups (`trasti-logo-lockup{,-white,-red,-black}.svg`), sygnet (`logo-mark.png`) + `grain-texture.png`. |
| `assets/sales-flow/` | Assets pulled from the "Ścieżka sprzedaży" Figma file — makiety graphics, success illustration, flow icons. |
| `assets/illustrations/` | Custom claims/damage line-icons — reference image + catalogue of all damage types. |
| `preview/` | Small HTML cards that populate the **Design System** tab (colours, type, buttons, inputs, elevations, logo, voice). |
| `ui_kits/web/` | Trasti web/product UI kit — JSX components + an interactive `index.html`. |
| `slides/` | Brand-book-style 16:9 slide templates (title, section, content, quote). |
| `components/INVENTORY.md` | Figma component list + node IDs — for pulling a specific component's spec via the Figma MCP. |
| `_figma_refs/` | Reference screenshots of the Figma styleguide boards. |

**Quick start:** `@import 'colors_and_type.css';` then build with the `--*` tokens.
Use red only as an accent, lean on navy + white, keep the voice warm and plain, and
reach for the red underline on your key word.
