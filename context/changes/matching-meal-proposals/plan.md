# Pasujące propozycje obiadu — plan implementacji

## Overview

Umożliwić zalogowanej rodzinie podanie liczby osób i opcjonalnych kryteriów oraz otrzymanie maksymalnie trzech propozycji obiadu wygenerowanych przez model OpenRouter. Ta zmiana kończy się na propozycjach; przepis i lista zakupów należą do S-03 i S-04.

## Current State Analysis

- `src/pages/dashboard.astro:7` zawiera tylko przykładowy panel, a `src/middleware.ts` chroni `/dashboard`.
- `src/lib/supabase.ts` tworzy serwerowego klienta uwierzytelniania; nie ma katalogu potraw ani migracji domenowych.
- `astro.config.mjs:17` deklaruje serwerowe sekrety Supabase; środowisko działa w Cloudflare Workers.
- PRD wymaga AND między kategoriami, OR w temperaturze i obróbce, do trzech wyników oraz zaokrąglenia kosztu w górę do 5 zł. `context/foundation/shape-notes.md:122` przewiduje szacowanie kosztu przez LLM.

## Desired End State

Zalogowany użytkownik na telefonie wybiera liczbę osób i kryteria, a następnie widzi maksymalnie trzy różne nazwy dań, orientacyjny koszt całkowity i czas. Może wrócić do formularza z zachowanymi wartościami. Brak propozycji w odpowiedzi modelu i błąd usługi są odróżnione; brak propozycji nie jest dowodem, że pasujące dania nie istnieją.

### Key Discoveries:

- `context/foundation/prd.md:63` określa sześć kategorii i ich krotności.
- `context/foundation/prd.md:84` definiuje dopasowanie oraz przykłady zaokrągleń.
- OpenRouter obsługuje structured outputs tylko na zgodnych endpointach; nawet tryb strict nie zastępuje lokalnej walidacji. Użyć `provider.require_parameters: true`.
- Wybór użytkownika: OpenRouter generuje dania i całkowity koszt dla liczby osób; aplikacja losuje spośród otrzymanych poprawnych kandydatów.

## What We're NOT Doing

- Przepis, wybór dania, składniki i lista zakupów: S-03/S-04.
- Katalog potraw, migracje bazy, historia lub ranking preferencji.
- Gwarancja kompletności zbioru potraw, poprawności kulinarnej i aktualności cen LLM; brak dostępu do bieżących cen.
- Płatne wyszukiwanie internetowe, konta dostawców inne niż OpenRouter ani dostęp do klucza z przeglądarki.

## Implementation Approach

Serwerowy formularz na chronionym `/dashboard` przekazuje walidowane wartości do serwerowej operacji generowania. OpenRouter zwraca ograniczony zbiór kandydatów w schemacie JSON, zawierających nazwę, koszt w groszach, minuty oraz deklarowane tagi kategorii. Serwer sprawdza schemat, wartości, unikalność i zgodność tagów z kryteriami, losuje maksymalnie trzy kandydatury i zaokrągla koszt bez arytmetyki zmiennoprzecinkowej. Tagi są deklaracją modelu: walidacja nie dowodzi rzeczywistego składu dania. Brak lub niepoprawność odpowiedzi, odmowa, timeout i błąd dostawcy to błąd usługi, nie pusty wynik.

## Phase 1: Kontrakt kryteriów i integracja OpenRouter

### Overview

Zdefiniować wspólne słowniki, walidację, kontrakt modelu i bezpieczne serwerowe wywołanie, bez dodawania bazy.

### Changes Required:

#### 1. Dane wejściowe i wynik

**File**: `src/lib/meal-proposals.ts`

**Intent**: Zapewnić jedno źródło opcji formularza, walidację danych i deterministyczne reguły dopasowania oraz kosztu.

**Contract**: Liczba osób całkowita 1–20; opcjonalne pojedyncze wartości kuchni, mięsa, węglowodanów i rodzaju oraz zbiory temperatur i obróbek. Zapewnić polskie etykiety i stałe identyfikatory, w tym opcje bez mięsa oraz bez wybranego składnika węglowodanowego. Wiele wartości tylko dla temperatur i obróbek; nieznane wartości i duplikaty pól pojedynczych odrzucić. Kandydat zawiera niepustą nazwę, dodatni koszt całkowity w groszach, dodatni całkowity czas w minutach i tagi ze słowników. AND między aktywnymi kategoriami, OR w każdej wielowartościowej; wynik kosztu to `Math.ceil(grosze / 500) * 5` zł. Ograniczyć długości i liczby kandydatów; odrzucać niepoprawne wartości i usuwać duplikaty nazw.

Niepoprawny schemat lub wartości dowolnego kandydata unieważniają odpowiedź i powodują błąd usługi. Poprawnych kandydatów niespełniających kryteriów odfiltrować, a duplikaty nazw usunąć przed losowaniem. Oryginalna pusta tablica oznacza brak propozycji; niepusta tablica, z której po filtrowaniu nie pozostał żaden kandydat, powoduje błąd usługi. Pokryć te przypadki deterministycznymi testami fazy 1.

#### 2. Dostawca i konfiguracja

**Files**: `src/lib/openrouter.ts`, `astro.config.mjs`, `.env.example`, `README.md`

**Intent**: Generować kandydatów po stronie serwera i udokumentować niezbędną konfigurację lokalną i produkcyjną.

**Contract**: `OPENROUTER_API_KEY` jako opcjonalny serwerowy sekret w Astro, `OPENROUTER_MODEL` jako serwerowa konfiguracja z domyślnym `openai/gpt-4o`; endpoint `https://openrouter.ai/api/v1/chat/completions`, strict JSON Schema i `provider.require_parameters: true`. Maksymalnie 10 kandydatów w odpowiedzi, limit tokenów i timeout; bez automatycznych ponowień. Nigdy nie logować klucza ani pełnej odpowiedzi. Niekompletna, odrzucona lub nieprawidłowa odpowiedź zwraca błąd; poprawna pusta tablica oznacza brak propozycji wygenerowanych przez model. Koszt i czas są jedynie szacunkami. Klucz i model skonfigurować w `.env` i `.dev.vars` lokalnie oraz jako sekrety/zmienne Cloudflare; nie umieszczać rzeczywistych sekretów w repozytorium.

#### 3. Testy fazy

**Files**: `tests/meal-proposals.test.mjs`, `tests/openrouter.test.mjs`

**Contract**: Utworzyć testy logiki kryteriów i kosztu oraz integracji OpenRouter z kontrolowaną odpowiedzią HTTP, wymagane przez kryteria tej fazy.

### Success Criteria:

#### Automated Verification:

- Testy kontraktu kryteriów i kosztu przechodzą: `node --test tests/meal-proposals.test.mjs`.
- Testy integracji OpenRouter z kontrolowaną odpowiedzią HTTP przechodzą: `node --test tests/openrouter.test.mjs`.

#### Manual Verification:

- Przegląd konfiguracji potwierdza, że klucz jest wyłącznie serwerowy i nie występuje w przykładach ani logach.

**Implementation Note**: Po weryfikacji automatycznej wstrzymać przejście do kolejnej fazy do ręcznego potwierdzenia.

## Phase 2: Formularz i wyniki na chronionym panelu

### Overview

Udostępnić kompletny przepływ kryteriów i wyników na urządzeniu mobilnym.

### Changes Required:

#### 1. Formularz i operacja serwerowa

**Files**: `src/pages/dashboard.astro`, `src/pages/api/meal-proposals.ts`, `src/middleware.ts`

**Intent**: Umożliwić zalogowanemu użytkownikowi generowanie i ponowne wyszukiwanie bez utraty kryteriów.

**Contract**: POST `/api/meal-proposals` wymaga zweryfikowanej sesji i ochrony przed żądaniami cross-origin; odrzuca niepoprawne dane przed wywołaniem dostawcy. Formularz udostępnia wszystkie kategorie z fazy 1, pojedynczy lub wielokrotny wybór zgodnie z PRD, liczbę osób i dostępne etykiety. Zachować wartości przy błędzie, pustym wyniku i powrocie z wyników; nie umieszczać tajemnic ani pełnej odpowiedzi modelu w URL. Jasno odróżnić błąd walidacji, brak propozycji wygenerowanych przez model i niedostępność usługi; umożliwić zmianę kryteriów i ponowienie przez użytkownika. Nie ujawniać dostawcy ani danych diagnostycznych w błędach.

Dashboard obsługuje wysłanie formularza przez `fetch` do POST `/api/meal-proposals` i zachowuje wartości w stanie strony, także podczas wyświetlania wyników i powrotu do formularza. Żądanie przekazuje pola formularza jako `FormData`; odpowiedź JSON zawiera przy sukcesie `proposals` (tablica, także pusta), a przy błędzie kod `validation_error`, `unauthorized` lub `service_unavailable` bez szczegółów dostawcy. Używać odpowiednio statusów 200, 400, 401 i 503. Podczas żądania pokazać stan ładowania i zablokować ponowne wysłanie; przy błędzie sieci pokazać komunikat niedostępności. Przepływ wymaga JavaScript.

#### 2. Prezentacja

**Files**: `src/pages/dashboard.astro`, `src/layouts/Layout.astro`, `src/styles/global.css`

**Intent**: Przedstawić polskojęzyczny, dostępny formularz i wyniki na telefonie, zachowując wylogowanie.

**Contract**: Do trzech unikalnych wyników z nazwą, liczbą minut i całkowitym kosztem w zł jako szacunkiem; kolejność i wybór losowe spośród poprawnych kandydatów otrzymanych w danym żądaniu, bez obietnicy losowania ze wszystkich istniejących potraw. Widoczne etykiety, komunikaty i focus, obsługa klawiaturą, brak poziomego przewijania na telefonie, dokument o poprawnym języku polskim. Brak linków obiecujących nieistniejący przepis.

#### 3. Weryfikacja i dokumentacja

**Files**: `tests/meal-proposals.test.mjs`, `tests/openrouter.test.mjs`, `README.md`

**Intent**: Udokumentować konfigurację oraz chronić zachowania dostępne użytkownikowi.

**Contract**: Dodać deterministyczne testy odizolowane od zewnętrznego API: AND/OR, puste kryteria, błędne wartości, granice kosztów z PRD, limit i deduplikacja, nieautoryzowany POST, pusta odpowiedź, timeout/błąd i błędny JSON. Opisać uruchomienie testów i ręczny smoke test z prawdziwym kluczem; nie używać produkcyjnych sekretów w CI.

### Success Criteria:

#### Automated Verification:

- Testy logiki i integracji przechodzą: `node --test tests/meal-proposals.test.mjs tests/openrouter.test.mjs`.
- Sprawdzenie typów i lint przechodzą: `npx astro check` oraz `npm run lint`.

#### Manual Verification:

- Na zalogowanej sesji Android lub w widoku mobilnym formularz generuje do trzech propozycji, zachowuje kryteria przy powrocie i nie przewija się poziomo.
- Z prawdziwym OpenRouter sprawdzić poprawny wynik; brak propozycji i błąd usługi sprawdzić z kontrolowaną odpowiedzią. Jakość i ceny są jawnie orientacyjne.

**Implementation Note**: Po weryfikacji automatycznej wstrzymać zakończenie fazy do ręcznego potwierdzenia.

## Testing Strategy

Testy deterministyczne nie wysyłają żądań do OpenRouter; sztuczne odpowiedzi służą wyłącznie izolacji testów. Pokryć 9,99 → 10 zł, 10,00 → 10 zł, 10,01 → 15 zł i 12,50 → 15 zł, a także mieszane kategorie, niepoprawne tagi, błąd dostawcy i pustą tablicę. Smoke test z rzeczywistym modelem sprawdza integrację, ale nie dowodzi jakości wszystkich możliwych propozycji.

## Performance Considerations

Jedno ograniczone rozmiarem żądanie do LLM na świadome wyszukiwanie; timeout i brak automatycznych ponowień ograniczają opóźnienia i koszt. Nie przechowywać historii ani odpowiedzi między sesjami.

## Migration Notes

Brak migracji danych. Wdrożenie wymaga ustawienia klucza OpenRouter oraz ewentualnej zmiany modelu na dostępny dla konta, obsługujący structured outputs. Brak klucza powoduje czytelny błąd funkcji bez ujawnienia sekretu.

## References

- `context/foundation/roadmap.md` — S-02 i zależności.
- `context/foundation/prd.md` — FR-002–FR-004 i reguły dopasowania.
- `context/foundation/shape-notes.md` — pierwotne założenie LLM.
- `src/pages/dashboard.astro`, `src/middleware.ts`, `astro.config.mjs` — istniejące punkty integracji.
- https://openrouter.ai/docs/guides/features/structured-outputs — format i ograniczenia.
- https://openrouter.ai/docs/api/reference/overview — endpoint API.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Kontrakt kryteriów i integracja OpenRouter

#### Automated

- [x] 1.1 Testy kontraktu kryteriów i kosztu przechodzą: `node --test tests/meal-proposals.test.mjs`. — ad6c0ada17
- [x] 1.2 Testy integracji OpenRouter z kontrolowaną odpowiedzią HTTP przechodzą: `node --test tests/openrouter.test.mjs`. — ad6c0ada17

#### Manual

- [x] 1.3 Przegląd konfiguracji potwierdza, że klucz jest wyłącznie serwerowy i nie występuje w przykładach ani logach. — ad6c0ada17

### Phase 2: Formularz i wyniki na chronionym panelu

#### Automated

- [x] 2.1 Testy logiki i integracji przechodzą: `node --test tests/meal-proposals.test.mjs tests/openrouter.test.mjs`. — bf9875eb6f
- [x] 2.2 Sprawdzenie typów i lint przechodzą: `npx astro check` oraz `npm run lint`. — bf9875eb6f

#### Manual

- [x] 2.3 Na zalogowanej sesji Android lub w widoku mobilnym formularz generuje do trzech propozycji, zachowuje kryteria przy powrocie i nie przewija się poziomo. — bf9875eb6f
- [x] 2.4 Z prawdziwym OpenRouter sprawdzić poprawny wynik; brak propozycji i błąd usługi sprawdzić z kontrolowaną odpowiedzią. Jakość i ceny są jawnie orientacyjne. — bf9875eb6f
