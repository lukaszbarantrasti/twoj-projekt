---
description: Generuje changelog z historii commitów git — pogrupowany wg wersji i kategorii
argument-hint: [opcjonalnie: zakres np. "v1.0.0..v1.1.0" lub "ostatnie 30 dni" lub "od ostatniego tagu"]
tools: Read, Write, Bash, Glob, Grep
---

Wygeneruj changelog dla: $ARGUMENTS (jeśli brak — od ostatniego tagu git do HEAD).

## Krok 1: Pobierz historię commitów

Uruchom:
```bash
# Od ostatniego tagu do HEAD
git log $(git describe --tags --abbrev=0 2>/dev/null || echo "")..HEAD --oneline --no-merges

# Lub jeśli podano zakres:
git log $ARGUMENTS --oneline --no-merges
```

Jeśli repo nie ma tagów — pobierz wszystkie commity: `git log --oneline --no-merges`.

## Krok 2: Pogrupuj według Conventional Commits

Kategoryzuj każdy commit:

| Prefix | Sekcja w changelog |
|--------|-------------------|
| `feat:` | ✨ Nowe funkcjonalności |
| `fix:` | 🐛 Naprawione błędy |
| `perf:` | ⚡ Ulepszenia wydajności |
| `refactor:` | ♻️ Refaktoryzacja |
| `docs:` | 📚 Dokumentacja |
| `test:` | 🧪 Testy |
| `chore:`, `ci:`, `build:` | 🔧 Zmiany wewnętrzne |
| `BREAKING CHANGE` | 💥 Zmiany breaking (zawsze na górze) |

Pomiń commity `chore:` i `ci:` jeśli jest ich dużo i są techniczne — skup się na tym co interesuje użytkowników.

## Krok 3: Wygeneruj changelog

Format:

```markdown
# Changelog

## [Wersja] — YYYY-MM-DD

### 💥 Breaking Changes
- [opis] ([commit hash])

### ✨ Nowe funkcjonalności
- [opis] ([commit hash])

### 🐛 Naprawione błędy
- [opis] ([commit hash])

### ⚡ Ulepszenia wydajności
- [opis] ([commit hash])

### ♻️ Refaktoryzacja
- [opis] ([commit hash])
```

## Krok 4: Zapisz lub wyświetl

- Jeśli istnieje `CHANGELOG.md` — dopisz nową sekcję na górze (zachowaj historię)
- Jeśli nie istnieje — stwórz plik
- Zawsze wyświetl wygenerowaną sekcję w konsoli
