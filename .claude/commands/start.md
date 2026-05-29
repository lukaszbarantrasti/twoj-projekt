---
description: Inicjuje projekt z opisu w języku naturalnym — konfiguruje stack, tworzy strukturę i startuje pełny cykl
argument-hint: [opis projektu: co budujemy, jaki tech stack, pierwsze funkcjonalności]
---

Zainicjuj projekt na podstawie opisu: $ARGUMENTS

---

## Krok 0: Sprawdź czy projekt już skonfigurowany (idempotentność)

Przeczytaj CLAUDE.md. Jeśli sekcja "Konfiguracja projektu docelowego" NIE zawiera już `[do uzupełnienia przez /start]` — projekt jest już skonfigurowany.

W takim przypadku zapytaj:
> "Projekt jest już skonfigurowany (stack: [wartość z CLAUDE.md]).
> Co chcesz zrobić?
> a) Dodaj nową funkcjonalność → `/full-cycle [opis]`
> b) Zresetuj i skonfiguruj od nowa → napisz 'reset'"

Jeśli użytkownik napisze 'reset' → kontynuuj od Kroku 1.
W każdym innym przypadku → zatrzymaj się.

---

## Krok 1: Wyodrębnij konfigurację techniczną

Z opisu wyciągnij poniższe informacje. Jeśli czegoś brak — przyjmij rozsądne branżowe domyślne i oznacz jako "(domyślne)".

Wyświetl wyodrębnioną konfigurację:

```
## Konfiguracja projektu — potwierdzenie

| Parametr              | Wartość                        |
|-----------------------|-------------------------------|
| Nazwa projektu        | [nazwa]                        |
| Język / Framework     | [np. TypeScript + Express 5]   |
| Baza danych           | [np. PostgreSQL 16]            |
| ORM / Migracje        | [np. Prisma]                   |
| Autentykacja          | [np. JWT + bcrypt]             |
| Framework testów      | [np. Jest + Supertest]         |
| Linter / Formatter    | [np. ESLint + Prettier]        |
| Type checker          | [np. TypeScript strict]        |
| CI/CD                 | [np. GitHub Actions]           |
| Pierwsza funkcja      | [co implementujemy w tym cyklu]|
```

Zadaj JEDNO pytanie: **"Czy uruchamiamy z takim stackiem? Możesz poprawić dowolny wiersz lub napisać 'tak'."**

Czekaj na odpowiedź. Jeśli użytkownik poprawia — zaktualizuj i zapytaj ponownie. Jeśli napisze "tak" → przejdź do Kroku 2.

---

## Krok 2: Zaktualizuj CLAUDE.md

Zapisz zaakceptowane wartości — zastąp sekcję "Konfiguracja projektu docelowego" wypełnionymi danymi. Usuń wszystkie placeholdery `[do uzupełnienia przez /start]`.

---

## Krok 3: Inicjalizuj git i strukturę projektu

### 3a. Git
Sprawdź czy repo istnieje:
```bash
git rev-parse --git-dir 2>/dev/null && echo "exists" || echo "missing"
```

Jeśli brak git → zainicjuj:
```bash
git init
git branch -M main
git add CLAUDE.md README.md .gitignore .env.example VERSION
git commit -m "chore: initialize project with framework configuration"
```

Następnie zapytaj: **"Czy masz już URL zdalnego repozytorium (GitHub/GitLab/Bitbucket)? Podaj URL lub wpisz 'pomiń'."**

- Jeśli użytkownik poda URL (`https://...` lub `git@...`):
  ```bash
  git remote add origin [URL]
  ```
  Poinformuj: "Remote skonfigurowany. Pierwszy push wykonaj po ukończeniu pierwszej funkcji: `git push --set-upstream origin main`"

- Jeśli użytkownik napisze 'pomiń' lub 'skip':
  Poinformuj: "OK. Gdy będziesz gotowy, uruchom: `git remote add origin [URL]` a następnie `git push --set-upstream origin main`"

### 3b. Utwórz katalogi i szkielet

Utwórz strukturę odpowiednią dla stacku:

**Dla każdego projektu:**
```
src/
tests/
.env.example    ← zmienne z komentarzami, BEZ wartości (bazuj na .env.example z frameworka)
```

**Dla Node.js / TypeScript:**
```
package.json    ← z dependencjami: runtime + devDependencies (testy, linter, typy)
tsconfig.json   ← strict: true, odpowiedni target
.eslintrc.json  ← konfiguracja lintera
```

**Dla Python:**
```
pyproject.toml  ← z dependencjami (pytest, ruff/black, mypy)
```

**Dla projektów z bazą danych:**
```
src/db/         ← konfiguracja połączenia i eksport klienta
```

---

## Krok 4: Zainstaluj zależności

Uruchom instalację zależności zgodnie ze stackiem:

```bash
# Node.js
npm install

# Python
pip install -e ".[dev]"
# lub: poetry install
# lub: uv sync
```

Jeśli instalacja się nie powiedzie — zgłoś błąd z pełnym output i zatrzymaj się. Nie kontynuuj bez działających zależności.

---

## Krok 5: Commituj szkielet projektu

```bash
git add src/ tests/ package.json tsconfig.json .env.example
# (lub odpowiedniki dla Python)
git commit -m "chore: add project scaffold and dependencies"
```

---

## Krok 6: Uruchom pełny cykl

Wywołaj komendę `/full-cycle` z opisem pierwszej funkcjonalności.

Poinformuj użytkownika:
```
Stack skonfigurowany. Zależności zainstalowane. Git zainicjowany.
Uruchamiam cykl dla: [pierwsza funkcja]

Następny krok: Architekt zaprojektuje rozwiązanie i przedstawi ADR do Twojej akceptacji.
```
