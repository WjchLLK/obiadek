<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Czytelne oczekiwanie na wynik

- **Plan**: context/changes/clear-generation-wait/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2
- **Date**: 2027-01-01
- **Verdict**: NEEDS ATTENTION
- **Findings**: 0 critical, 2 warnings, 2 observations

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

### F1 — Wskaźnik propozycji może znaleźć się poza ekranem telefonu

- **Severity**: ⚠️ WARNING
- **Impact**: 🔎 MEDIUM — warto się zatrzymać; sposób pokazania stanu musi zachować użyteczny fokus i układ na telefonie.
- **Dimension**: Safety & Quality
- **Location**: src/pages/dashboard.astro:175
- **Detail**: Komunikat i garnek są umieszczone za całym formularzem, w tym za przyciskiem „Zacznij od nowa” (src/pages/dashboard.astro:160–176). Obsługa wysłania jedynie odsłania wskaźnik (src/pages/dashboard.astro:539–542), nie przewija do niego widoku. [INFERENCE] Przy przycisku wysłania umieszczonym na dolnej krawędzi małego ekranu oba elementy mogą być poza widocznym obszarem, a animacja może skończyć się, zanim użytkownik je zobaczy. Użytkownik potwierdził ręczne kontrole; ten konkretny scenariusz położenia przewinięcia nie był niezależnie obserwowany w tym przeglądzie.
- **Fix**: Zapewnić widoczność komunikatu i wskaźnika po rozpoczęciu oczekiwania bez niepotrzebnego przejmowania fokusu i sprawdzić to na telefonie.
  - Strength: Oczekiwanie pozostaje zauważalne również po wysłaniu z dolnej krawędzi ekranu.
  - Tradeoff: Przewijanie lub zmiana układu może wpływać na pozycję użytkownika i wymaga sprawdzenia klawiaturą oraz na małym ekranie.
  - Confidence: MED — kolejność DOM i brak przewijania są potwierdzone; rzeczywisty clipping zależy od viewportu i pozycji.
  - Blind spot: Brak obserwacji wskazanego położenia w przeglądarce lub na urządzeniu.
- **Decision**: FIXED — wspólny obszar komunikatu i animacji jest przewijany do widoku. Testy i ESLint przeszły. W zalogowanym Chrome przy emulacji 390 × 844 i kontrolowanej opóźnionej odpowiedzi zaobserwowano komunikat i garnek w obszarze viewportu. Nie sprawdzono na fizycznym telefonie.

### F2 — Dostępna nazwa dźwięku różni się od widocznej etykiety

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — szybka decyzja; poprawka jest oczywista i wąsko ograniczona zakresem.
- **Dimension**: Safety & Quality
- **Location**: src/pages/dashboard.astro:26
- **Detail**: `aria-label="Dźwięk zakończenia"` zastępuje dostępną nazwę z widocznego tekstu „Dźwięk: włączony” albo „Dźwięk: wyłączony”. Osoba sterująca głosem nazwą widocznego przycisku może nie odnaleźć kontrolki po tej nazwie; stan jest osobno dostępny przez `aria-pressed`.
- **Fix**: Ujednolicić widoczną i dostępną etykietę przycisku, zachowując `aria-pressed` dla stanu.
- **Decision**: FIXED — widoczna etykieta zawiera stałą dostępną nazwę; testy i ESLint przeszły. W zalogowanym Chrome przy emulacji 390 × 844 sprawdzono etykietę oraz zmianę `aria-pressed` i tekstu przy kliknięciu i użyciu spacji.

### F3 — Test awarii audio nie wyklucza fałszywego błędu

- **Severity**: OBSERVATION
- **Impact**: 🏃 LOW — szybka decyzja; poprawka jest oczywista i wąsko ograniczona zakresem.
- **Dimension**: Success Criteria
- **Location**: tests/dashboard-generation-wait.test.mjs:186
- **Detail**: Test awarii audio sprawdza widoczność wyników i przepisu, ale nie sprawdza komunikatów błędu ani przycisku ponowienia. Gdyby wyjątek odtwarzania przedostał się do obsługi błędu żądania po odsłonięciu wyniku, test mógłby przejść mimo równoczesnego pokazania błędu.
- **Fix**: Sprawdzić pusty komunikat propozycji i przepisu oraz ukryty przycisk ponowienia po błędzie audio.
- **Decision**: FIXED — test sprawdza oba komunikaty i przycisk ponowienia; 8 testów dashboardu oraz ESLint przeszły.

### F4 — Plan nadal wspomina sterowanie ruchem

- **Severity**: OBSERVATION
- **Impact**: 🏃 LOW — szybka decyzja; poprawka jest oczywista i wąsko ograniczona zakresem.
- **Dimension**: Plan Adherence
- **Location**: context/changes/clear-generation-wait/plan.md:94
- **Detail**: Kontrakt dokumentacji nadal wymaga opisu „sterowania dźwiękiem i ruchem”, chociaż po decyzji użytkownika pozostałe fragmenty planu wymagają automatycznego zatrzymania oraz systemowej redukcji ruchu, bez kontrolki sterowania ruchem. README opisuje aktualną implementację.
- **Fix**: W kontrakcie dokumentacji wymienić sterowanie dźwiękiem, automatyczne zatrzymanie animacji i systemową redukcję ruchu.
- **Decision**: FIXED — doprecyzowano kontrakt dokumentacji w planie.

## Weryfikacja

- `node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs` — PASS: 14 testów, 0 błędów.
- `npx eslint src/pages/dashboard.astro tests/dashboard-generation-wait.test.mjs` — PASS, kod wyjścia 0, bez komunikatów.
- Progress 7/7. Użytkownik potwierdził wykonanie kontroli ręcznych; nie obserwowano ich niezależnie podczas tego przeglądu. Testu czytnikiem ekranu nie potwierdzono — jego ręczne kryterium usunięto wcześniej na życzenie użytkownika.
- Zakres implementacji: commit 9c1d76610f, późniejsza dokumentacja 4c6266a i niezacommitowane poprawki tests/dashboard-generation-wait.test.mjs. Zmiany narzędziowe poza tą funkcją nie zostały potraktowane jako jej implementacja.
- Historia poprzedniego przeglądu: brak kontrolki ruchu pominięto, a następnie użytkownik usunął jej wymóg z planu. Poprzednie ustalenia o komunikatach i widoczności wyników przy awarii audio zostały naprawione w niezacommitowanych testach. Ocena obecna dotyczy zmienionego planu i nie uznaje braku kontrolki za błąd.
- Dodatkowa weryfikacja w Chrome po zalogowaniu użytkownika: emulacja 390 × 844, opóźniona kontrolowana odpowiedź propozycji, komunikat i garnek w viewportcie, widoczny wynik, przełączanie dźwięku kliknięciem i spacją, powrót do kryteriów; brak poziomego przepełnienia w widoku wyniku. Użytkownik potwierdził, że słyszał odtwarzany dźwięk podczas testu w Chrome. Nie wykonano podczas tego testu weryfikacji na fizycznym Androidzie.
