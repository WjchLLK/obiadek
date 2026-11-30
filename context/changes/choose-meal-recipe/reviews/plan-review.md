<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Wybór potrawy i odczyt przepisu

- **Plan**: context/changes/choose-meal-recipe/plan.md
- **Mode**: Deep
- **Date**: 2026-11-30
- **Verdict**: SOUND
- **Initial verdict**: REVISE
- **Findings**: 0 critical, 2 warnings, 0 observations; oba ustalenia FIXED

## Verdicts

| Dimension | Verdict |
|-----------|---------|
| End-State Alignment | PASS |
| Lean Execution | PASS |
| Architectural Fitness | PASS |
| Blind Spots | PASS |
| Plan Completeness | PASS |

Werdykty uwzględniają poprawki zatwierdzone podczas triage. Początkowo Blind Spots i Plan Completeness miały WARNING.

## Grounding

Grounding: 7/7 istniejących ścieżek ✓, 3/3 symboli ✓, brief↔plan ✓. Cztery nowe pliki są jawnie oznaczone. Progress: 3/3 faz i 8/8 kryteriów zgodnych.

Sprawdzone istniejące ścieżki: `src/lib/openrouter.ts`, `src/pages/dashboard.astro`, `README.md`, `tests/openrouter.test.mjs`, `tests/meal-proposals.test.mjs`, `src/lib/meal-proposals.ts`, `src/lib/meal-proposal-request.ts`. Potwierdzono `parseCriteria`, `generateProposals` i `handleMealProposalRequest` oraz powiązania dostawcy z endpointem. LSP był niedostępny; wywołania sprawdzono wyszukiwaniem tekstowym. Nie uruchamiano testów aplikacji w ramach przeglądu.

## Findings

### F1 — Kontrakt przepisu pozostawia limity do odgadnięcia

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — szybka decyzja; poprawka jest oczywista i wąska
- **Dimension**: Plan Completeness
- **Location**: Phase 1 — Model i walidacja przepisu; pierwotna linia 47
- **Detail**: „Jawne rozsądne limity długości” nie określały maksymalnej liczby składników, kroków ani długości ich pól. Jednocześnie pierwotna linia 71 wymagała testowania przekroczeń tych limitów. Implementator musiałby dopiero ustalić granice kontraktu API i uzgodnić je ze schematem dostawcy.
- **Fix**: Dopisać konkretny kształt odpowiedzi i wartości limitów dla nazw, ilości, jednostek, składników oraz kroków; wymagać zgodności walidatora, JSON Schema i testów granicznych.
- **Decision**: FIXED — zatwierdzono i zastosowano poprawkę w Phase 1. API zwraca `recipe` z `name`, `people`, `ingredients` i `steps`; model zwraca tylko składniki i kroki. Ustalono 1–40 składników, 1–30 kroków oraz limity tekstów 120/40/1000 znaków. Dodano wymaganie testowania granic, białych znaków oraz pochodzenia nazwy i liczby osób z żądania.

### F2 — Brakuje sposobu kontrolowania odpowiedzi w przeglądarce

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — szybka decyzja; poprawka jest oczywista i wąska
- **Dimension**: Blind Spots
- **Location**: Phase 3 — Weryfikacja przepływu; pierwotne linie 132–143
- **Detail**: Plan wymagał sprawdzenia rzeczywistej strony przy błędzie i odpowiedzi nadchodzącej po opuszczeniu widoku, lecz nie wskazywał sposobu wywołania tych stanów. Kontrolowanie dostawcy odbywa się przez `config.fetch` w testach jednostkowych (`tests/openrouter.test.mjs:14–48`), a endpoint korzysta bezpośrednio z rzeczywistego dostawcy (`src/pages/api/meal-proposals.ts:6–9`). Testy jednostkowe nie sterują żądaniami dashboardu ani nie sprawdzają jego stanu.
- **Fix**: Określić przechwytywanie żądań API w przeglądarce i kontrolowane odpowiedzi 200/401/503. Dla wyścigu przytrzymać odpowiedź, opuścić widok, zwolnić ją i sprawdzić zachowanie bieżącego widoku. Bez dodawania produkcyjnego trybu mockowania.
- **Decision**: FIXED — zatwierdzono i zastosowano poprawkę w Phase 3. Opisano przechwytywanie obu endpointów w narzędziu przeglądarkowym, sprawdzanie nazwy i pierwotnych kryteriów, błąd 503 z ponowieniem, odpowiedź 401 oraz opóźnioną odpowiedź po opuszczeniu widoku. Oddzielono dowód zachowania UI od testów dostawcy i manualnego smoke z rzeczywistym kluczem.

## Triage summary

- **Fixed**: F1, F2
- **Skipped**: brak
- **Accepted**: brak
- **Dismissed**: brak
- **Verdict after fixes**: REVISE → SOUND
