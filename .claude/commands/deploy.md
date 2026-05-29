---
description: Wdraża projekt na wskazane środowisko przez agenta devops
argument-hint: [środowisko: dev | staging | prod]
---

Wdróż projekt na środowisko: $ARGUMENTS

Jeśli środowisko nie podane → zapytaj: "Na które środowisko wdrażamy? (dev / staging / prod)"

---

## Pre-check

Sprawdź czy projekt jest gotowy do wdrożenia:

```bash
# 1. Czy jesteśmy na właściwym branchu?
git branch --show-current

# 2. Czy nie ma niezcommitowanych zmian?
git status --short

# 3. Czy testy przechodzą? (uruchom jeśli dostępne)
```

Jeśli są niezcommitowane zmiany → **ZATRZYMAJ się**: "Masz niezcommitowane zmiany. Commituj lub stash przed deploymentem."

---

## Środowiska i reguły

| Środowisko | Branch | Wymagana akceptacja |
|------------|--------|---------------------|
| `dev` | dowolny feature branch | nie |
| `staging` | `main` lub `release/*` | nie |
| `prod` | `main` z tagiem | TAK — czekaj na "ok" |

Jeśli `prod` → **ZATRZYMAJ się i zapytaj**: "Czy na pewno wdrażamy na PRODUKCJĘ? Napisz 'tak, prod' żeby potwierdzić."

---

## Wdrożenie

Uruchom sub-agenta `devops` z instrukcją:
- Środowisko: $ARGUMENTS
- Aktualny branch i commit hash
- Zadanie: wykonaj deployment zgodnie z konfiguracją CI/CD z CLAUDE.md

Agent `devops` zadecyduje o metodzie wdrożenia (Docker, CI/CD pipeline, skrypt) na podstawie konfiguracji projektu.

---

## Po wdrożeniu

Poproś agenta `devops` o weryfikację:
- Health check endpoint (`/health` lub odpowiednik)
- Logi uruchomienia (ostatnie 50 linii)
- Status kontenerów jeśli Docker

Przedstaw podsumowanie:
```
Środowisko:  [dev/staging/prod]
Branch:      [nazwa]
Commit:      [hash]
Status:      DEPLOYED / FAILED
Health:      OK / DEGRADED / DOWN
URL:         [jeśli dostępne]
```
