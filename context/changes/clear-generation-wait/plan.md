# Czytelne oczekiwanie na wynik — plan implementacji

## Overview

Wprowadzić czytelne oczekiwanie na propozycje i przepis: tekst, animowany garnek oraz opcjonalny sygnał zakończenia, bez zmiany API ani dotychczasowego przepływu. Użytkownik może zatrzymać ruch i wyłączyć dźwięk.

## Current State Analysis

Dashboard ma regiony statusu i różne cykle żądań (`src/pages/dashboard.astro:164`, `src/pages/dashboard.astro:356`, `src/pages/dashboard.astro:426`). Kreator blokuje powtórny submit podczas oczekiwania (`src/lib/criteria-wizard.ts:64`); powrót z przepisu anuluje aktywne żądanie i sprawdza sesję (`src/pages/dashboard.astro:572`). Badania opisują ograniczenia autoplay i ruchu (`context/changes/clear-generation-wait/external-research.md`).

## Desired End State

Podczas obu operacji widoczny jest adekwatny komunikat i garnek z poruszającą się parą. Użytkownik może zatrzymać ruch bez przerywania żądania; systemowa preferencja ograniczonego ruchu daje statyczny odpowiednik. W nagłówku dashboardu jest dostępny przełącznik dźwięku: domyślnie włączony po załadowaniu strony, zmienialny również w trakcie oczekiwania. Po poprawnej odpowiedzi z propozycjami, pustą listą lub przepisem może zabrzmieć krótki sygnał; błędy, anulowane i nieaktualne żądania nie wydają sygnału. Każdy wynik i ścieżka błędu pozostają dostępne bez dźwięku.

### Key Discoveries

- Istniejące `role="status"` ogłaszają tekst; dekoracja nie powinna tworzyć dodatkowych ogłoszeń (`src/pages/dashboard.astro:164`, `src/pages/dashboard.astro:183`).
- Sprawdzenie tożsamości żądania przepisu chroni przed spóźnioną odpowiedzią po anulowaniu (`src/pages/dashboard.astro:369`, `src/pages/dashboard.astro:572`).
- API zwraca gotowy JSON, nie procent postępu (`src/lib/meal-proposal-request.ts:18`, `src/lib/meal-recipe-request.ts:19`).

## What We're NOT Doing

- Zmiany API, kryteriów, autoryzacji, sposobu tworzenia przepisów lub listy zakupów.
- Pozornego procentowego postępu, zapisywania ustawień po odświeżeniu, gwarancji odtworzenia dźwięku ani nowych bibliotek audio i animacji.
- Osobnych animacji dla obu etapów; dźwięku przy błędzie, anulowaniu lub nieaktualnej odpowiedzi.

## Implementation Approach

Rozszerzyć istniejący dashboard i wspólne style, zachowując istniejące regiony statusu, przejścia i fokus. Animację przygotować jako prostą własną grafikę CSS/SVG z dostępną kontrolą ruchu. Sygnał wygenerować natywnym Web Audio bez muzyki i z obsługą odmowy przeglądarki. Uzupełnić deterministyczne testy zachowania z kontrolowanymi odpowiedziami oraz ręczne próby urządzenia.

## Critical Implementation Details

Przy powrocie z przepisu unieważnienie żądania następuje przed `abort()` i sprawdzeniem sesji: opóźniony `finally` nie może ukryć wskaźnika późniejszego żądania ani uruchomić sygnału (`src/pages/dashboard.astro:572`). Przygotowanie audio podczas interakcji użytkownika nie może opóźniać żądania; odczytaj aktualny stan wyciszenia przy zakończeniu i nie uzależniaj renderowania od powodzenia audio.

## Phase 1: Oczekiwanie i dostępność

### Overview

Dodać wspólny wizualnie stan oczekiwania do obu istniejących cykli, z możliwością zatrzymania ruchu i zachowaniem ścieżek sukcesu, błędu i anulowania.

### Changes Required:

#### 1. Dashboard i style

**File**: `src/pages/dashboard.astro`, `src/styles/global.css`

**Intent**: Dodać własny garnek z delikatnie poruszającą się parą i dostępną kontrolkę zatrzymania/wznowienia ruchu. Zachować czytelne komunikaty oraz istniejące działanie kreatora i powrotów.

**Contract**: Wskaźnik jest widoczny podczas generowania propozycji lub przepisu, dekoracyjny dla czytników ekranu i niezależny od tekstowego regionu statusu; znika po zakończeniu lub anulowaniu właściwej operacji. Kontrolka jest dostępna dotykiem i klawiaturą w trakcie oczekiwania, a zatrzymanie nie przerywa żądania ani nie ukrywa tekstu. `prefers-reduced-motion` zapewnia statyczną alternatywę; bez fałszywego postępu. Zachować komunikaty, fokus, blokadę kreatora, retry, 401, pusty wynik, sprawdzenie sesji i ochronę przed spóźnioną odpowiedzią.

#### 2. Kontrolowane testy interfejsu

**File**: `tests/dashboard-generation-wait.test.mjs` oraz istniejące testy dotknięte zmianą

**Intent**: Sprawdzić rzeczywiste przejścia klienta przy nierozstrzygniętych i kontrolowanych odpowiedziach bez dostępu do zewnętrznego dostawcy.

**Contract**: Wykorzystać dostępne `node:test` i `happy-dom` albo równoważny istniejący mechanizm; testować działający kod dashboardu, nie kopię logiki. Pokryć pending, sukces i pustą listę propozycji, 400, 401, błąd sieci, sukces i błąd przepisu, retry, powrót z anulowaniem oraz spóźnioną odpowiedź; potwierdzić zatrzymanie ruchu bez przerwania żądania i usunięcie wskaźnika bez utraty komunikatu błędu.

### Success Criteria:

#### Automated Verification:

- Testy oczekiwania dashboardu i kreatora przechodzą: `node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs`.

#### Manual Verification:

- Na szerokości telefonu podczas obu żądań widoczny jest garnek i tekst; kontrolka zatrzymuje ruch, a `prefers-reduced-motion` daje statyczny wskaźnik bez przerwania żądania.
- Klawiatura i czytnik ekranu obsługują kontrolkę oraz status bez zbędnych podwójnych ogłoszeń; fokus, błędy, retry, powrót i sesja pozostają użyteczne.

**Implementation Note**: Po kontroli automatycznej zatrzymać fazę do ręcznej akceptacji przed fazą 2.

## Phase 2: Dźwięk i weryfikacja przepływu

### Overview

Dodać dostępne sterowanie dźwiękiem i niezawodną obsługę jego braku; sprawdzić pełny przepływ z kontrolowanymi odpowiedziami i na urządzeniu.

### Changes Required:

#### 1. Sygnał i kontrolka

**File**: `src/pages/dashboard.astro` oraz ewentualny lokalny moduł w `src/lib/`

**Intent**: Zapewnić krótki niemuzyczny sygnał oraz jedno spójne ustawienie w nagłówku dashboardu.

**Contract**: Przełącznik jest dostępny podczas obu oczekiwań, opisany i operowalny klawiaturą oraz dotykiem; stan początkowy to włączony, przechowywany w pamięci strony i resetowany po odświeżeniu. Przy interakcji rozpoczynającej propozycje albo wybór/ponowienie przepisu przygotować audio bez blokowania żądania. Aktualny stan w chwili zakończenia decyduje o próbie sygnału: poprawne propozycje, także puste, oraz poprawny przepis — tak; błąd, 401, anulowanie, nieaktualna odpowiedź — nie. Brak API, odmowa, zawieszenie lub błąd audio nie zmieniają renderowania, powrotów ani błędów; zwolnić zasoby audio we właściwym cyklu życia.

#### 2. Testy zakończenia i dokumentacja

**File**: `tests/dashboard-generation-wait.test.mjs`, `README.md`

**Intent**: Pokryć decyzje o dźwięku w istniejącym teście przepływu i opisać obsługę funkcji oraz jej ograniczenia użytkownikowi.

**Contract**: Kontrolowane testy obserwują próby odtworzenia przy obu sukcesach, pustym wyniku, błędach, 401, anulowaniu i spóźnionej odpowiedzi, zmianie wyciszenia podczas oczekiwania oraz niedostępnym/odrzuconym audio; sprawdzają widoczny wynik niezależnie od audio. README opisuje sterowanie dźwiękiem i ruchem oraz zależność dźwięku od urządzenia i przeglądarki.

### Success Criteria:

#### Automated Verification:

- Testy oczekiwania dashboardu i kreatora przechodzą: `node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs`.
- Kontrola zmienionych plików przechodzi: `npx eslint src/pages/dashboard.astro tests/dashboard-generation-wait.test.mjs`.

#### Manual Verification:

- Na Androidzie 15+ przez HTTPS oba oczekiwania, zatrzymanie ruchu, zmiana dźwięku w trakcie oraz poprawny wynik działają przy włączonym i wyciszonym dźwięku; sprawdzić faktyczny odsłuch oraz ograniczenia głośności i trybu cichego.
- Przy odmowie lub braku audio i przy anulowaniu albo błędzie wynik lub właściwy komunikat pozostaje dostępny bez mylącego sygnału; zweryfikować klawiaturę, fokus i czytnik ekranu.

**Implementation Note**: Po testach automatycznych zatrzymać fazę do ręcznej akceptacji, w tym testu urządzenia.

## Testing Strategy

### Unit Tests

Testować decyzje dźwięku i stan ruchu przez zachowanie dostępne użytkownikowi; symulować niedostępne i odrzucone audio, nie uznając samego mocka za dowód odsłuchu.

### Integration Tests

Utrzymać odpowiedzi fetch w oczekiwaniu, następnie rozstrzygać je kontrolowanym sukcesem, błędem lub anulowaniem. Sprawdzać stany obu widoków, puste wyniki, aktualność żądań, status, fokus i wpływ ustawienia zmienionego w trakcie.

### Manual Testing Steps

1. Na telefonie sprawdzić oba stany oczekiwania, responsywność, zatrzymanie ruchu i ustawienie redukcji ruchu.
2. Sprawdzić nawigację klawiaturą i ogłaszanie statusów czytnikiem ekranu.
3. Na Androidzie 15+ przez HTTPS sprawdzić odsłuch, wyciszenie, brak audio, błędy, retry i anulowanie.

## Performance Considerations

Użyć lekkiej własnej grafiki i natywnego audio bez dodatkowego runtime; nie opóźniać żądania inicjalizacją dźwięku. Nie zakłada się żadnego zmierzonego wpływu na wydajność.

## Migration Notes

Brak migracji danych; ustawienia ruchu i dźwięku dotyczą bieżącej strony. Wdrożenie i wycofanie odbywa się wraz ze standardowym wydaniem aplikacji.

## References

- `context/changes/clear-generation-wait/research.md`
- `context/changes/clear-generation-wait/external-research.md`
- `context/foundation/prd.md:92`
- `src/pages/dashboard.astro:356`
- `tests/criteria-wizard.test.mjs:130`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Oczekiwanie i dostępność

#### Automated

- [x] 1.1 Testy oczekiwania dashboardu i kreatora przechodzą: `node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs`. — 9c1d76610f

#### Manual

- [ ] 1.2 Na szerokości telefonu podczas obu żądań widoczny jest garnek i tekst; kontrolka zatrzymuje ruch, a `prefers-reduced-motion` daje statyczny wskaźnik bez przerwania żądania.
- [ ] 1.3 Klawiatura i czytnik ekranu obsługują kontrolkę oraz status bez zbędnych podwójnych ogłoszeń; fokus, błędy, retry, powrót i sesja pozostają użyteczne.

### Phase 2: Dźwięk i weryfikacja przepływu

#### Automated

- [x] 2.1 Testy oczekiwania dashboardu i kreatora przechodzą: `node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs`. — 9c1d76610f
- [x] 2.2 Kontrola zmienionych plików przechodzi: `npx eslint src/pages/dashboard.astro tests/dashboard-generation-wait.test.mjs`. — 9c1d76610f

#### Manual

- [ ] 2.3 Na Androidzie 15+ przez HTTPS oba oczekiwania, zatrzymanie ruchu, zmiana dźwięku w trakcie oraz poprawny wynik działają przy włączonym i wyciszonym dźwięku; sprawdzić faktyczny odsłuch oraz ograniczenia głośności i trybu cichego.
- [ ] 2.4 Przy odmowie lub braku audio i przy anulowaniu albo błędzie wynik lub właściwy komunikat pozostaje dostępny bez mylącego sygnału; zweryfikować klawiaturę, fokus i czytnik ekranu.
