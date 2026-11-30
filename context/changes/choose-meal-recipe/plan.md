# Wybór potrawy i odczyt przepisu — plan implementacji

## Overview

Zalogowany użytkownik wybiera jedną z wygenerowanych propozycji i otrzymuje przepis po polsku, ze składnikami dostosowanymi do podanej liczby osób. Zmiana realizuje FR-005 i przygotowuje grunt pod osobną zmianę dotyczącą listy zakupów.

## Current State Analysis

Panel generuje do trzech propozycji; każda zawiera wyłącznie nazwę, szacunkowy koszt i czas. Nie ma wyboru potrawy ani danych przepisu. OpenRouter generuje kandydatów, a serwer sprawdza ich strukturę i deklarowane tagi; nie dowodzi to faktycznego składu dania. Plan S-02 wyraźnie wyłączył przepisy ze swojego zakresu.

## Desired End State

Po wybraniu propozycji rodzina widzi nazwę, liczbę osób, składniki z ilościami i jednostkami oraz kolejność przygotowania, z oznaczeniem generowania przez AI. Może wrócić do tych samych propozycji i wybrać inne danie; awaria nie usuwa wyników ani kryteriów. Przepis pozostaje czytelny na telefonie bez powiększania i przewijania w poziomie.

### Key Discoveries

- `src/pages/dashboard.astro:100-163` przechowuje kryteria i wyniki w stronie; propozycje są obecnie tylko tekstem.
- `src/lib/meal-proposals.ts:21-33,128-137` ogranicza wynik do nazwy, kosztu i czasu; identyfikator ani przepis nie istnieją.
- `src/lib/meal-proposal-request.ts:4-22` sprawdza sesję i Origin przed wywołaniem dostawcy; API nie jest chronione samym prefiksem middleware.
- `src/lib/openrouter.ts:50-105` używa serwerowego klucza, ścisłego schematu, limitu czasu i ogólnego błędu dostawcy.
- `context/foundation/roadmap.md:89-110` wskazuje ryzyko wiarygodności przepisu oraz odrębny zakres listy zakupów.

## What We're NOT Doing

- Lista zakupów, zaznaczanie brakujących składników, kopiowanie i udostępnianie: S-04.
- Katalog zweryfikowanych przepisów, ręczna weryfikacja kulinarna, gwarancja bezpieczeństwa, poprawności lub zgodności z kryteriami.
- Trwały zapis przepisu, historia, konta dodatkowe, offline i zmiana sposobu generowania propozycji.

## Implementation Approach

Po wyborze przeglądarka wysyła nazwę wybranej propozycji i zachowane kryteria do uwierzytelnionej operacji serwerowej. Serwer waliduje wejście, prosi istniejącego dostawcę o kompletny przepis dla potrawy, liczby osób i kryteriów oraz waliduje odpowiedź przed przekazaniem jej do panelu. Prośba o zachowanie kryteriów ogranicza ryzyko niespójności, lecz odpowiedź AI nie jest niezależnie weryfikowana. Nazwa i kryteria z klienta są niezaufanym wejściem, a nie dowodem, że potrawa rzeczywiście została wcześniej zaproponowana; nie ma potrzeby wprowadzać dla tego przepływu magazynu sesyjnego ani podpisywania propozycji. W interfejsie treści są renderowane jako tekst, nie HTML.

## Phase 1: Kontrakt i generowanie przepisu

### Overview

Dodać ograniczony kontrakt danych oraz bezpieczne, testowalne generowanie przepisu dla wybranej potrawy.

### Changes Required:

#### 1. Model i walidacja przepisu

**File**: `src/lib/meal-recipe.ts` (nowy)

**Intent**: Zdefiniować kompletny przepis i odrzucać niepoprawne wejście oraz niekompletne odpowiedzi dostawcy.

**Contract**: Żądanie zawiera dokładnie jedno pole `name`: tekst po trimowaniu długości 1–120 znaków, oraz kryteria walidowane przez istniejący `parseCriteria`, w tym liczbę osób 1–20. API zwraca `{ recipe: { name, people, ingredients: [{ name, quantity, unit }], steps: string[] } }`. Model zwraca wyłącznie `{ ingredients, steps }`; nazwę potrawy i liczbę osób serwer dodaje z walidowanego żądania. Lista składników ma 1–40 elementów, a uporządkowana lista kroków 1–30. Teksty po trimowaniu mają długość: nazwa składnika 1–120 znaków, `quantity` i `unit` po 1–40, pojedynczy krok 1–1000; długość jest liczona jak JavaScript `String.length`. Ilość i jednostka są tekstem, także dla wartości „do smaku”, ale nie mogą być puste. JSON Schema ogranicza długości i liczności do tych samych wartości; walidator aplikacji dodatkowo stosuje trimowanie przed kontrolą długości. Odrzuć nadmiarowe i błędne pola odpowiedzi, także wewnątrz składników.

#### 2. Integracja OpenRouter

**File**: `src/lib/openrouter.ts`

**Intent**: Wygenerować kompletny przepis bez ujawniania klucza, zachowując istniejący wzorzec dostawcy.

**Contract**: Serwerowe generowanie używa skonfigurowanego modelu, ścisłego JSON Schema, ograniczenia czasu i walidacji odpowiedzi po stronie aplikacji. Polecenie modelu wymaga przepisu po polsku dla podanej nazwy, liczby osób i wybranych kryteriów; nie twierdzi, że treść została sprawdzona. Błędy sieci, odmowa, ucięcie, niepoprawny JSON i niepoprawny przepis mapują się na ogólną niedostępność bez ujawniania danych dostawcy.

#### 3. Operacja serwerowa

**File**: `src/lib/meal-recipe-request.ts` i `src/pages/api/meal-recipe.ts` (nowe)

**Intent**: Udostępnić panelowi generowanie przepisu zgodnie z konwencją istniejącego API.

**Contract**: `POST /api/meal-recipe` przyjmuje `FormData` z jednym polem `name` oraz polami istniejących kryteriów. Przed generowaniem sprawdza sesję i dokładną zgodność Origin; 401 oznacza brak sesji, 400 niepoprawne żądanie lub Origin, 503 błąd dostawcy. Poprawna odpowiedź 200 ma kształt `{ recipe: ... }`. Nie zaufaj polom klienta jako autoryzacji lub instrukcjom dla modelu; nie wywołuj dostawcy dla niepoprawnych żądań.

#### 4. Testy kontraktu

**File**: `tests/meal-recipe.test.mjs` (nowy), `tests/openrouter.test.mjs`

**Intent**: Sprawdzić zachowanie API i dostawcy na deterministycznych odpowiedziach bez prawdziwych sekretów.

**Contract**: Testy obejmują poprawny przepis, liczbę osób i kryteria przekazane dostawcy, puste lub nadmiarowe pola, przekroczone limity, brak sesji, obcy Origin, błędne wejście, uszkodzoną lub uciętą odpowiedź, odmowę, błąd i timeout; błędne żądania nie uruchamiają dostawcy.

Dla każdego limitu tekstu i liczności list sprawdź akceptację dolnej i górnej granicy oraz odrzucenie wartości poza zakresem; uwzględnij tekst zawierający wyłącznie białe znaki. Potwierdź zgodność limitów JSON Schema i walidatora oraz pochodzenie `name` i `people` z żądania.

### Success Criteria:

#### Automated Verification:

- Testy kontraktu i istniejącego dostawcy przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.

#### Manual Verification:

- Kontrolowana odpowiedź dostawcy dla wybranej potrawy daje przepis z ilościami dla wskazanej liczby osób, bez ujawniania klucza lub szczegółów błędu.

## Phase 2: Wybór i widok przepisu

### Overview

Dodać dostępny wybór propozycji i widok przepisu, zachowując wyniki i kryteria przy powrocie.

### Changes Required:

#### 1. Interfejs panelu

**File**: `src/pages/dashboard.astro`

**Intent**: Umożliwić wybór dania i czytelny odczyt składników i przygotowania na telefonie.

**Contract**: Każda propozycja ma nazwany przycisk wyboru. Po wyborze pokaż stan ładowania, zablokuj równoległy wybór i prześlij nazwę oraz dokładne kryteria, dla których powstały wyniki. Po sukcesie pokaż nazwę, liczbę osób, składniki z ilościami i jednostkami, numerowane kroki i oznaczenie „Przepis wygenerowany przez AI — sprawdź jego treść”. Wszystkie dane dostawcy wstawiaj jako tekst. Powrót zachowuje tę samą listę propozycji; powrót do kryteriów zachowuje ich wartości. Błąd pozwala ponowić próbę lub wrócić; wygaśnięcie sesji sygnalizuje konieczność ponownego logowania. Po zmianie widoku przenieś fokus na jego nagłówek; treść i elementy sterujące pozostają dostępne klawiaturą i na wąskim ekranie. Nie dopuść do zastąpienia bieżącego widoku odpowiedzią nieaktualnego żądania.

#### 2. Instrukcja użytkowania

**File**: `README.md`

**Intent**: Opisać dostępny przepływ i ograniczenia wiarygodności treści generowanej przez AI.

**Contract**: Zaktualizuj sekcję dostawcy propozycji o wybór przepisu, informację o braku weryfikacji treści i odpowiednie polecenia testowe; nie umieszczaj sekretów.

### Success Criteria:

#### Automated Verification:

- Testy propozycji, przepisu i dostawcy przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.

#### Manual Verification:

- Na telefonie wybór każdej dostępnej propozycji pokazuje jej przepis i oznaczenie AI; składniki i kroki są czytelne bez powiększania i przewijania w poziomie.
- Powrót do propozycji i kryteriów zachowuje odpowiedni stan, a błędy i wygaśnięcie sesji są zrozumiałe; fokus działa klawiaturą.

## Phase 3: Weryfikacja przepływu

### Overview

Zweryfikować pełny przepływ oraz odporność widoku na błędy i nieaktualne odpowiedzi.

### Changes Required:

#### 1. Weryfikacja przepływu

**File**: `tests/meal-recipe.test.mjs`, `tests/openrouter.test.mjs`, `src/pages/dashboard.astro`

**Intent**: Potwierdzić działanie kontraktu oraz zachowanie rzeczywistej strony od kryteriów do przepisu.

**Contract**: Kontroluj odpowiedzi API przez przechwytywanie żądań w narzędziu przeglądarkowym, np. Playwright `page.route`, bez dodawania trybu mockowania ani przełączników testowych do aplikacji produkcyjnej. Dla deterministycznego przebiegu przechwyć również `/api/meal-proposals` i zwróć znane propozycje. Dla `/api/meal-recipe` sprawdź przesłaną nazwę i pierwotne kryteria, następnie zwróć fixture 200 z przepisem. Osobno zwróć 503 i sprawdź zachowanie propozycji oraz udane ponowienie z odpowiedzią 200; dla 401 sprawdź komunikat o ponownym logowaniu. W scenariuszu nieaktualnej odpowiedzi przytrzymaj odpowiedź przepisu A, wróć do propozycji lub kryteriów, następnie zwolnij odpowiedź i potwierdź, że bieżący widok oraz zachowany stan nie zostały zastąpione. Jednostkowe testy dostawcy nadal używają kontrolowanego `fetch`; przechwytywanie API sprawdza UI, nie integrację OpenRouter. Osobny manualny smoke z rzeczywistym kluczem sprawdza przykładową kompletność przepisu jako ocenę, nie gwarancję jakości.

### Success Criteria:

#### Automated Verification:

- Testy kontraktu i regresji przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.

#### Manual Verification:

- W przeglądarce na szerokości telefonu przejdź od kryteriów przez propozycję do przepisu i z powrotem; sprawdź długie nazwy, dostępność fokusu oraz brak przewijania poziomego.
- Z kontrolowanym dostawcą sprawdź błąd, ponowienie i opóźnioną odpowiedź po opuszczeniu widoku; z rzeczywistym kluczem sprawdź przykładową kompletność przepisu.

## Testing Strategy

### Unit Tests

Walidacja granic żądania i odpowiedzi, autoryzacja, Origin, mapowanie błędów, struktura wywołania, odmowa oraz timeout z kontrolowanym `fetch`.

### Integration Tests

Przejście od rzeczywistych kryteriów do wybranego przepisu, także przy błędzie usługi i opóźnionej odpowiedzi; nie używać produkcyjnych sekretów w CI.

### Manual Testing Steps

1. Zaloguj się, ustaw liczbę osób i kryteria, wygeneruj propozycje oraz wybierz danie.
2. Sprawdź nazwę, liczbę osób, składniki, kroki, oznaczenie AI i zachowanie na telefonie.
3. Wróć do propozycji i kryteriów, a następnie sprawdź stany błędu i nieaktualną odpowiedź.

## Performance Considerations

Generowanie następuje dopiero po wyborze jednego dania, nie dla każdej propozycji. Jedno aktywne żądanie i limit czasu ograniczają zbędne wywołania; model może być wolny lub niedostępny.

## Migration Notes

Brak migracji danych i trwałego magazynu. Istniejące propozycje pozostają w dotychczasowym formacie; odświeżenie strony usuwa stan widoku.

## References

- `context/foundation/prd.md` — FR-005 i wymagania mobilne.
- `context/foundation/roadmap.md:89-110` — S-03 i S-04.
- `context/archive/2026-11-28-matching-meal-proposals/plan-brief.md` — wcześniejsze decyzje o OpenRouter i ograniczeniach tagów.
- `src/lib/meal-proposal-request.ts:4-22`, `src/lib/openrouter.ts:50-105`, `src/pages/dashboard.astro:100-163` — istniejące wzorce.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Kontrakt i generowanie przepisu

#### Automated

- [x] 1.1 Testy kontraktu i istniejącego dostawcy przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`. — 1991d3c25a

#### Manual

- [x] 1.2 Kontrolowana odpowiedź dostawcy dla wybranej potrawy daje przepis z ilościami dla wskazanej liczby osób, bez ujawniania klucza lub szczegółów błędu. — 1991d3c25a

### Phase 2: Wybór i widok przepisu

#### Automated

- [x] 2.1 Testy propozycji, przepisu i dostawcy przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`. — 67ddde62df

#### Manual

- [x] 2.2 Na telefonie wybór każdej dostępnej propozycji pokazuje jej przepis i oznaczenie AI; składniki i kroki są czytelne bez powiększania i przewijania w poziomie. — 67ddde62df
- [x] 2.3 Powrót do propozycji i kryteriów zachowuje odpowiedni stan, a błędy i wygaśnięcie sesji są zrozumiałe; fokus działa klawiaturą. — 67ddde62df

### Phase 3: Weryfikacja przepływu

#### Automated

- [x] 3.1 Testy kontraktu i regresji przechodzą: `node --test tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`. — a7fe403296

#### Manual

- [x] 3.2 W przeglądarce na szerokości telefonu przejdź od kryteriów przez propozycję do przepisu i z powrotem; sprawdź długie nazwy, dostępność fokusu oraz brak przewijania poziomego. — a7fe403296
- [x] 3.3 Z kontrolowanym dostawcą sprawdź błąd, ponowienie i opóźnioną odpowiedź po opuszczeniu widoku; z rzeczywistym kluczem sprawdź przykładową kompletność przepisu. — a7fe403296
