# Lista brakujących zakupów — Implementation Plan

## Overview

Zrealizować S-04: użytkownik zaznacza brakujące składniki przepisu, tworzy listę zakupów i przekazuje ją jako tekst przez schowek lub systemowe udostępnianie. Zakres realizuje US-01, FR-006 i FR-007, kończąc funkcjonalny przepływ M-1 bez redesignu całej aplikacji.

## Current State Analysis

- Chroniony panel ma kolejne widoki kryteriów, propozycji i przepisu w jednej stronie Astro, bez routera klienckiego. Składniki są nieinteraktywnymi wierszami tekstu: `src/pages/dashboard.astro:110-138,213-245`.
- Każdy wybór propozycji generuje przepis ponownie; powrót zachowuje propozycje i kryteria. Żądania przepisu są anulowane i chronione przed spóźnioną odpowiedzią: `src/pages/dashboard.astro:186-259,295-364`.
- Typ `Recipe` zawiera nazwę, liczbę osób oraz składniki `name/quantity/unit`. Ilość i jednostka są tekstem, nie liczbą do przeliczenia: `src/lib/meal-recipe.ts:4-11`. Handler wiąże nazwę i liczbę osób z żądaniem: `src/lib/meal-recipe-request.ts:19-23`.
- Walidacja dopuszcza 1–40 składników, nazwę do 120 znaków i ilość/jednostkę po 40 znaków; wnętrze tekstu może zawierać białe znaki. Wszystkie treści pochodzące z przepisu muszą pozostać tekstem, nie HTML.
- Istnieją testy `node:test`, lecz brak automatyzacji interakcji panelu. `npm run smoke` sprawdza auth i wymaga lokalnego Supabase; nie jest testem listy zakupów.
- Wymagania i rozmowa ustalają brak trwałego zapisu i odłożenie globalnego layoutu, kolorów oraz typografii. Nie ma `frame.md`, `research.md`, `context/foundation/lessons.md` ani `docs/reference/contract-surfaces.md`; ten plan nie tworzy ich zastępczo.

## Desired End State

Po poprawnym pobraniu przepisu każdy składnik ma początkowo niezaznaczony checkbox z wygodnym polem dotykowym. Użytkownik zaznacza produkty, naciska „Utwórz listę zakupów” i przechodzi do osobnego kroku wewnątrz tego samego panelu. Widzi kompletny tekst, „Kopiuj listę”, warunkowo „Udostępnij” oraz „Wróć do przepisu”.

Brak zaznaczeń blokuje tworzenie listy i wyjaśnia, co należy zrobić. Powrót zachowuje dokładnie ten sam przepis i zaznaczenia, bez żądania generowania. Kolejne utworzenie listy uwzględnia aktualny wybór. Powrót do propozycji, rozpoczęcie nowego wyszukiwania, nowy wybór potrawy, wykrycie wygaśnięcia sesji i odświeżenie usuwają stan zakupów. Zachowanie propozycji i kryteriów z S-03 nie zmienia się.

Kopiowanie oraz udostępnianie przekazują identyczny tekst. Dla przepisu „Ryż z warzywami”, pięciu osób i wyłącznie zaznaczonego ryżu wynik jest dokładnie poniższy, bez końcowego znaku nowej linii:


```
Lista zakupów: Ryż z warzywami
Liczba osób: 5

- Ryż — 2 szklanki
```

Każdy produkt zajmuje jeden logiczny wiersz. Kolejność pochodzi z przepisu, nie z kolejności kliknięć. Ilości i jednostki nie są przeliczane; identyczne nazwy nie są scalane. Białe znaki wewnątrz każdego pola i nazwy potrawy normalizujemy do pojedynczej spacji, zachowując znaki, ułamki, przecinki i sens tekstu. Checkbox i eksport korzystają z tego samego formatowania wiersza.

### Key Discoveries:

- `src/pages/dashboard.astro:156-184` — lokalny stan i istniejące elementy DOM wystarczają; nie potrzeba nowej wyspy React.
- `src/pages/dashboard.astro:191-197,326-356` — listę trzeba włączyć w reset i wygaszenie sesji; dotychczasowe anulowanie żądania przepisu pozostaje.
- `src/lib/meal-recipe.ts:31-53` — do 40 pozycji, a ilości są nieprzezroczystym tekstem. To wyklucza bezpieczne sumowanie lub automatyczne skalowanie w S-04.
- Web Share i Clipboard wymagają bezpiecznego kontekstu; udostępnianie wymaga aktywacji użytkownika. Samo istnienie API nie gwarantuje powodzenia operacji.

## What We're NOT Doing

- Globalny redesign, nowa paleta, fonty, przebudowa innych ekranów ani dodanie S-05 do M-1.
- Trwały zapis, localStorage/sessionStorage, synchronizacja list między urządzeniami, historia ani offline.
- Lista dla wielu potraw, scalanie powtórzonych składników, przeliczanie jednostek i ilości, edycja treści lub zmiana liczby osób w przepisie.
- PDF, pliki do pobrania, publiczny link do listy, przesyłanie przepisu lub URL chronionego panelu.
- Nowe API, migracje bazy, zmiany OpenRouter, auth, CI lub dodanie frameworka E2E.
- Automatyczne kopiowanie w reakcji na błąd lub anulowanie udostępniania; wycofane `document.execCommand('copy')`.

## Implementation Approach

Rozszerzyć obecny widok Astro o wybór brakujących składników i czwarty widok, nadal wewnątrz `#meal-flow`. Zachować pobrany `Recipe` i zaznaczenia identyfikowane indeksem pozycji danego przepisu; nie utożsamiać pozycji o tej samej nazwie. Utworzyć mały moduł formatowania wykorzystywany przez widok przepisu i listy oraz testowany przez istniejący runner Node.

Tekst listy powstaje przy jej utworzeniu, z zaznaczeń i zapamiętanego przepisu, bez żądania sieciowego. Pole tylko do odczytu pokazuje pełny tekst z zawijaniem i umożliwia ręczne zaznaczenie. To samo źródło tekstu zasila podgląd, schowek i udostępnianie. Nie tworzyć osobnych formatów dla każdej akcji.

Operacje urządzenia podłączyć bezpośrednio do przycisków. Gdy API udostępniania jest niedostępne, przycisk pozostaje ukryty, a tekst i kopiowanie pozostają dostępne. Clipboard success dopiero po spełnieniu Promise; błąd lub brak API pokazuje instrukcję ręcznego skopiowania i ustawia fokus/zaznaczenie na polu tekstowym. Share success oznacza przekazanie do systemu, nie dostarczenie wiadomości odbiorcy. `AbortError` kończy się neutralnym komunikatem, bez sukcesu i bez utraty listy; inne błędy wskazują możliwość kopiowania.

## Critical Implementation Details

### Timing & lifecycle

`navigator.share({ text })` musi zostać wywołane w bezpośredniej obsłudze kliknięcia, bez poprzedzającego `await`, fetch ani próby zapisu do schowka. W czasie operacji blokujemy ponowne kopiowanie i udostępnianie, lecz nie nawigację. Zakończenie Promise aktualizuje tylko nadal aktywną listę tej samej operacji; po powrocie, zmianie potrawy lub wygaśnięciu sesji nie może pokazać komunikatu ani przenieść fokusu w nowym widoku.

## Phase 1: Wybór składników i lista zakupów

### Overview

Dostarczyć FR-006: wybrać brakujące produkty, zobaczyć listę i wrócić bez utraty przepisu lub zaznaczeń. Format tekstu i cykl życia stanowią kontrakt dla fazy 2.

### Changes Required:

#### 1. Formatowanie tekstu

**File**: `src/lib/shopping-list.ts` (nowy)

**Intent**: Ujednolicić opis składnika i zbudować listę wyłącznie z zaznaczonych pozycji, bez logiki dostawcy i zależności DOM.

**Contract**: Eksporty `formatIngredient(ingredient: Recipe['ingredients'][number]): string` i `formatShoppingList(recipe: Recipe, selectedIndices: ReadonlySet<number>): string`. Pierwszy zwraca „nazwa — ilość jednostka”; drugi nagłówek, liczbę osób, pusty wiersz i po jednym „- ” dla wybranych pozycji w kolejności przepisu. Normalizacja białych znaków dotyczy pól, nie separatorów formatu. Przy pustym wyborze zwraca pusty tekst; brak końcowej nowej linii. Nie modyfikuje przepisu ani zbioru.

#### 2. Interakcja, widok i cykl życia

**File**: `src/pages/dashboard.astro`

**Intent**: Zastąpić nieinteraktywne składniki etykietowanymi checkboxami i umożliwić przejście do listy, pozostając przy istniejących wzorcach DOM, przycisków i komunikatów.

**Contract**: Lista jest osobną sekcją `#shopping-list` z nagłówkiem `#shopping-list-heading`, polem tekstowym tylko do odczytu `#shopping-list-text` i akcją powrotu do przepisu. Pozycje składników identyfikujemy indeksem. Start bez zaznaczeń; akcja „Utwórz listę zakupów” nieaktywna przy pustym wyborze, z widoczną instrukcją. Pole tekstowe nie jest disabled. Powrót z listy niczego nie generuje, przywraca zaznaczenia i fokus na tytuł przepisu; wejście na listę przenosi fokus na jej nagłówek. Nowe pobranie przepisu, powrót do propozycji, nowy submit kryteriów i `expireSession()` czyszczą przepis/stany zakupowe oraz nowo dodane pola DOM; nie pokazujemy starej listy przy ładowaniu ani błędzie. Nie modyfikować wyników i kryteriów zachowywanych przez S-03.

#### 3. Testy brzegowe formatu

**File**: `tests/shopping-list.test.mjs` (nowy)

**Intent**: Wykrywać brakujące, pomylone i zduplikowane produkty oraz błędną treść, która trafiłaby do odbiorcy. Stosować `node:test` i import TS tak jak w istniejących testach.

**Contract**: Asercje dokładnej treści: pusty wybór; jedna wybrana pozycja; wybór klikany w innej kolejności niż przepis; wszystkie 40 pozycji; dwie pozycje o tej samej nazwie z różnymi ilościami, wybrane oddzielnie i razem; liczby osób 1 i 20; ułamki, polskie znaki i graniczne długości pól; wewnętrzne nowe linie/tabulatory normalizowane do jednego wiersza. Potwierdzić niemutowanie wejścia i zgodność etykiety z wierszem eksportu. Bez testów tekstu źródłowego i struktury DOM.

### Success Criteria:

#### Automated Verification:

- Testy formatu i regresji przepisu: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs`.
- Kontrola statyczna zmienionych źródeł: `npx eslint src/pages/dashboard.astro src/lib/shopping-list.ts`.

#### Manual Verification:

- W panelu: pusty wybór nie tworzy listy; jedna, kilka oraz wszystkie pozycje dają właściwy tekst; powrót zachowuje przepis i zaznaczenia, a kolejna lista uwzględnia zmiany.
- Na szerokości 360 px: 40 długich pozycji, znaki przypominające HTML i powtarzające się nazwy są czytelne i renderowane jako tekst, bez poziomego przewijania strony; etykiety mają co najmniej 44 px wysokości, działają dotykiem i klawiaturą, a fokus trafia do właściwego widoku.
- Powrót do propozycji, ponowny wybór także tej samej potrawy, nowe wyszukiwanie, odświeżenie oraz wykryte 401 usuwają stan zakupów; wolne/anulowane pobranie i błąd przepisu nie przywracają starej listy ani nie gubią zachowanych propozycji/kryteriów.

**Implementation Note**: Po weryfikacji automatycznej zatrzymać wykonanie do ręcznej akceptacji fazy. Stan wykonania zapisywać wyłącznie w Progress; nie zaznaczać ręcznych kryteriów na podstawie samych testów jednostkowych.

---

## Phase 2: Kopiowanie i udostępnianie

### Overview

Dostarczyć FR-007: przekazać identyczny tekst do schowka lub systemowego menu, z uczciwymi komunikatami i działającą ścieżką ręczną.

### Changes Required:

#### 1. Operacje urządzenia i komunikaty

**File**: `src/pages/dashboard.astro`

**Intent**: Pozwolić przekazać gotową listę bez opuszczania i ponownego generowania przepisu, również gdy przeglądarka odmawia dostępu do danej funkcji.

**Contract**: Akcje „Kopiuj listę” (`navigator.clipboard.writeText(text)`) oraz „Udostępnij” (`navigator.share({ text })`), tylko dla aktywnej niepustej listy. Bez `url` i bez zależności od `navigator.canShare` dla samego tekstu. Brak `navigator.share` ukrywa wyłącznie udostępnianie. Statusy w `role=status`/`aria-live=polite`: kopiowanie po sukcesie „Skopiowano listę”; błąd/brak schowka „Nie udało się skopiować automatycznie. Zaznacz tekst listy i skopiuj go ręcznie”; spełnione share „Przekazano listę do udostępnienia”; `AbortError` „Udostępnianie anulowano lub niedostępne”; inny błąd „Nie udało się udostępnić listy. Możesz ją skopiować”. Ponowne wejście/reset czyści status; pending blokuje obie akcje i jest unieważniany przy opuszczeniu widoku. Wynik nieaktualnej operacji nie odblokowuje przycisków nowszej operacji ani nie zmienia jej statusu/fokusu.

#### 2. Dokumentacja korzystania i weryfikacji

**File**: `README.md`, sekcja „Meal proposal and recipe provider”

**Intent**: Opisać użytkownikowi nowy fragment przepływu i ograniczenia urządzenia, bez dziennika implementacji.

**Contract**: Dopisać wybór brakujących składników, tworzenie listy, kopiowanie i systemowe udostępnianie, brak trwałego zapisu i reset, HTTPS/obsługę przeglądarki oraz ręczne kopiowanie przy odmowie schowka. Komendę deterministycznych testów rozszerzyć o `tests/shopping-list.test.mjs`; nie usuwać dotychczasowych testów. Uzupełnić instrukcję ręcznej próby na Androidzie 15+ oraz rozróżnić testy kontrolowane od rzeczywistego menu systemowego.

### Success Criteria:

#### Automated Verification:

- Testy treści przekazywanej odbiorcy i regresji przepisu: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs`.
- Kontrola statyczna integracji: `npx eslint src/pages/dashboard.astro src/lib/shopping-list.ts`.

#### Manual Verification:

- W przeglądarce z kontrolowanymi funkcjami urządzenia: sukces/brak/odmowa schowka i sukces/brak/AbortError/inny błąd share mają właściwe komunikaty, ten sam dokładny tekst i zachowany wybór; błędy ani anulowanie nie wywołują drugiej funkcji automatycznie.
- Opóźnione kopiowanie i udostępnianie, podwójne kliknięcie, opuszczenie listy, ponowne utworzenie listy oraz wykryte wygaśnięcie sesji nie powodują podwójnych operacji, fałszywego sukcesu, zmiany fokusu lub nadpisania stanu nowej listy.
- Na Androidzie 15+ przez HTTPS: pełny przepływ od kryteriów do listy, wklejenie wyniku schowka oraz przekazanie tekstu do wybranego rzeczywistego odbiorcy przez systemowe menu działają; anulowanie menu pozwala wrócić do tej samej listy i skopiować ją, a ręczne zaznaczanie działa bez zoomu i poziomego przewijania.

**Implementation Note**: Zatrzymać się do potwierdzenia ręcznych kryteriów. Emulacja urządzenia i stuby API nie są dowodem działania systemowego menu Androida ani dostarczenia tekstu do zewnętrznej aplikacji.

---

## Testing Strategy

### Unit Tests:

Nowy plik testuje kontrakt tekstu i wybór pozycji, w tym 0/1/40 produktów, powtórzone nazwy, kolejność, liczby osób 1/20, graniczne długości i białe znaki. Istniejące testy przepisu sprawdzają, że format danych i wiązanie liczby osób nie zostały naruszone. Nie dodawać zależności tylko dla testowania DOM ani testów przypinających źródło HTML.

### Integration Tests:

Weryfikacja rzeczywistej strony w przeglądarce: kontrolować odpowiedzi propozycji/przepisu i funkcje urządzenia w izolowanym kontekście testowym, używając narzędzia automatyzacji dostępnego w sesji implementacji. Interakcje wykonywać przez widoczne kontrolki aplikacji, nie przez wpisywanie jej stanu. Sprawdzić wszystkie scenariusze z ręcznych kryteriów, szczególnie nieaktualne Promise i identyczność tekstu. Stuby są dowodem obsługi kodu, nie działania systemowego schowka/menu. Jeśli automatyzacja jest niedostępna, te same scenariusze wykonać ręcznie z kontrolowaną odpowiedzią i jawnie opisać granicę dowodu. Niczego nie oznaczać jako zaliczone bez obserwacji.

### Manual Testing Steps:

1. Zalogować się na lokalnej/testowej instancji. Przejść od kryteriów przez propozycję do przepisu; kontrolowany fixture musi umożliwiać 40 pozycji, duplikaty, długi tekst i znaczniki HTML jako zwykłą treść. Nie używać sekretów produkcyjnych w fixture ani logach.
2. Sprawdzić wybór pusty, pojedynczy, wieloelementowy i pełny, kolejność oraz dokładny tekst z przykładu. Wrócić do przepisu, zmienić wybór i utworzyć nową listę bez ponownego generowania.
3. Przejść przez reset przy powrotach/nowym wyszukiwaniu, ponownym wyborze, 401 i odświeżeniu; opóźnić odpowiedź przepisu i sprawdzić, że nie odtwarza starego widoku.
4. Kontrolowanie rozstrzygać lub odrzucać obie funkcje urządzenia, także po nawigacji. Sprawdzić blokadę ponownych akcji i ręczny fallback schowka.
5. Powtórzyć kompletną ścieżkę na Androidzie 15+ w HTTPS, wkleić skopiowany tekst i wybrać prawdziwy cel udostępniania. Następnie anulować menu. Ręczna akceptacja Androida pozostaje wymagana niezależnie od wyników kontrolowanego browser smoke.

Polecenia uruchamiać po ostatniej edycji danej fazy; bez całego auth smoke i bez wywołań modelu w deterministycznych testach. W razie zmiany istniejącego kontraktu odnaleźć jego referencje przez LSP i zaktualizować bezpośrednich callerów oraz ich asercje.

## Performance Considerations

Do 40 pozycji na przepis; pojedyncze przejście po składnikach wystarcza do budowy tekstu. Tworzyć tekst przy utworzeniu listy, a nie podczas każdego renderu/statusu. Nie pobierać przepisu ponownie przy powrocie z listy, nie dodawać zapytań sieciowych, cache ani warstwy persystencji. Blokada pending zapobiega nakładaniu operacji urządzenia.

## Migration Notes

Bez migracji danych, nowych sekretów i zmian wdrożenia. Zmiany ograniczone do klienta, jednego modułu tekstowego, testów i dokumentacji. Bieżące sesje zachowują dotychczasową ochronę; klient nie wykrywa sam upływu sesji bez odpowiedzi API. Rozszerzamy obsługę już wykrytego 401, bez nowego pollingu. Lista nigdy nie trafia do URL ani do serwera; przeglądarka przekaże ją odbiorcy wyłącznie na żądanie użytkownika.

## References

- `context/foundation/prd.md:29-44,48-52,72-82,96-103` — wymagania FR-006/007, Android 15+, telefon, brak persystencji.
- `context/foundation/roadmap.md:102-112` — S-04 i zależność S-03.
- `context/archive/2026-11-30-choose-meal-recipe/plan-brief.md:13-35` — kontekst przepisu i zakres odłożony do S-04; archiwum tylko do odczytu.
- `src/pages/dashboard.astro:110-138,156-364` — markup i cykl życia panelu.
- `src/lib/meal-recipe.ts:4-11,31-53`, `src/lib/meal-recipe-request.ts:19-23` — wejściowy kontrakt przepisu.
- `tests/meal-recipe.test.mjs:1-17`, `package.json:6-14`, `README.md:150-164` — wzorzec testów i dokumentacja.
- [MDN: navigator.share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share) — aktywacja użytkownika, secure context i błędy.
- [MDN: Clipboard.writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) — Promise, secure context, odmowa dostępu.
- Decyzje użytkownika podczas planowania: osobny krok listy, tekst z nazwą i liczbą osób, dwie fazy; redesign poza S-04.

## Progress

### Phase 1: Wybór składników i lista zakupów

#### Automated

- [x] 1.1 Testy formatu i regresji przepisu: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs`. — fe97fb7ee5
- [x] 1.2 Kontrola statyczna zmienionych źródeł: `npx eslint src/pages/dashboard.astro src/lib/shopping-list.ts`. — fe97fb7ee5

#### Manual

- [x] 1.3 W panelu: pusty wybór nie tworzy listy; jedna, kilka oraz wszystkie pozycje dają właściwy tekst; powrót zachowuje przepis i zaznaczenia, a kolejna lista uwzględnia zmiany. — fe97fb7ee5
- [x] 1.4 Na szerokości 360 px: 40 długich pozycji, znaki przypominające HTML i powtarzające się nazwy są czytelne i renderowane jako tekst, bez poziomego przewijania strony; etykiety mają co najmniej 44 px wysokości, działają dotykiem i klawiaturą, a fokus trafia do właściwego widoku. — fe97fb7ee5
- [x] 1.5 Powrót do propozycji, ponowny wybór także tej samej potrawy, nowe wyszukiwanie, odświeżenie oraz wykryte 401 usuwają stan zakupów; wolne/anulowane pobranie i błąd przepisu nie przywracają starej listy ani nie gubią zachowanych propozycji/kryteriów. — fe97fb7ee5

### Phase 2: Kopiowanie i udostępnianie

#### Automated

- [x] 2.1 Testy treści przekazywanej odbiorcy i regresji przepisu: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs`. — 1265b1a43c
- [x] 2.2 Kontrola statyczna integracji: `npx eslint src/pages/dashboard.astro src/lib/shopping-list.ts`. — 1265b1a43c

#### Manual

- [x] 2.3 W przeglądarce z kontrolowanymi funkcjami urządzenia: sukces/brak/odmowa schowka i sukces/brak/AbortError/inny błąd share mają właściwe komunikaty, ten sam dokładny tekst i zachowany wybór; błędy ani anulowanie nie wywołują drugiej funkcji automatycznie. — 1265b1a43c
- [x] 2.4 Opóźnione kopiowanie i udostępnianie, podwójne kliknięcie, opuszczenie listy, ponowne utworzenie listy oraz wykryte wygaśnięcie sesji nie powodują podwójnych operacji, fałszywego sukcesu, zmiany fokusu lub nadpisania stanu nowej listy. — 1265b1a43c
- [x] 2.5 Na Androidzie 15+ przez HTTPS: pełny przepływ od kryteriów do listy, wklejenie wyniku schowka oraz przekazanie tekstu do wybranego rzeczywistego odbiorcy przez systemowe menu działają; anulowanie menu pozwala wrócić do tej samej listy i skopiować ją, a ręczne zaznaczanie działa bez zoomu i poziomego przewijania. — 1265b1a43c
