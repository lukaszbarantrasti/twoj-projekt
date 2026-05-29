---
description: Wyjaśnia codebase nowemu członkowi zespołu — architektura, kluczowe moduły, jak zacząć
argument-hint: [opcjonalnie: rola nowej osoby, np. "backend developer", "QA engineer"]
---

Przygotuj onboarding dla nowego członka zespołu. Rola: $ARGUMENTS (jeśli brak — zakładaj ogólnego dewelopera).

## Co przygotować

### 1. Przegląd projektu (5 minut czytania)
- Cel projektu — co robi, dla kogo, jaki problem rozwiązuje
- Tech stack (z CLAUDE.md)
- Linki do najważniejszych dokumentów (ADR-y w `docs/architecture/`, README)

### 2. Mapa architektury
- Przeczytaj ADR-y w `docs/architecture/` i podsumuj kluczowe decyzje
- Opisz główne moduły/serwisy i ich odpowiedzialności
- Diagram zależności jeśli złożony (Mermaid)

### 3. Przewodnik po kodzie
- Gdzie zaczyna się aplikacja (entry point)
- Najważniejsze pliki i co robią
- Wzorce i konwencje używane w projekcie (DI, error handling, logging)
- Czego NIE robić (gotchas, historyczne decyzje)

### 4. Setup lokalny (krok po kroku)
```
1. Sklonuj repo
2. Skopiuj .env.example do .env i uzupełnij wartości
3. [kroki instalacji zależności]
4. [kroki uruchomienia bazy danych]
5. [komenda uruchomienia dev server]
6. [komenda uruchomienia testów]
```

### 5. Pierwszy task
Zaproponuj konkretne małe zadanie które nowa osoba może zrobić w ciągu 1-2 godzin żeby poznać codebase. Powinno dotykać kilku warstw aplikacji.

### 6. Do kogo się zwrócić
Lista agentów i komend do których sięgnąć przy typowych zadaniach:
- Nowa funkcja → `/full-cycle [opis]`
- Bug → `/fix [opis]`
- Code review → `/review [pliki]`
- Audyt → `/audit [ścieżka]`

## Format
Wygeneruj dokument Markdown gotowy do wklejenia w Confluence/Notion lub zapisz jako `docs/ONBOARDING.md`.
