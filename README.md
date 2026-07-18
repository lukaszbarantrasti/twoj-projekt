# Framework Wieloagentowy — Realizacja Projektów z Claude Code

## Jak zacząć

1. Otwórz ten folder w Claude Code (VS Code z rozszerzeniem, aplikacja desktopowa lub `claude` CLI)
2. Opisz swój projekt w czacie:

```
Chcę zbudować API do zarządzania zadaniami. Node.js + TypeScript,
PostgreSQL, autentykacja JWT, testy w Jest. Pierwsza funkcja:
rejestracja i logowanie użytkownika.
```

3. System skonfiguruje stack, zaprojektuje architekturę i poprosi o akceptację ADR — zanim napisze jakikolwiek kod.

> **Jedyne co wymaga Twojej reakcji:** zatwierdzenie projektu architektonicznego (ADR). Reszta działa automatycznie.

---

## Którą komendę użyć?

```
Mam nowy projekt lub nową funkcję do zbudowania?
    ├─► Nowy projekt (brak kodu)         → opisz go w czacie (auto-trigger)
    └─► Nowa funkcja w istniejącym repo  → /full-cycle [opis funkcji]

Mam problem z istniejącym kodem?
    ├─► Bug do naprawy
    │       ├─► Mała zmiana (1-3 pliki)   → /fix [opis buga]
    │       └─► Duża zmiana / arch.       → /full-cycle [opis]
    ├─► Chcę przejrzeć kod przed merge    → /review [pliki lub "staged"]
    └─► Chcę ocenić jakość całego modułu  → /audit [ścieżka]

Chcę wdrożyć lub zarządzać projektem?
    ├─► Wdrożenie na środowisko           → /deploy [dev|staging|prod]
    ├─► Cofnięcie nieudanego cyklu        → /rollback [commit]
    ├─► Onboarding nowej osoby            → /onboard [rola]
    └─► Generowanie changelog             → /changelog [zakres]
```

---

## Co się dzieje po wpisaniu specyfikacji

```
Twój opis
    │
    └─► /start
            ├─► Wyodrębnia stack z opisu
            ├─► Prosi o potwierdzenie konfiguracji (1 pytanie)
            ├─► Uzupełnia CLAUDE.md + git init + instaluje zależności
            └─► /full-cycle [pierwsza funkcja]
                    ├─► architect  → ADR + diagram C4  ← czekasz tu
                    ├─► developer  → kod + migracje + commit
                    ├─► tester     → testy + coverage + commit
                    └─► [równolegle] 4 audytorów
                            └─► manifest JSON + executive summary
```

---

## Wszystkie komendy

| Komenda | Tryb | Opis |
|---------|------|------|
| `/start [opis]` | interaktywny | Bootstrap: stack → git init → zależności → pierwszy cykl |
| `/full-cycle [opis]` | interaktywny | Architektura → kod → testy → audyt → PR |
| `/fix [opis buga]` | autonomiczny | Diagnoza → naprawa → test regresyjny → manifest |
| `/audit [ścieżka]` | autonomiczny | Security + perf + compliance + quality → manifest |
| `/review [pliki]` | autonomiczny | Code review → APPROVE/REQUEST CHANGES → manifest |
| `/deploy [env]` | półautomatyczny | Wdrożenie (prod wymaga potwierdzenia) |
| `/rollback [commit]` | interaktywny | Cofnięcie cyklu (soft lub hard reset) |
| `/onboard [rola]` | autonomiczny | Przewodnik dla nowego członka zespołu |
| `/changelog [zakres]` | autonomiczny | Changelog z historii commitów |

**Interaktywny** = czeka na Twoją decyzję w trakcie  
**Autonomiczny** = działa od początku do końca bez Twojego udziału

---

## Wyniki zawsze w `docs/`

| Artefakt | Ścieżka |
|----------|---------|
| Projekt architektoniczny | `docs/architecture/ADR-{NNN}-nazwa.md` |
| Raport security | `docs/audits/security-{RUN_ID}.md` |
| Raport performance | `docs/audits/performance-{RUN_ID}.md` |
| Raport compliance | `docs/audits/compliance-{RUN_ID}.md` |
| Raport quality | `docs/audits/quality-{RUN_ID}.md` |
| Executive summary | `docs/audits/executive-summary-{RUN_ID}.md` |
| **Manifest (STATUS + metryki)** | `docs/audits/manifest-{RUN_ID}.json` |

Manifest JSON produkowany przez: `/full-cycle`, `/audit`, `/fix`, `/review`

---

## Użycie w istniejącym projekcie

```bash
# Skopiuj framework do projektu — wyklucz lokalny plik uprawnień
rsync -av --exclude='settings.local.json' /ścieżka/do/frameworka/.claude/ /twoj-projekt/.claude/
cp /ścieżka/do/frameworka/CLAUDE.md /twoj-projekt/CLAUDE.md
```

Następnie uruchom `/start [opis projektu]` — skonfiguruje CLAUDE.md automatycznie.

---

## Integracja CI/CD

Komendy autonomiczne (`/audit`, `/fix`, `/review`) produkują `manifest-{RUN_ID}.json` z polem `STATUS`:

```bash
# Przykład: sprawdź status po audycie
MANIFEST=$(ls -t docs/audits/manifest-*.json | head -1)
STATUS=$(python3 -c "import json; print(json.load(open('$MANIFEST'))['STATUS'])")
[ "$STATUS" = "BLOCKED_CRITICAL" ] && exit 1 || exit 0
```

Szczegóły: [`docs/integration/interface.md`](docs/integration/interface.md)

---

Coś nie działa? → [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)  
Wersja frameworka: `cat VERSION`

---

## Smoke test wyboru i tworzenia projektu

Minimalny test na 2026-06-22 sprawdza, czy repo potrafi wybrać jeden pomysł z kilku opcji, zamienić go w pakiet nowego projektu i wygenerować startowy scaffold:

```bash
npm test
npm run smoke:monday -- --ideas examples/briefs/monday-ideas.sample.md --out generated-projects
```

Wynik trafia do `generated-projects/`, zawiera ranking pomysłów w `monday-selection/`, wybrany brief oraz pakiet projektu z `PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `PRD.md`, `BACKLOG.md`, `RISKS.md`, `APPROVAL-GATES.md`, `AI-REVIEW-PROMPT.md`, `VERIFICATION.md`, `AGENTS.md`, `approval-gates.json`, `project.json` i starterem `scaffold/`.

Każdy pakiet zawiera też warstwę wykonawczą dla agentów realizujących projekt: `DELIVERY-MODEL.md` (kanoniczny model dostarczania — role, atomowe przejmowanie zadań, file scope, gałęzie, bramki, zasady PR/merge), `CORE-AGENT-START-PROMPT.md` (gotowy prompt startowy sesji agenta core), `HANDOFF_CURRENT.md` (przekazanie między sesjami) oraz maszynowy `delivery-model.json`. Szczegóły: [`docs/project-factory/EXECUTION-DELIVERY-MODEL.md`](docs/project-factory/EXECUTION-DELIVERY-MODEL.md).

Opcjonalny widok UI:

```bash
npm run ui
```

Otwórz `http://localhost:3020`, wklej 2-6 pomysłów i sprawdź ranking.
