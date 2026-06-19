# Trasti Brand Guidelines — Skrót dla agentów

> Źródło prawdy: `C:\Users\ŁukaszBaran\OneDrive - HPI GMA S.A\Dokumenty\Projekty\brand\brand\design-system\`
> Ten plik to szybka referencja — zawsze sprawdzaj oryginał przy wątpliwościach.

---

## Kolory

### Paleta podstawowa

| Nazwa | Token CSS | Hex | Użycie |
|-------|-----------|-----|--------|
| Trasti Red | `--t-red` | `#F20316` | Akcent: CTA, `.key` underline — TYLKO 10% powierzchni |
| Red Dark | `--t-red-dark` | `#C2000F` | Red hover/pressed |
| Navy | `--t-ink` | `#03173B` | Główny tekst, tło navy |
| Navy 2 | `--t-ink2` | `#0A2150` | Drugorzędne tło navy |
| White | `--t-white` | `#FFFFFF` | Tło kart, stron |
| Red Soft | `--t-red-soft` | `#FFF1F2` | Delikatne tło accent |
| Red Border | `--t-red-bd` | `#FAD2D5` | Obramowanie accent |

### Proporcje kolorów
- 60% neutralne (white, slate)
- 30% navy (ink, ink2)
- 10% red (wyłącznie akcent)

### Semantic (z `colors_and_type.css`)
- `--error` / `--error-bg` — czerwony (błędy)
- `--warning` / `--warning-bg` — żółty
- `--success` / `--success-bg` — zielony
- `--info` / `--info-bg` — niebieski

---

## Typografia

### Font
**Inter** (Google Fonts) — jedyny font dla UI.
Wyjątek: Playfair Display tylko dla materiałów editorial/PR.

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap" rel="stylesheet">
```

### Skala

| Poziom | Rozmiar | Waga | Token |
|--------|---------|------|-------|
| Display | 44px | 900 | `--display` |
| H1 | 27px | 600 | `--h1` |
| H2 | 25px | 600 | `--h2` |
| H3 | 23px | 600 | `--h3` |
| Body | 15px | 500 | `--body-1` |
| Small | 13.5px | 500 | `--body-3` |
| Caption | 11px | 500 | `--caption-1` |

---

## Kształty i spacing

### Radius
| Nazwa | Wartość | Token |
|-------|---------|-------|
| XS | 4px | `--radius-xs` |
| Default | 8px | `--radius` |
| LG | 16px | `--radius-lg` |
| Pill | 20px / 999px | `--radius-pill` |

### Cienie
| Poziom | Wartość |
|--------|---------|
| SM | `0 2px 4px rgba(3,23,59,0.10)` |
| MD | `0 6px 14px rgba(3,23,59,0.18)` |
| LG | `0 16px 32px rgba(3,23,59,0.25)` |

### Spacing (base 4px)
`--space-1` = 4px, `--space-2` = 8px, `--space-3` = 12px, `--space-4` = 16px, `--space-5` = 24px, `--space-6` = 32px, `--space-7` = 48px, `--space-8` = 64px, `--space-9` = 96px

---

## Komponenty

### Przyciski
- **Primary:** red background, white text — CTA główne
- **Dark:** navy background, white text — CTA na białym tle
- **Secondary:** white background, navy border — akcje drugoplanowe
- **Ghost:** bez tła, bez obramowania — akcje trzeciorzędne

Rozmiary: lg (48px) / md (40px) / sm (32px)
Radius: 8px (`--radius`)

### Pola formularza
- Border: 1px `--neutral-300`, focus: 2px `--t-red`
- Label zawsze widoczny (nie tylko placeholder)
- Error state: border `--error`, komunikat pod polem w `aria-live`

### Focus ring
```css
outline: 4px solid var(--t-red);
outline-offset: 2px;
```
Solid — nie glow, nie shadow.

---

## Ikonografia

- **Library:** Feather Icons / Lucide Icons (SVG)
- **Rozmiar:** 24px grid, 1.5–2px stroke
- **CDN:** `https://cdn.jsdelivr.net/npm/feather-icons/dist/feather.min.js`
- **Nigdy:** emoji jako ikony UI, Font Awesome, Material Icons, inne

---

## Sygnatura Marki

Kluczowe słowo w nagłówku z czerwonym podkreśleniem:

```html
<h1>Ubezpieczenie OC <span class="key">taniej</span></h1>
```

```css
.key::after {
  content: '';
  display: block;
  height: 3px;
  background: #F20316;
  border-radius: 2px;
}
```

---

## Ruch i animacje

- Czas: **120–200ms**
- Easing: ease, ease-out
- Bez bounces, bez pętlących animacji
- `@media (prefers-reduced-motion: reduce)` — usuń animacje

---

## Voice & Tone

| Zasada | Jak | Nie jak |
|--------|-----|---------|
| Forma | Ty/Twój | Pan/Pani, Użytkownik |
| Ton | Bezpośredni, przyjazny | Korporacyjny, formalny |
| CTA | "Oblicz składkę" | "Submit", "OK", "Wyślij" |
| Błędy | "Wpisz nr rejestracyjny (np. WA12345)" | "Błąd 400", "Nieprawidłowa wartość" |
| Pusty stan | "Tu pojawią się Twoje polisy" | "Brak danych" |
| Jargon | ❌ Nie używaj | OC, AC, NNW — ok (branżowe) |
| Emoji | ❌ Zero w UI | (wyjątek: Bianka chat) |

---

## Czego NIE robić

```
❌ Hardcoded hex (#F20316 zamiast var(--t-red))
❌ Off-palette colors (jakikolwiek kolor spoza palety)
❌ Fonty inne niż Inter (poza Playfair editorial)
❌ Red jako kolor tła, tekstu body lub dekoracji
❌ Emoji jako ikony UI
❌ Glow/box-shadow jako focus ring
❌ Animacje > 200ms lub bouncing
❌ Korporacyjny ton ("Użytkownik powinien...")
❌ Placeholder zamiast widocznego labela
```

---

## Pliki źródłowe (absolutne ścieżki)

```
Tokeny JSON:    brand\brandbook\tokens\tokens.json
Tokeny CSS:     brand\brandbook\tokens\colors.css
Tokeny SCSS:    brand\brandbook\tokens\colors.scss
Design CSS:     brand\design-system\colors_and_type.css
CLAUDE.md:      brand\design-system\CLAUDE.md
React UI kit:   brand\design-system\ui_kits\web\ui.jsx
Logo SVG:       brand\design-system\assets\trasti-logo-lockup.svg
Logo white:     brand\design-system\assets\trasti-logo-lockup-white.svg
Preview HTML:   brand\design-system\preview\
```

Ścieżka bazowa: `C:\Users\ŁukaszBaran\OneDrive - HPI GMA S.A\Dokumenty\Projekty\brand\brand\`
