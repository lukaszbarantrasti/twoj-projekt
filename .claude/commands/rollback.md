---
description: Cofa zmiany z nieudanego cyklu do stanu przed jego uruchomieniem
argument-hint: [opcjonalnie: commit hash do którego cofnąć, lub "last-cycle"]
---

Cofnij zmiany z nieudanego cyklu: $ARGUMENTS

---

## Krok 1: Pokaż aktualny stan

```bash
git log --oneline -10
git status --short
git branch --show-current
```

Wyświetl użytkownikowi: aktualny branch, ostatnie 10 commitów, niezcommitowane zmiany.

---

## Krok 2: Zidentyfikuj punkt cofnięcia

Jeśli podano commit hash → użyj go jako cel.

Jeśli podano "last-cycle" lub brak argumentu → znajdź ostatni commit przed cyklem:
- Szukaj commitu z prefixem `chore:` lub commitu który NIE ma prefiksu `feat:/fix:/test:/refactor:` od bieżącego developera
- Wyświetl znaleziony commit i zapytaj: "Cofamy do commitu: `[hash] [message]` — zgadza się?"

Czekaj na potwierdzenie.

---

## Krok 3: Wybór trybu cofania

Zapytaj użytkownika:

```
Tryb cofania:
a) Soft reset — kod wraca do stanu sprzed cyklu, zmiany zostają jako unstaged (można je przejrzeć)
b) Hard reset — WSZYSTKIE zmiany z cyklu są trwale usunięte (nieodwracalne)

Który tryb? (a/b)
```

Jeśli użytkownik wybierze **b (hard reset)** → dodatkowe potwierdzenie:
> "Hard reset usunie wszystkie zmiany z cyklu NIEODWRACALNIE. Wpisz 'tak, usuń' żeby potwierdzić."

---

## Krok 4: Wykonaj reset

**Soft reset:**
```bash
git reset [commit-hash]
```

**Hard reset** (tylko po potwierdzeniu):
```bash
git reset --hard [commit-hash]
```

---

## Krok 5: Posprzątaj raporty audytu (opcjonalnie)

Jeśli istnieją manifesty z cofanego cyklu w `docs/audits/` → zapytaj:
> "Czy usunąć raporty audytu z tego cyklu? (tak/nie)"

Jeśli tak:
```bash
# Usuń raporty związane z tym RUN_ID jeśli znany
```

---

## Krok 6: Podsumowanie

```
Rollback zakończony.
Tryb:    [soft/hard]
Cofnięto do: [hash] — [message]
Branch:  [nazwa]
Stan:    [liczba unstaged files jeśli soft] / "Czysto" jeśli hard
```

Jeśli soft reset — przypomnij: "Twoje zmiany są unstaged. Możesz je przejrzeć przez `git diff` i ręcznie wybrać co zachować."
