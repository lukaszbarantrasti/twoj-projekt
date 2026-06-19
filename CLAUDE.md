# Framework Wieloagentowy — Realizacja Projektów

## INSTRUKCJA DLA CLAUDE — CZYTAJ JAKO PIERWSZĄ

### Auto-start projektu

Uruchom `/start` z wiadomością użytkownika **tylko gdy WSZYSTKIE poniższe warunki są spełnione:**

1. Wiadomość NIE zaczyna się od `/`
2. Wiadomość NIE jest pytaniem (nie zaczyna się od: "co to", "jak ", "czy ", "dlaczego", "kiedy", "what ", "how ", "why ", "when ", "does ", "can ", "is ")
3. Wiadomość wyraża INTENCJĘ BUDOWANIA — zawiera czasownik działania: "zbuduj", "stwórz", "zrób", "potrzebuję", "chcę", "napisz", "zaimplementuj", "build", "create", "make", "implement"
4. Wiadomość opisuje konkretną funkcjonalność lub system (nie sam koncept techniczny)
5. CLAUDE.md nadal ma placeholdery `[do uzupełnienia przez /start]` LUB użytkownik wyraźnie chce nowy projekt

**Przykłady które triggerują `/start`:**
- "Zbuduj REST API do zarządzania zadaniami w Node.js z PostgreSQL"
- "Potrzebuję aplikację do fakturowania w Pythonie"
- "Stwórz serwis autoryzacji z JWT i odświeżaniem tokenów"

**Przykłady które NIE triggerują `/start`:**
- "Co to jest JWT?" → pytanie, odpowiedz normalnie
- "Jak działa REST API?" → pytanie, odpowiedz normalnie
- "Czy można użyć Redis do cache?" → pytanie, odpowiedz normalnie
- "Sprawdź ten kod" → request o review, użyj `/review`
- "Jest bug w UserService" → request o fix, użyj `/fix`

---

### Ważne ograniczenie — przekaż użytkownikowi przy pierwszym uruchomieniu
Komendy `/full-cycle` i `/start` wymagają **interaktywnej sesji** — zatrzymują się i czekają na akceptację ADR (projektu architektonicznego) zanim przejdą do implementacji. Nie można ich uruchomić bezobsługowo (np. w CI/CD). Komendy `/audit`, `/fix`, `/review` mogą działać bez nadzoru.

---

## Agenci (`.claude/agents/`)

| Agent | Rola | Kiedy używać |
|-------|------|--------------|
| `architect` | Projektuje architekturę, tworzy ADR i diagramy C4 | Nowa funkcjonalność lub moduł |
| `ux` | Projektuje user flows, wireframes i specyfikacje UI | Przed implementacją frontendu |
| `developer` | Implementuje backend, API i logikę biznesową wg ADR | Po akceptacji ADR (backend) |
| `developer-ui` | Implementuje komponenty UI wg Trasti Design System | Po akceptacji specyfikacji UX |
| `tester` | Pisze i uruchamia testy (unit/integration/E2E) | Po każdej implementacji |
| `auditor-security` | OWASP Top 10, sekrety, CVE | Przed merge, audyt wielowymiarowy |
| `auditor-performance` | Bottlenecki, N+1, złożoność, indeksy | Audyt wielowymiarowy |
| `auditor-compliance` | RODO/GDPR, PII, retencja | Projekty z danymi osobowymi |
| `auditor-quality` | SOLID/DRY/KISS, dług techniczny, CI/CD | Regularnie, przed release |
| `auditor-ux` | Heurystyki Nielsena, WCAG 2.2 AA, Design System | Audyt wielowymiarowy, przeglądy UI |
| `devops` | CI/CD pipeline, Docker, środowiska | Wdrożenia, konfiguracja pipeline |
| `integrator` | Bramka dla zewnętrznych orchestratorów | Automatyzacja, zewnętrzne systemy |

## Komendy (`.claude/commands/`)

| Komenda | Opis | Tryb |
|---------|------|------|
| `/start [opis]` | Bootstrap projektu z opisu + auto-konfiguracja + pełny cykl | interaktywny |
| `/full-cycle [opis]` | Architektura → kod → testy → audyt (z quality gates) | interaktywny |
| `/fix [opis buga]` | Szybka naprawa: developer + test regresyjny + commit | autonomiczny |
| `/audit [ścieżka]` | Wielowymiarowy audyt kodu + manifest JSON | autonomiczny |
| `/review [pliki]` | Code review z werdyktem APPROVE/REQUEST CHANGES | autonomiczny |
| `/deploy [środowisko]` | Wdrożenie na dev/staging/prod przez agenta devops | półautomatyczny |
| `/onboard [rola]` | Przewodnik onboardingowy dla nowego członka zespołu | autonomiczny |
| `/changelog [zakres]` | Generowanie changelog z historii commitów | autonomiczny |

Problemy? → [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)

---

## Brand Book Trasti

Projekt używa Trasti Design System. Pełna dokumentacja w `docs/brand/`:

| Plik | Zawartość |
|------|-----------|
| `docs/brand/GUIDELINES.md` | Skrót wytycznych — kolory, typografia, głos |
| `docs/brand/tokens/tokens.json` | Design tokens (JSON, Style-Dictionary) |
| `docs/brand/tokens/colors.css` | CSS custom properties |
| `docs/brand/tokens/colors_and_type.css` | Pełne tokeny CSS (kolory + typografia) |
| `docs/brand/ui-kit/ui.jsx` | React komponenty bazowe |
| `docs/brand/design-system-readme.md` | Pełne wytyczne projektowe |

**Kluczowe zasady (obowiązują wszystkich agentów):**
- Kolory: Navy `#03173B` + White base; Red `#F20316` TYLKO jako 10% akcent
- Font: Inter — SemiBold 600 headings, Medium 500 body (tylko Inter, bez wyjątków)
- Ikony: wyłącznie Feather/Lucide, nigdy emoji
- Język: polski, Ty/Twój, bez korporacyjnego tonu
- `developer-ui` implementuje UI — `developer` implementuje backend

---

## Konfiguracja projektu docelowego
<!-- Sekcja wypełniana automatycznie przez /start — nie edytuj ręcznie -->

- **Nazwa projektu:** Product Development Orchestrator / Project Factory
- **Typ projektu:** tooling / CLI-first project factory
- **Język / Framework:** Node.js ESM, bez frameworka aplikacyjnego w smoke-test MVP
- **Baza danych:** brak w smoke-test MVP
- **ORM / Query builder:** brak
- **Framework testów:** Node.js built-in test runner (`node --test`)
- **Linter / Formatter:** nie skonfigurowano jeszcze
- **Type checker:** nie dotyczy obecnego JavaScript ESM smoke-testu
- **CI/CD:** nie skonfigurowano jeszcze
- **Środowiska:** local, dev, staging, prod
- **Konteneryzacja:** brak w smoke-test MVP

---

## Standardy kodu (obowiązują wszystkich agentów)

- **Konwencja commitów:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`)
- **Branching:** `feature/[nazwa]`, `fix/[nazwa]`, `release/[wersja]`
- **Funkcje:** < 30 linii, klasy < 200 linii
- **Coverage:** ≥ 80% linii, 100% krytycznej logiki biznesowej
- **Sekrety:** nigdy w kodzie — zawsze `.env` lub secrets management

---

## Struktura katalogów projektu

```
src/              — kod produkcyjny
tests/            — testy
docs/
  architecture/   — ADR-y (Architecture Decision Records)
  audits/         — raporty audytów + manifesty JSON
  brand/          — Trasti Design System (tokeny, UI kit, wytyczne)
  decisions/      — logi decyzji biznesowych
  integration/    — interfejs dla zewnętrznych systemów
  ux/             — specyfikacje UX (flow, wireframes, kopiwriting)
```

---

## Integracja z zewnętrznymi systemami
Patrz `docs/integration/interface.md` — definicja wejść/wyjść, kody statusów, przykłady CI/CD.
