# ADR-{NNN}: [Tytuł decyzji]

Data: YYYY-MM-DD  
Status: Proposed | Accepted | Deprecated | Superseded by ADR-{NNN}

---

## Kontekst

[Opisz problem biznesowy lub techniczny do rozwiązania. Co się dzieje, dlaczego potrzebna decyzja?]

---

## Rozważane opcje

### Opcja 1: [Nazwa]
**Opis:** [Krótki opis]  
**Zalety:** [lista]  
**Wady:** [lista]  
**Koszt implementacji:** S / M / L

### Opcja 2: [Nazwa]
**Opis:** [Krótki opis]  
**Zalety:** [lista]  
**Wady:** [lista]  
**Koszt implementacji:** S / M / L

### Opcja 3: [Nazwa] *(opcjonalnie)*
**Opis:** [Krótki opis]  
**Zalety:** [lista]  
**Wady:** [lista]  
**Koszt implementacji:** S / M / L

---

## Decyzja

Wybieramy **Opcję N** ponieważ [uzasadnienie w 1-3 zdaniach].

---

## Konsekwencje

**Pozytywne:**
- [lista]

**Negatywne / Ryzyka:**
- [lista]

**Założenia:**
- [lista — co musi być prawdą żeby decyzja była słuszna]

---

## Diagram C4

```mermaid
C4Container
    title [Tytuł diagramu]

    Person(user, "Użytkownik", "Opis")
    Container(app, "Aplikacja", "Tech", "Opis")
    ContainerDb(db, "Baza danych", "PostgreSQL", "Opis")

    Rel(user, app, "Używa", "HTTPS")
    Rel(app, db, "Czyta/zapisuje", "SQL")
```

---

## Interfejsy

### API Endpoints
```
POST /[endpoint]
  Body: { [schema] }
  Response: { [schema] }
```

### Eventy (jeśli dotyczy)
```
[NazwaEventu]: { [schema] }
```

### Schematy danych
```typescript
interface [NazwaTypu] {
  [pole]: [typ]
}
```

---

*Szablon: użyj `/full-cycle` lub agenta `architect` żeby wypełnić automatycznie.*
