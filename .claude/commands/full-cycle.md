---
description: Pełny cykl dostarczenia funkcjonalności z obsługą błędów i quality gates
argument-hint: [opis funkcjonalności]
---

Wykonaj pełny cykl dostarczenia funkcjonalności: $ARGUMENTS

---

## Pre-check: Weryfikacja konfiguracji

Przeczytaj `CLAUDE.md`. Jeśli sekcja "Konfiguracja projektu docelowego" zawiera wartości
`[do uzupełnienia przez /start]` — **ZATRZYMAJ się** i odpowiedz:

> "CLAUDE.md nie jest skonfigurowany. Uruchom najpierw:
> `/start [opis projektu]`
> żeby skonfigurować tech stack i strukturę projektu."

Jeśli CLAUDE.md jest wypełniony → kontynuuj.

---

## Etap 1: Przygotuj branch

Sprawdź bieżący branch i stan repo:
```bash
git branch --show-current 2>/dev/null || echo "no-git"
git status --short 2>/dev/null
```

- Jeśli na `main`/`master`/`develop` → utwórz feature branch:
  ```bash
  git checkout -b feature/[nazwa-z-opisu-kebab-case]
  ```
- Jeśli już na feature branchu → kontynuuj
- Jeśli brak git → zaznacz w podsumowaniu i kontynuuj bez git

---

## Etap 2: Architektura

Uruchom sub-agenta `architect` z opisem funkcjonalności i nazwą brancha.

❓ **ZATRZYMAJ się i czekaj na moją akceptację ADR przed przejściem dalej.**

- Zaakceptuję → przejdź do Etapu 3
- Odrzucę z uwagami → wróć do `architect` z feedback'iem (max 3 iteracje)
- 3 iteracje bez akceptacji → zatrzymaj cykl, pokaż mi problem

---

## Etap 3: Implementacja

Sprawdź pole **Typ projektu** w CLAUDE.md i wybierz ścieżkę:

### Ścieżka A — backend-only
Uruchom sub-agenta `developer` przekazując ścieżkę do zatwierdzonego ADR i nazwę brancha.

### Ścieżka B — fullstack / frontend-only
**Krok 3a — UX Design:**
Uruchom sub-agenta `ux` z opisem funkcjonalności i zatwierdzoną architekturą (ADR).

❓ **ZATRZYMAJ się i czekaj na akceptację specyfikacji UX przed przejściem dalej.**
- Zaakceptuję → przejdź do 3b
- Odrzucę z uwagami → wróć do `ux` z feedback'iem (max 2 iteracje)

**Krok 3b — Implementacja równoległa:**
Uruchom jednocześnie:
- Sub-agenta `developer` (backend: API, serwisy, migracje) — wg ADR
- Sub-agenta `developer-ui` (frontend: komponenty, widoki) — wg specyfikacji UX z `docs/ux/`

⚠️ Jeśli któryś agent zgłosi problem z ADR lub spec UX → wróć do odpowiedniego etapu.

Po zakończeniu obaj agenci commitują zmiany na feature branchu.

---

## Etap 4: Testy

Uruchom sub-agenta `tester`.

| Stan | Akcja |
|------|-------|
| 0 FAIL + coverage ≥ 80% | Przejdź do Etapu 5 |
| Testy FAIL | Wróć do Etapu 3 z raportem błędów (max 2 próby) |
| Coverage < 80% | Zapytaj mnie o decyzję |
| 2 nieudane próby naprawy | Zatrzymaj, pokaż mi raport |

---

## Etap 5: Audyt wielowymiarowy

Wygeneruj RUN_ID poleceniem (auto-wykrywa platformę):
```bash
date +%Y%m%d-%H%M%S 2>/dev/null || powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd-HHmmss')"
```

Uruchom RÓWNOLEGLE audytorów z zakresem zmian i ścieżkami raportów:
- `auditor-security` → `docs/audits/security-{RUN_ID}.md`
- `auditor-performance` → `docs/audits/performance-{RUN_ID}.md`
- `auditor-compliance` → `docs/audits/compliance-{RUN_ID}.md`
- `auditor-quality` → `docs/audits/quality-{RUN_ID}.md`
- `auditor-ux` → `docs/audits/ux-{RUN_ID}.md` *(tylko jeśli projekt ma frontend — typ fullstack lub frontend-only)*

| Severity | Akcja |
|----------|-------|
| CRITICAL | **BLOKUJE** — informuj mnie, nie kontynuuj |
| HIGH | Czekaj na moją decyzję (naprawić teraz vs. ticket) |
| MEDIUM / LOW | Uwzględnij w backlogu |

---

## Etap 6: Manifest i podsumowanie

Wyznacz STATUS:
- `BLOCKED_CRITICAL` — critical_count > 0
- `AWAITING_DECISION` — critical_count == 0 AND high_count > 0
- `READY_TO_MERGE` — critical_count == 0 AND high_count == 0

Zapisz `docs/audits/manifest-{RUN_ID}.json`:
```json
{
  "run_id": "{RUN_ID}",
  "timestamp": "{ISO8601}",
  "feature": "{opis}",
  "branch": "{nazwa brancha}",
  "STATUS": "{STATUS}",
  "critical_count": 0,
  "high_count": 0,
  "medium_count": 0,
  "low_count": 0,
  "coverage": 0,
  "quality_grade": "{A|B|C|D|F}",
  "reports": {
    "security": "docs/audits/security-{RUN_ID}.md",
    "performance": "docs/audits/performance-{RUN_ID}.md",
    "compliance": "docs/audits/compliance-{RUN_ID}.md",
    "quality": "docs/audits/quality-{RUN_ID}.md",
    "ux": "docs/audits/ux-{RUN_ID}.md"
  },
  "blockers": [],
  "decisions_required": []
}
```

Przedstaw podsumowanie i propozycję PR:

```
## Wynik cyklu: [nazwa funkcjonalności]
RUN_ID: {RUN_ID}
Branch: feature/[nazwa]

### STATUS: READY_TO_MERGE / AWAITING_DECISION / BLOCKED_CRITICAL

### Zmiany
- Pliki: [lista]
- Testy: [liczba]
- Coverage: [%]
- Commit: [hash] — [message]

### Audyt
- Security: CRITICAL={N} HIGH={N}
- Performance: High={N}
- Compliance: CRITICAL={N} HIGH={N}
- Quality: {A/B/C/D/F}

### Wymagane działania przed merge
[lista lub "Brak"]

### Propozycja PR
Tytuł: [feat/fix: opis]
Branch: feature/[nazwa] → main
Opis:
  ## Co zmieniono
  [z ADR]
  ## Jak testować
  [z raportu testera]
  ## Wyniki audytu
  [podsumowanie]

Manifest: docs/audits/manifest-{RUN_ID}.json
```

❓ **Czekam na Twoją decyzję.**
