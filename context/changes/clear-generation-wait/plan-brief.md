# Czytelne oczekiwanie na wynik — Plan Brief

> Full plan: `context/changes/clear-generation-wait/plan.md`  
> Research: `context/changes/clear-generation-wait/research.md`

## What & Why

Pokazać rodzinie, że aplikacja generuje propozycje lub przepis, oraz umożliwić jej sterowanie ruchem i dźwiękiem. Wynik pozostaje dostępny również wtedy, gdy przeglądarka nie odtworzy dźwięku.

## Starting Point

Dashboard ma tekstowe regiony statusu i oddzielne cykle generowania. Przepis można anulować powrotem do propozycji; badanie nie znalazło animacji oczekiwania ani sterowania dźwiękiem w dashboardzie.

## Desired End State

W obu etapach podczas oczekiwania widać komunikat i garnek z poruszającą się parą. Ruch można zatrzymać, a ograniczenie ruchu ustawione w systemie daje statyczną ilustrację. Dźwięk jest domyślnie włączony i można go wyłączyć w nagłówku również podczas oczekiwania; po odświeżeniu wraca do ustawienia początkowego.

## Key Decisions Made

| Decision     | Choice                                                                               | Why                                                     | Source          |
| ------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------- | --------------- |
| Ilustracja   | Jeden garnek z delikatną parą dla obu etapów                                         | Czytelny wspólny motyw kulinarny.                       | Plan            |
| Ruch         | Kontrolka zatrzymania/wznowienia i respektowanie preferencji systemowej              | Użytkownik zachowuje kontrolę nad długim oczekiwaniem.  | Plan / Research |
| Dźwięk       | Natywny niemuzyczny sygnał; przełącznik w nagłówku                                   | Bez nowej biblioteki i z dostępem podczas obu operacji. | Plan / Research |
| Kiedy sygnał | Poprawny wynik, również pusta lista; bez błędu, anulowania i nieaktualnej odpowiedzi | Oznacza zakończone poprawnie generowanie.               | Plan            |
| Stan         | W pamięci strony, bez trwałego zapisu                                                | Odpowiada bieżącemu korzystaniu.                        | PRD / Plan      |
| Dostępność   | Tekst statusu niezależny od animacji i audio                                         | Wynik pozostaje zrozumiały bez nich.                    | PRD / Research  |

## Scope

**In scope:** Oczekiwanie propozycji i przepisu, kontrola ruchu i dźwięku, testy kontrolowanych odpowiedzi oraz weryfikacja dostępności i Androida.

**Out of scope:** Zmiany API, kryteriów, kont, przepisów i listy zakupów; trwały zapis ustawień; wymyślony procent postępu; nowe biblioteki audio lub animacji.

## Architecture / Approach

Istniejące regiony statusu dashboardu pozostają źródłem komunikatów. CSS/SVG prezentuje garnek; natywne Web Audio próbuje odtworzyć sygnał bez blokowania renderowania. Cykl przepisu zachowuje anulowanie i ochronę przed spóźnioną odpowiedzią.

## Phases at a Glance

| Phase                             | What it delivers                                   | Key risk                                           |
| --------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| 1. Oczekiwanie i dostępność       | Garnek, status, sterowanie ruchem i testy przejść. | Spóźniona odpowiedź lub fokus mogą zakłócić widok. |
| 2. Dźwięk i weryfikacja przepływu | Przełącznik, sygnał, testy i próby urządzenia.     | Autoplay lub urządzenie mogą zablokować dźwięk.    |

**Prerequisites:** Dostęp do projektu i istniejącego środowiska; do ręcznego odsłuchu Android 15+ oraz HTTPS.  
**Estimated effort:** Dwie fazy; czas zależy od przygotowania testu dashboardu i dostępu do urządzenia.

## Open Risks & Assumptions

- Przeglądarka lub ustawienia urządzenia mogą uniemożliwić emisję mimo poprawnej obsługi; widoczny wynik nie może od niej zależeć.
- Automatyczny test nie dowodzi rzeczywistego odsłuchu ani dostępności czytnika ekranu.

## Success Criteria (Summary)

- Obie operacje pokazują czytelny status i dostępny wskaźnik ruchu, który można zatrzymać.
- Sygnał respektuje aktualny przełącznik, pojawia się wyłącznie po poprawnym zakończeniu, a jego brak nie blokuje wyniku.
- Kontrolowane testy oraz ręczne próby telefonu, ruchu, fokusu i audio potwierdzają zachowanie.
