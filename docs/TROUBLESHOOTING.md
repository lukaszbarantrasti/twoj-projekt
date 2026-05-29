# Troubleshooting

## Problemy z uruchomieniem

### "CLAUDE.md nie jest skonfigurowany"
**Objaw:** `/full-cycle` lub inny cykl zatrzymuje się z komunikatem o brakującej konfiguracji.  
**Rozwiązanie:** Uruchom najpierw `/start [opis projektu]`. Komenda automatycznie wypełni CLAUDE.md.

---

### Agent nie może zapisać raportu (błąd Write)
**Objaw:** Audytor kończy analizę ale nie zapisuje pliku `docs/audits/...`  
**Rozwiązanie:**  
1. Sprawdź czy katalog istnieje: `ls docs/audits/`  
2. Jeśli nie — utwórz: `mkdir -p docs/audits`  
3. Sprawdź `.claude/settings.json` — upewnij się że `"Write(**)"` jest w sekcji `allow`

---

### RUN_ID ma nieprawidłowy format
**Objaw:** Manifest JSON ma `{RUN_ID}` jako literal zamiast timestampu.  
**Rozwiązanie:** Sprawdź czy `date` lub `powershell` są dostępne:
```bash
date +%Y%m%d-%H%M%S
# lub na Windows:
powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd-HHmmss')"
```
Jeśli żadne nie działa — sprawdź uprawnienia Bash w `.claude/settings.json` (`"Bash(date *)"`, `"PowerShell(Get-Date*)"`).

---

### Testy nie przechodzą po 3 próbach
**Objaw:** `/fix` lub `/full-cycle` raportuje "max iteracje osiągnięte".  
**Rozwiązanie:**  
1. Sprawdź raport błędów w output — często to problem z konfiguracją testów, nie kodu
2. Uruchom testy ręcznie żeby zobaczyć pełny output
3. Jeśli błąd to `Cannot find module` / `ModuleNotFoundError` → zainstaluj zależności
4. Jeśli bug jest głębszy → użyj `/full-cycle` zamiast `/fix`

---

### Architekt nie może odczytać istniejących ADR-ów
**Objaw:** Architekt tworzy ADR-001 mimo że istnieje już kilka ADR-ów.  
**Rozwiązanie:** Sprawdź nazwy plików ADR — muszą pasować do wzorca `ADR-NNN-*.md`:
```bash
ls docs/architecture/ADR-*.md
```
Jeśli pliki mają inny format nazwy — zmień je żeby pasowały do wzorca.

---

### `git checkout -b feature/...` kończy się błędem
**Objaw:** Developer nie może utworzyć brancha.  
**Możliwe przyczyny:**
- Branch już istnieje → `git checkout feature/[nazwa]`
- Repo ma uncommitted changes → `git stash` lub commituj najpierw
- Brak uprawnień → sprawdź konfigurację git

---

### `/deploy` zatrzymuje się na środowisku `prod`
**Zachowanie oczekiwane** — to celowy mechanizm bezpieczeństwa. Napisz dokładnie `tak, prod` żeby potwierdzić deployment na produkcję.

---

## Problemy z agentami

### Agent zwraca błąd "tool not allowed"
**Objaw:** Agent nie może użyć narzędzia (np. Bash, Write).  
**Rozwiązanie:** Dodaj uprawnienie do `.claude/settings.json`:
```json
{
  "permissions": {
    "allow": ["Bash(komenda *)"]
  }
}
```
Pełna lista uprawnień: [.claude/settings.json](.claude/settings.json)

---

### Dwa audyty tworzą pliki z tym samym RUN_ID
**Objaw:** Raport z poprzedniego audytu jest nadpisywany.  
**Rozwiązanie:** Nie uruchamiaj `/audit` równolegle z drugiego terminala — patrz [ograniczenie concurrent users](#ograniczenie-concurrent-users).

---

## Ograniczenie concurrent users

Ten framework jest zaprojektowany do użycia przez jedną osobę naraz w danym projekcie.

**Problem:** Dwie równoległe sesje Claude Code na tym samym projekcie mogą:
- Tworzyć konflikty w `docs/architecture/` (dwa ADR-001)
- Nadpisywać raporty audytu
- Powodować konflikty git na tym samym branchu

**Obejście:**
- Każdy developer pracuje na osobnym feature branchu
- Jeden cykl `/full-cycle` naraz per projekt
- Komendy `/audit`, `/review`, `/fix` mogą działać równolegle (każda ma własny RUN_ID)
