---
description: Audyt wielowymiarowy istniejącego kodu z manifestem przebiegu
argument-hint: [ścieżka lub moduł]
---

Wykonaj audyt wielowymiarowy dla: $ARGUMENTS

## Krok 1: Inicjalizacja przebiegu

Wygeneruj RUN_ID poleceniem (auto-wykrywa platformę):
```bash
date +%Y%m%d-%H%M%S 2>/dev/null || powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd-HHmmss')"
```
Wynik to RUN_ID (np. `20241205-143022`). Nie generuj go ręcznie — zawsze uruchom powyższe polecenie.

## Krok 2: Audyt równoległy

Uruchom RÓWNOLEGLE czterech audytorów, przekazując każdemu:
- Zakres audytu: `$ARGUMENTS`
- Dokładną ścieżkę pliku raportu:
  - `auditor-security` → zapisz do `docs/audits/security-{RUN_ID}.md`
  - `auditor-performance` → zapisz do `docs/audits/performance-{RUN_ID}.md`
  - `auditor-compliance` → zapisz do `docs/audits/compliance-{RUN_ID}.md`
  - `auditor-quality` → zapisz do `docs/audits/quality-{RUN_ID}.md`

## Krok 3: Executive summary

Po zakończeniu wszystkich audytorów:

1. Odczytaj raporty z podanych ścieżek (nie skanuj całego `docs/audits/` — użyj ścieżek z RUN_ID).
2. Wygeneruj executive summary i zapisz do `docs/audits/executive-summary-{RUN_ID}.md`:

```markdown
# Executive Summary — Audyt {RUN_ID}

**Zakres:** {$ARGUMENTS}  
**Data:** {data i godzina}

## Ocena ogólna: {1-10}

## Krytyczne ryzyka (natychmiastowa akcja)
[lista lub "Brak"]

## TOP 10 rekomendacji (wg ROI)
1. ...

## Roadmap naprawy
| Horyzont | Działania |
|----------|-----------|
| Quick wins (1 dzień) | ... |
| Sprint (1-2 tygodnie) | ... |
| Strategic (1-3 mies.) | ... |
```

## Krok 4: Manifest przebiegu

Zapisz `docs/audits/manifest-{RUN_ID}.json`:

```json
{
  "run_id": "{RUN_ID}",
  "timestamp": "{ISO8601}",
  "scope": "{$ARGUMENTS}",
  "STATUS": "{READY_TO_MERGE | AWAITING_DECISION | BLOCKED_CRITICAL}",
  "critical_count": 0,
  "high_count": 0,
  "medium_count": 0,
  "low_count": 0,
  "quality_grade": "{A|B|C|D|F}",
  "reports": {
    "security": "docs/audits/security-{RUN_ID}.md",
    "performance": "docs/audits/performance-{RUN_ID}.md",
    "compliance": "docs/audits/compliance-{RUN_ID}.md",
    "quality": "docs/audits/quality-{RUN_ID}.md",
    "executive_summary": "docs/audits/executive-summary-{RUN_ID}.md"
  },
  "blockers": [],
  "decisions_required": []
}
```

Zasady wyznaczania STATUS:
- `BLOCKED_CRITICAL` jeśli `critical_count > 0`
- `AWAITING_DECISION` jeśli `critical_count == 0 AND high_count > 0`
- `READY_TO_MERGE` jeśli `critical_count == 0 AND high_count == 0`

## Krok 5: Podsumowanie dla użytkownika

Wyświetl:
```
Audyt zakończony — RUN_ID: {RUN_ID}
STATUS: {STATUS}
Znaleziska: CRITICAL={N} HIGH={N} MEDIUM={N} LOW={N}
Jakość: {grade}
Manifest: docs/audits/manifest-{RUN_ID}.json
```
