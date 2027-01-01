---
date: 2027-01-01T22:23:36+01:00
researcher: OpenAI assistant
git_commit: ee864ac23471ee62206a47a5317795852948ee73
branch: wrarok/m2l4
repository: obiadek
topic: "Czytelne oczekiwanie na propozycje i przepis"
tags: [research, dashboard, accessibility, generation]
status: complete
last_updated: 2027-01-01
last_updated_by: OpenAI assistant
---

# Research: Czytelne oczekiwanie na propozycje i przepis

## Pytanie badawcze

Jak istniejący kod i badania zewnętrzne wspierają S-03: komunikat i animację oczekiwania na propozycje i przepis oraz sterowanie dźwiękiem zakończenia, bez naruszania istniejącego przepływu?

## Podsumowanie

- S-03 wymaga komunikatu i animacji w obu operacjach oraz domyślnie włączonego, wyłączalnego dźwięku, którego brak nie blokuje widocznego wyniku (`context/foundation/roadmap.md:90`, `context/foundation/prd.md:92`).
- Zbadany dashboard ma tekstowe regiony statusu i odrębne cykle żądań, lecz jego markup i skrypt nie zawierają animacji oczekiwania ani sterowania dźwiękiem (`src/pages/dashboard.astro:164`, `src/pages/dashboard.astro:183`, `src/pages/dashboard.astro:356`, `src/pages/dashboard.astro:426`).
- Badanie zewnętrzne rekomenduje CSS i natywne Web Audio bez dodatkowej zależności; to propozycja do planu, nie decyzja ani dowód działania na urządzeniu (`context/changes/clear-generation-wait/external-research.md:5`).
- Test kreatora sprawdza jego blokadę pending, ale nie cykl pobierania dashboardu; w przejrzanych testach API/providerów i smoke nie znaleziono kontrolowanego testu tego cyklu w przeglądarce (`tests/criteria-wizard.test.mjs:130`, `tests/meal-proposals.test.mjs:91`, `tests/meal-recipe.test.mjs:101`, `tests/openrouter.test.mjs:24`, `scripts/smoke.mjs:1`).

## Szczegółowe ustalenia

### Punkty integracji i widoczność

`#message` znajduje się poza formularzem i pozostaje regionem statusu również po pokazaniu wyników; `#recipe-status` znajduje się w sekcji przepisu. Oba mają `role="status"` i `aria-live="polite"` (`src/pages/dashboard.astro:164`, `src/pages/dashboard.astro:183`). Formularz, wyniki, przepis i lista zakupów są przełączane atrybutem `hidden`; przy wygaśnięciu sesji ukrywany jest cały `#meal-flow` oraz nagłówek aplikacji (`src/pages/dashboard.astro:164`, `src/pages/dashboard.astro:347`). Umiejscowienie przełącznika powinno uwzględniać dostępność podczas obu okresów oczekiwania i przełączeń widoków.

Przyciski dashboardu i składniki używają minimalnej wysokości oraz zawijania tekstu; wspólne style definiują widoczny fokus (`src/pages/dashboard.astro:190`, `src/pages/dashboard.astro:393`, `src/styles/global.css:134`, `src/styles/global.css:252`). W zbadanym dashboardzie i globalnych stylach nie znaleziono gotowej animacji oczekiwania, obsługi redukcji ruchu ani dźwięku (`src/pages/dashboard.astro:1`, `src/styles/global.css:1`). To obserwacja statyczna, nie weryfikacja wizualna.

### Propozycje

Po poprawnym submit kreator przechodzi w pending, pola oraz przyciski wysyłania i wcześniejszych wyników są wyłączane, a komunikat brzmi „Szukamy propozycji…” (`src/pages/dashboard.astro:426`). Walidacja i blokada ponownego submitu znajdują się w kreatorze (`src/lib/criteria-wizard.ts:64`). Po odpowiedzi z propozycjami albo pustą listą zapisywane są kryteria, renderowana jest lista, formularz znika i fokus przechodzi do nagłówka wyników; pusta lista pozostawia odpowiedni komunikat (`src/pages/dashboard.astro:450`, `src/pages/dashboard.astro:478`).

W tej ścieżce 401 pokazuje ekran wygasłej sesji, 400 pokazuje błąd kryteriów, pozostałe nieudane odpowiedzi i wyjątki pokazują niedostępność; `finally` przywraca kontrolki z uwzględnieniem wygaśnięcia sesji (`src/pages/dashboard.astro:439`, `src/pages/dashboard.astro:484`). W obsłudze submitu nie ma `AbortController` ani identyfikatora żądania (`src/pages/dashboard.astro:426`).

### Przepis i anulowanie

Po wyborze propozycji kod pokazuje przepis, ustawia fokus nagłówka i wywołuje `loadRecipe`; ponowienie używa tej samej funkcji (`src/pages/dashboard.astro:466`, `src/pages/dashboard.astro:505`). Funkcja odrzuca rozpoczęcie, gdy brak zapisanych kryteriów lub istnieje aktywne żądanie, ustawia komunikat „Przygotowujemy przepis…” i wysyła żądanie z `AbortSignal` (`src/pages/dashboard.astro:356`).

Po otrzymaniu odpowiedzi i po odczycie JSON kod sprawdza tożsamość `activeRequest`; sukces odsłania przepis, błąd inny niż 401 pokazuje retry, a 401 przełącza na ekran sesji. Obsługa wyjątku także sprawdza tożsamość; `finally` czyści aktywne żądanie, jeśli nadal jest aktualne (`src/pages/dashboard.astro:369`, `src/pages/dashboard.astro:382`, `src/pages/dashboard.astro:415`). Powrót do propozycji najpierw unieważnia i anuluje aktywne żądanie, następnie sprawdza sesję; podczas sprawdzania może pojawić się osobny tekst „Sprawdzamy sesję…” (`src/pages/dashboard.astro:572`). Dźwięk lub sprzątanie wskaźnika trzeba powiązać z właściwą operacją, aby spóźniona odpowiedź nie wpływała na nowy widok. Ten powrót jest rzeczywistą ścieżką anulowania; nie należy mylić go z timeoutem dostawcy.

### Kontrakty backendu i ograniczenia dostępności

Sprawdzone handlery zwracają gotowy JSON po oczekiwaniu na generator, a nie strumień postępu. Dla nieautoryzowanego żądania zwracają 401, dla niepoprawnego origin lub danych 400, a dla wyjątku generatora 503 (`src/lib/meal-proposal-request.ts:4`, `src/lib/meal-recipe-request.ts:5`). Na tej podstawie procentowy postęp nie wynika z ich kontraktu.

Badania zewnętrzne wskazują potrzebę zachowania tekstów statusu, unikania podwójnych ogłoszeń, uwzględnienia `prefers-reduced-motion` oraz kontroli zatrzymania lub ukrycia dłuższego ruchu; zaznaczają też, że ograniczenia autoplay mogą uniemożliwić dźwięk mimo interakcji użytkownika (`context/changes/clear-generation-wait/external-research.md:40`). Faktyczne zachowanie przeglądarki, czytnika ekranu i urządzenia nie zostało tu zmierzone.

### Weryfikacja dostępna do planowania

Test `criteria-wizard.test.mjs` ręcznie przełącza pending i sprawdza blokadę oraz wznowienie submitu; nie steruje żądaniem dashboardu (`tests/criteria-wizard.test.mjs:130`). Testy handlerów sprawdzają walidację, autoryzację i odpowiedzi, a testy OpenRouter obejmują dostawcę, w tym timeout; nie dowodzą przejść wizualnych dashboardu (`tests/meal-proposals.test.mjs:91`, `tests/meal-recipe.test.mjs:101`, `tests/openrouter.test.mjs:79`).

Do planu warto uwzględnić kontrolowane nierozstrzygnięte odpowiedzi, ich sukces, pusty wynik, błędy i anulowanie, w tym zmianę ustawienia dźwięku w trakcie oczekiwania. Osobno potrzebna jest weryfikacja ruchu, fokusu i ogłoszeń oraz odsłuch na Androidzie 15+ przez HTTPS; same testy automatyczne nie dowiodą emisji dźwięku (`context/changes/clear-generation-wait/external-research.md:49`, `context/foundation/prd.md:97`). Żadnych testów ani uruchomienia aplikacji nie wykonano w tym badaniu.

## Kontekst historyczny i powiązane badania

- `context/foundation/roadmap.md:46` opisuje historyczny baseline przed S-02, a nie aktualny dashboard. Aktualny kod ma kreator (`src/lib/criteria-wizard.ts:6`). Roadmap jednocześnie oznacza S-02 jako `done` i wskazuje nierozstrzygnięty przegląd testu integracyjnego (`context/foundation/roadmap.md:39`, `context/foundation/roadmap.md:54`); nie rozstrzyga to pokrycia badanego cyklu S-03.
- `context/changes/clear-generation-wait/external-research.md:1` zawiera porównanie dostępnych opcji oraz źródła WCAG i Web Audio. Zalecenia są zewnętrzne, nie stanowią implementacji ani wyniku testu tej aplikacji.
- `context/foundation/lessons.md` nie istniał w chwili badania.

## Otwarte decyzje i ograniczenia

- Określić, czy dźwięk towarzyszy pustym wynikom i błędom; PRD nie rozróżnia tych przypadków (`context/foundation/prd.md:92`). Anulowane i nieaktualne żądania wymagają osobnego potraktowania w planie.
- Wybrać wygląd animacji, sterowanie ruchem i lokalizację kontroli dźwięku, zachowując tekst i dostęp do kontrolki w obu przepływach.
- Brak obserwacji na rzeczywistym urządzeniu, pomiaru wydajności i potwierdzenia aktualnego wdrożenia. Źródła odwołują się do lokalnego stanu roboczego; hash wskazuje HEAD, nie dowodzi zgodności każdego bajtu z commitem.
