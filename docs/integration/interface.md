# Interfejs Integracji — System Wieloagentowy

## Cel
Ten dokument definiuje jak zewnętrzne systemy (orchestratory, inne projekty, pipelines) mogą integrować się z tym frameworkiem agentów.

---

## Model integracji

### Opcja A: Bezpośrednie użycie w projekcie (zalecane)
Skopiuj katalog `.claude/` do docelowego projektu i uzupełnij `CLAUDE.md`:

```bash
# settings.local.json jest maszynowo-lokalny — nie kopiuj go do innych projektów
rsync -av --exclude='settings.local.json' /ścieżka/do/tego-frameworka/.claude/ /ścieżka/do/projektu-docelowego/.claude/
```

Następnie w projekcie docelowym dostępne są wszystkie komendy i agenci.

### Opcja B: Wywołanie przez Claude Code CLI
Zewnętrzny orchestrator wywołuje komendy przez Claude Code CLI:

```bash
# Pełny cykl dla nowej funkcji
claude --project /ścieżka/do/projektu "/full-cycle Dodaj endpoint POST /users z walidacją"

# Audyt wybranego modułu
claude --project /ścieżka/do/projektu "/audit src/payments/"

# Szybka naprawa buga
claude --project /ścieżka/do/projektu "/fix NullPointerException w UserService.findById() przy id=0"

# Code review przed merge
claude --project /ścieżka/do/projektu "/review src/auth/ staged"
```

### Opcja C: Integracja przez agenta `integrator`
Zewnętrzny agent-orchestrator wywołuje sub-agenta `integrator` z ustrukturyzowanym payloadem JSON.
Agent `integrator` (.claude/agents/integrator.md) waliduje payload, routuje do właściwej komendy i zwraca maszynowy wynik JSON.

Przykład payloadu:
```json
{ "action": "audit", "scope": "src/", "types": ["security", "performance", "compliance", "quality"] }
```

Pełna specyfikacja payloadów i kodów błędów: `.claude/agents/integrator.md`.

---

## Wejście (Input)

### Format wywołania komendy

```
/[komenda] [argumenty]
```

| Komenda | Wymagane argumenty | Opcjonalne |
|---------|-------------------|------------|
| `/full-cycle` | Opis funkcjonalności (tekst) | Priorytet, deadline |
| `/audit` | Ścieżka do kodu lub moduł | Zakres audytu (np. tylko security) |
| `/fix` | Opis buga | Ścieżka do pliku, stack trace |
| `/review` | Ścieżka do pliku/folderu | "staged" dla git diff |

### Kontekst wymagany przed wywołaniem
Zewnętrzny system MUSI zapewnić:
1. `CLAUDE.md` uzupełniony o stack technologiczny projektu docelowego
2. Dostęp do kodu źródłowego w katalogu roboczym
3. Skonfigurowane uprawnienia narzędzi w `.claude/settings.json`

---

## Wyjście (Output)

### Artefakty generowane w `docs/`

| Komenda | Artefakty wyjściowe |
|---------|---------------------|
| `/full-cycle` | `docs/architecture/ADR-XXX.md`, pliki kodu, testy, raporty audytów |
| `/audit` | `docs/audits/security-YYYY-MM-DD.md`, `performance-*`, `compliance-*`, `quality-*`, `executive-summary-*` |
| `/fix` | Zmienione pliki kodu, nowe pliki testów |
| `/review` | Raport w konsoli (tekst strukturalny) |

### Format executive summary (dla `/audit` i `/full-cycle`)

```markdown
## Wynik: [nazwa zadania]

### Status: GOTOWE / WYMAGA DECYZJI / ZABLOKOWANE

### Metryki
- Pokrycie testów: X%
- Znaleziska krytyczne: N
- Znaleziska wysokie: N
- Ocena jakości: A/B/C/D/F

### Wymagane działania
[lista blokerów lub "Brak"]

### Backlog
[lista rekomendacji]
```

---

## Przepływ danych między agentami

```
Orchestrator
    │
    ├─► /full-cycle
    │       │
    │       ├─► architect ──► docs/architecture/ADR-XXX.md
    │       │       ↓ (akceptacja)
    │       ├─► developer ──► src/ (kod produkcyjny)
    │       │       ↓
    │       ├─► tester ──► tests/ (testy), coverage report
    │       │       ↓ (testy zielone)
    │       └─► [parallel] auditor-security
    │                       auditor-performance  ──► docs/audits/
    │                       auditor-compliance
    │                       auditor-quality
    │                           ↓
    │                       executive-summary ──► docs/audits/executive-summary-*.md
    │
    └─► /audit
            └─► [parallel] 4 audytorzy ──► docs/audits/ + executive-summary
```

---

## Quality Gates — definicja bramek

| Bramka | Warunek przejścia | Akcja przy nieprzejściu |
|--------|-------------------|------------------------|
| ADR akceptacja | Użytkownik zatwierdza | Iteracja z Architektem (max 3x) |
| Testy zielone | 0 FAIL | Powrót do Developera (max 2x) |
| Coverage | ≥80% linii | Decyzja użytkownika |
| Security/Compliance CRITICAL | 0 znalezisk CRITICAL | Blokada — STATUS=BLOCKED_CRITICAL, naprawa wymagana |
| Security/Compliance HIGH | 0 znalezisk HIGH | STATUS=AWAITING_DECISION — decyzja użytkownika (naprawić teraz vs. ticket) |

---

## Kody statusów (dla orchestratorów)

| Status | Znaczenie | Następny krok |
|--------|-----------|---------------|
| `READY_TO_MERGE` | Wszystkie bramki przeszły | Merge / deploy |
| `AWAITING_DECISION` | HIGH issues wymagają decyzji | Ludzka decyzja |
| `BLOCKED_CRITICAL` | CRITICAL security/compliance | Naprawa przed kontynuacją |
| `ITERATION_LIMIT` | Przekroczono max iteracji | Ludzka interwencja |
| `ARCHITECTURAL_CHANGE_REQUIRED` | Bug wymaga zmian arch. | Użyj `/full-cycle` |

---

## Przykłady integracji

### GitHub Actions — automatyczny audyt przed PR merge

```yaml
name: Code Audit
on:
  pull_request:
    branches: [main]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run multi-dimensional audit
        run: claude --project . "/audit src/"

      - name: Read audit status from manifest
        id: audit_status
        run: |
          MANIFEST=$(ls -t docs/audits/manifest-*.json 2>/dev/null | head -1)
          if [ -z "$MANIFEST" ]; then
            echo "ERROR: No audit manifest found after run"
            exit 1
          fi
          STATUS=$(python3 -c "import json,sys; print(json.load(open('$MANIFEST'))['STATUS'])")
          CRITICAL=$(python3 -c "import json,sys; print(json.load(open('$MANIFEST'))['critical_count'])")
          echo "status=$STATUS" >> "$GITHUB_OUTPUT"
          echo "critical=$CRITICAL" >> "$GITHUB_OUTPUT"
          echo "manifest=$MANIFEST" >> "$GITHUB_OUTPUT"

      - name: Block on BLOCKED_CRITICAL
        if: steps.audit_status.outputs.status == 'BLOCKED_CRITICAL'
        run: |
          echo "Audit STATUS=BLOCKED_CRITICAL (${{ steps.audit_status.outputs.critical }} critical findings)"
          echo "Manifest: ${{ steps.audit_status.outputs.manifest }}"
          exit 1

      - name: Warn on AWAITING_DECISION
        if: steps.audit_status.outputs.status == 'AWAITING_DECISION'
        run: |
          echo "::warning::Audit STATUS=AWAITING_DECISION — HIGH findings require human decision before merge"
          echo "Manifest: ${{ steps.audit_status.outputs.manifest }}"
```

### Zewnętrzny orchestrator (Python pseudo-kod)

```python
import subprocess
import json

def run_full_cycle(project_path: str, feature_description: str) -> dict:
    result = subprocess.run(
        ["claude", "--project", project_path, f"/full-cycle {feature_description}"],
        capture_output=True,
        text=True
    )
    # Parsuj executive summary z docs/audits/
    return parse_executive_summary(project_path)

def parse_executive_summary(project_path: str) -> dict:
    # Czytaj najnowszy executive-summary-*.md
    # Zwróć status, metryki, blokery
    ...
```
