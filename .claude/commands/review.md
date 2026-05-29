---
description: Code review wskazanych plików lub git diff — bez pełnego cyklu
argument-hint: [ścieżka do pliku/folderu lub "staged" dla git staged changes]
---

Wykonaj code review dla: $ARGUMENTS

Jeśli argument to "staged" lub "diff" — przeanalizuj `git diff --staged` lub `git diff HEAD`.

## Inicjalizacja

Wygeneruj RUN_ID:
```bash
date +%Y%m%d-%H%M%S 2>/dev/null || powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd-HHmmss')"
```

---

## Co sprawdzić (w tej kolejności)

### 1. Poprawność logiki
- Czy kod robi to co deklaruje?
- Czy obsługuje edge cases (null, empty, limits)?
- Potencjalne race conditions lub błędy współbieżności?
- Kompletny error handling?

### 2. Bezpieczeństwo (szybki skan)
- Sekrety lub dane wrażliwe w kodzie?
- SQL injection / XSS / command injection?
- Niebezpieczne operacje (exec, eval, deserialization)?
- Poprawna kontrola dostępu?

### 3. Jakość kodu
- Funkcje < 30 linii?
- Opisowe i jednoznaczne nazwy?
- Naruszenia SOLID / DRY / KISS?
- Duplikacja do wyciągnięcia?
- Logika biznesowa oddzielona od infrastruktury?

### 4. Testy
- Czy zmiana ma pokrycie testami?
- Testy testują zachowanie, nie implementację?
- Brakujące edge cases?

### 5. Dokumentacja
- Publiczne API ma docstring/JSDoc?
- CHANGELOG lub README wymaga aktualizacji?

---

## Format odpowiedzi

```
## Code Review: [nazwa pliku/PR]

### ✅ Dobrze zrobione
- [lista mocnych stron — zawsze podaj coś]

### 🔴 Blocker (musi być naprawione przed merge)
- [plik:linia]: [problem] → [konkretna sugestia]

### 🟡 Uwagi (warto poprawić, nie blokuje)
- [plik:linia]: [problem] → [sugestia]

### 💡 Sugestie (opcjonalne)
- [plik:linia]: [idea]

### Werdykt
**[APPROVE / REQUEST CHANGES / NEEDS DISCUSSION]**
Uzasadnienie: [1-2 zdania]
```

---

## Manifest

Po zakończeniu zapisz `docs/audits/manifest-{RUN_ID}.json`:
```json
{
  "run_id": "{RUN_ID}",
  "timestamp": "{ISO8601}",
  "action": "review",
  "target": "{$ARGUMENTS}",
  "STATUS": "APPROVED | CHANGES_REQUESTED | NEEDS_DISCUSSION",
  "blocker_count": 0,
  "warning_count": 0,
  "suggestion_count": 0,
  "blockers": []
}
```

Wyświetl jedną linię podsumowania:
```
Review zakończony — RUN_ID: {RUN_ID} | STATUS: {STATUS} | Blockers: {N} | Manifest: docs/audits/manifest-{RUN_ID}.json
```
