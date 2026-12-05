# Lista brakujących zakupów — Plan Brief

> Full plan: `context/changes/share-shopping-list/plan.md`

## What & Why

S-04 kończy przepływ M-1: po wyborze obiadu rodzina zaznacza brakujące składniki i przekazuje listę zakupów jako tekst. Realizujemy FR-006 i FR-007, bez rozszerzania zakresu o redesign.

## Starting Point

Panel Astro już wyświetla przepis ze składnikami dla wybranej liczby osób i zachowuje propozycje oraz kryteria przy powrotach. Brakuje zaznaczania produktów, listy zakupów i operacji urządzenia; testy Node nie obejmują interakcji UI.

## Desired End State

Użytkownik zaznacza produkty, tworzy listę w osobnym kroku i kopiuje lub udostępnia identyczny tekst z telefonu. Powrót do przepisu zachowuje zaznaczenia; zmiana przepływu usuwa listę. Błędy urządzenia nie gubią treści ani nie udają sukcesu.

## Key Decisions Made

| Decision | Choice | Why |
| --- | --- | --- |
| Widok | Osobny krok w obecnym panelu | Mniej treści naraz na telefonie; wybór użytkownika. |
| Tekst | Nazwa potrawy, liczba osób, wybrane produkty z ilością i jednostką | Odbiorca zna kontekst bez dostępu do aplikacji; wybór użytkownika. |
| Zaznaczenia | Start bez zaznaczeń; pozycje według indeksu przepisu | Nie zakładamy, czego brakuje; identyczne nazwy nie zlewają się. |
| Ilości i kolejność | Jak w przepisie, bez skalowania i scalania | Ilości są tekstem; kolejność kliknięć nie zmienia wyniku. |
| Cykl życia | Powrót z listy zachowuje przepis i wybór; opuszczenie przepisu je usuwa | Nie regenerujemy przepisu przy poprawianiu listy i nie pokazujemy starych produktów. |
| Przekazanie | Clipboard i opcjonalne Web Share; ręczne kopiowanie jako fallback | Obsługa i uprawnienia zależą od urządzenia; anulowanie nie jest sukcesem. |
| Architektura | Obecny klient Astro i mały moduł formatowania | Bez API, bazy i nowej zależności. |
| Redesign | Poza S-04 | Czytelność mobilna teraz, globalny wygląd osobno po M-1. |

Przykład dokładnego tekstu (bez końcowej nowej linii):


```
Lista zakupów: Ryż z warzywami
Liczba osób: 5

- Ryż — 2 szklanki
```

Każdy produkt to jeden logiczny wiersz; wewnętrzne białe znaki pól normalizujemy do spacji. Pusty wybór nie tworzy listy. Brak Web Share ukrywa wyłącznie udostępnianie; odmowa schowka pozostawia tekst do ręcznego zaznaczenia.

## Scope

**In scope:** wybór składników; widok listy i powrót; identyczny tekst do podglądu/kopiowania/share; reset; błędy i anulowanie; dostępność, telefon i testy brzegowe.

**Out of scope:** globalny redesign; trwały zapis i synchronizacja; PDF/offline; wiele potraw; edycja, scalanie produktów, przeliczanie ilości; publiczny link; zmiany backendu/auth i framework E2E.

## Architecture / Approach

`src/pages/dashboard.astro` zachowa pobrany przepis oraz indeksy zaznaczonych pozycji. Nowy `src/lib/shopping-list.ts` sformatuje etykiety i tekst; `tests/shopping-list.test.mjs` sprawdzi brzegowe wybory i dokładną treść. Kopiowanie i share uruchamia bezpośrednio kliknięcie. Powrót z listy zachowuje stan, a powrót do propozycji, nowe wyszukiwanie, nowy wybór, odświeżenie lub wykryte 401 go resetują. Opóźniona operacja nie zmieni komunikatu ani fokusu nowej listy.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Wybór składników i lista zakupów | Checkboxy, format tekstu, osobny widok, powroty/reset, testy | Stare lub pomylone pozycje po zmianie przepisu. |
| 2. Kopiowanie i udostępnianie | Schowek, systemowe menu, fallback, dokumentacja, mobilna akceptacja | Odmowa API, anulowanie i spóźnione Promise. |

**Prerequisites:** ukończone S-03, działająca instancja testowa i logowanie; do rzeczywistego pełnego przepływu skonfigurowany OpenRouter; do akceptacji urządzenia Android 15+ oraz HTTPS.
**Estimated effort:** średnia złożoność, dwie fazy bez migracji i nowych zależności; bez estymacji kalendarzowej.

## Open Risks & Assumptions

- Ilości są generowane przez AI; eksport nie poprawia ich wiarygodności. Nie zmieniamy treści ani modelu dostawcy.
- Obsługa Web Share i Clipboard zależy od kontekstu i uprawnień. Spełnione share nie dowodzi dostarczenia wiadomości odbiorcy.
- Stuby i emulacja telefonu nie zastępują próby systemowego menu na Androidzie 15+. Tę ręczną bramkę musi potwierdzić człowiek.

## Success Criteria (Summary)

- Wyłącznie zaznaczone produkty w kolejności przepisu, bez scalania i przeliczania, z poprawną nazwą potrawy oraz liczbą osób.
- Kopiowanie/share przekazują identyczny tekst; brak, odmowa, anulowanie i spóźniony wynik nie powodują utraty wyboru ani fałszywego sukcesu.
- Mobilny i klawiaturowy przepływ jest czytelny; testy formatu i regresji przepisu oraz lint zmienionych źródeł przechodzą.

## References

- `context/foundation/prd.md` — US-01, FR-006/007, Android 15+ i brak persystencji.
- `context/foundation/roadmap.md` — S-04 po ukończonym S-03.
- `src/pages/dashboard.astro`, `src/lib/meal-recipe.ts` — obecny widok i kontrakt danych.
- [MDN: share](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share), [MDN: writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText).
