<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Wybór potrawy i odczyt przepisu

- **Plan**: context/changes/choose-meal-recipe/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2, 3
- **Date**: 2026-11-30
- **Verdict**: NEEDS ATTENTION
- **Findings**: 0 critical, 3 warnings, 0 observations

## Verdicts

| Dimension | Verdict |
|-----------|---------|
| Plan Adherence | WARNING |
| Scope Discipline | PASS |
| Safety & Quality | WARNING |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | WARNING |

## Findings

### F1 — Nowe wyszukiwanie może nadpisać aktywny widok przepisu

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — warto się zatrzymać; nietrywialna zmiana wymaga rozważenia.
- **Dimension**: Safety & Quality
- **Location**: src/pages/dashboard.astro:252-275, src/pages/dashboard.astro:318-325
- **Detail**: Podczas wyszukiwania blokowane są pola i submit, ale nie przycisk poprzednich wyników. Użytkownik może otworzyć poprzednie propozycje i wybrać przepis, a późniejsza odpowiedź wyszukiwania nadpisze listę i `savedCriteria` oraz przełączy widok wyników. Ponowienie przepisu może połączyć wcześniejszą nazwę z nowymi kryteriami. To narusza wymóg zachowania pierwotnych kryteriów i ochrony bieżącego widoku przed nieaktualną odpowiedzią.
- **Fix**: Zablokuj powrót do poprzednich wyników na czas wyszukiwania albo unieważnij żądanie wyszukiwania przy opuszczeniu formularza.
  - Strength: Zapobiega jednoczesnemu działaniu obu przepływów i mieszaniu stanu.
  - Tradeoff: Blokada ogranicza nawigację podczas oczekiwania; anulowanie wymaga obsługi stanu żądania.
  - Confidence: HIGH — obie ścieżki niezależnie modyfikują wspólny stan panelu.
  - Blind spot: Nie wykonano interaktywnej reprodukcji w przeglądarce.
- **Decision**: FIXED — przycisk poprzednich wyników jest wyłączony podczas wyszukiwania.

### F2 — Powrót do zapisanych propozycji zależy od sieci

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — warto się zatrzymać; nietrywialna zmiana wymaga rozważenia.
- **Dimension**: Plan Adherence
- **Location**: src/pages/dashboard.astro:329-348
- **Detail**: Powrót czeka na `/api/auth/session`. Błąd sieci lub odpowiedź 5xx pozostawia użytkownika w widoku przepisu, mimo że lista propozycji jest zachowana lokalnie. Dotyczy to również powrotu po błędzie generowania, który plan wymaga umożliwić.
- **Fix**: Umożliwiaj powrót do zachowanych propozycji także przy niedostępnej kontroli sesji, zachowując obsługę potwierdzonego 401.
  - Strength: Przywraca dostęp do lokalnego stanu po awarii sieci.
  - Tradeoff: Przy braku odpowiedzi sesja pozostaje niezweryfikowana aż do następnego żądania chronionego API.
  - Confidence: HIGH — `catch` nie przełącza widoku.
  - Blind spot: Nie wykonano interaktywnej reprodukcji w przeglądarce.
- **Decision**: FIXED — przy błędzie kontroli sesji powrót pokazuje zapisane propozycje; 401 nadal wymaga zalogowania.

### F3 — Brak utrwalonych dowodów ręcznej weryfikacji

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — warto się zatrzymać; nietrywialna zmiana wymaga rozważenia.
- **Dimension**: Success Criteria
- **Location**: context/changes/choose-meal-recipe/plan.md:188-212
- **Detail**: Wszystkie ręczne kryteria oznaczono jako wykonane, ale w zakresie commitów i katalogu zmiany nie znaleziono wyników weryfikacji przeglądarkowej, scenariuszy kontrolowanego API ani potwierdzenia smoke z rzeczywistym kluczem. Same SHA i kod nie dowodzą wykonania tych czynności. To brak obserwowalnych dowodów, a nie dowód, że czynności nie wykonano.
- **Fix**: Udokumentuj istniejące wyniki albo wykonaj i zapisz brakujące scenariusze faz 1–3, w tym kontrolowane odpowiedzi i osobny smoke z rzeczywistym kluczem.
  - Strength: Pozwala zweryfikować odhaczone kryteria bez przypuszczeń.
  - Tradeoff: Smoke wymaga działającego konta i klucza; ocena przepisu pozostaje subiektywna.
  - Confidence: HIGH — przejrzane artefakty zawierają tylko odhaczenia i SHA.
  - Blind spot: Dowody mogą istnieć poza repozytorium.
- **Decision**: SKIPPED

## Verification

- `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs` — PASS: 13 testów, 0 błędów; wspólne polecenie dla faz 1–3.
- Po poprawkach F1 i F2: `npx eslint src/pages/dashboard.astro` — PASS; `node --test tests/meal-recipe.test.mjs tests/meal-proposals.test.mjs` — PASS: 9 testów. Testy te nie sprawdzają interakcji panelu. Widok `/dashboard` przekierował do logowania, więc zmian UI nie zweryfikowano wizualnie.
- Weryfikacji manualnej w przeglądarce ani smoke z rzeczywistym kluczem nie wykonywano podczas przeglądu.
- Zakres zmian: commity `1991d3c^..a7fe403`; pozostałe zmiany w katalogu roboczym potraktowano jako niezwiązane. Dodatkowy endpoint `src/pages/api/auth/session.ts` jest powiązany z obsługą sesji; jego użycie omówiono w F2.
