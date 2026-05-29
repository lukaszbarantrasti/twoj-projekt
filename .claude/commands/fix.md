---
description: Szybka naprawa buga — Developer + Tester bez pełnego cyklu architektonicznego
argument-hint: [opis buga i opcjonalnie ścieżka do pliku]
---

Wykonaj szybką naprawę buga: $ARGUMENTS

## Krok 1: Inicjalizacja

Wygeneruj RUN_ID:
```bash
date +%Y%m%d-%H%M%S 2>/dev/null || powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd-HHmmss')"
```

Ustal aktualny branch:
```bash
git branch --show-current 2>/dev/null || echo "no-git"
```

## Krok 2: Diagnoza

Przeczytaj wskazane pliki, logi, stack trace. Określ:
- Przyczynę źródłową (root cause)
- Zakres zmiany (ile plików dotknie naprawa)

## Krok 3: Oceń złożoność

Jeśli naprawa wymaga zmian architektonicznych lub dotyka >5 plików:
→ **ZATRZYMAJ się.** Zapisz manifest z STATUS=ARCHITECTURAL_CHANGE_REQUIRED (Krok 7) i powiedz:
"Ten bug wymaga zmian architektonicznych — użyj `/full-cycle` zamiast `/fix`."

## Krok 4: Przygotuj branch

Jeśli na `main`/`master` → utwórz branch:
```bash
git checkout -b fix/[krotki-opis-buga-kebab-case]
```

## Krok 5: Naprawa

Uruchom sub-agenta `developer`:
- Napraw tylko przyczynę — minimalna zmiana
- Nie refaktoruj niczego dodatkowego
- Commituj: `git add [pliki]` + `git commit -m "fix: [opis]"`

## Krok 6: Weryfikacja

Uruchom sub-agenta `tester`:
- Test regresyjny: FAILOWAŁ przed naprawą, PRZECHODZI po
- Pełny zestaw testów — sprawdź brak regresji

Jeśli testy nie przechodzą → wróć do Kroku 5 (max 3 próby).
Po 3 próbach → zapisz manifest z STATUS=ITERATION_LIMIT i eskaluj.

## Krok 7: Manifest i podsumowanie

Zapisz `docs/audits/manifest-{RUN_ID}.json`:
```json
{
  "run_id": "{RUN_ID}",
  "timestamp": "{ISO8601}",
  "action": "fix",
  "description": "{opis buga}",
  "branch": "{nazwa brancha}",
  "STATUS": "READY_TO_MERGE | ITERATION_LIMIT | ARCHITECTURAL_CHANGE_REQUIRED | ERROR",
  "commit": "{hash}",
  "regression_test": "{nazwa testu}",
  "tests_passed": 0,
  "tests_failed": 0,
  "blockers": []
}
```

Wyświetl podsumowanie:
```
Fix zakończony — RUN_ID: {RUN_ID}
STATUS: {STATUS}
Bug:             [opis]
Przyczyna:       [root cause]
Branch:          fix/[nazwa]
Commit:          [hash] — fix: [opis]
Test regresyjny: [nazwa testu]
Wynik:           X passed, 0 failed
Manifest:        docs/audits/manifest-{RUN_ID}.json
```
