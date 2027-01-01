---
project: Obiadek
version: 1
status: draft
created: 2026-11-22
updated: 2027-01-02
prd_version: 1
main_goal: market-feedback
top_blocker: capacity
milestone_id: comfortable-meal-planning
milestone_seq: 2
milestone_status: open
---

# Roadmap: Obiadek

> Na podstawie `context/foundation/prd.md` (v1) i automatycznie zbadanego punktu bazowego. Dokument jest kontynuowany w miejscu; elementy są uporządkowane według zależności.

## Milestone

**M-2: Wygodne planowanie obiadu** — Status: open

- **Intent:** Umożliwić rodzinie korzystanie ze spójnego, czytelnego na telefonie przepływu od strony startowej do listy zakupów oraz sprawdzić jego wygodę w codziennym użyciu. Uprościć wybór kryteriów i zapewnić informację podczas oczekiwania, bez zmiany dotychczasowych możliwości.
- **Source materials:** `context/foundation/prd.md` (v1), w tym wymagania „Spójny interfejs i oczekiwanie”.
- **Done when:** wszystkie poniższe elementy F-NN i S-NN mają status `done`.
- **Scope anchors:** US-01, FR-001–FR-007, „Spójny interfejs i oczekiwanie”, wymagania dotyczące telefonów i kontroli dostępu.

## Vision recap

Strona startowa oraz dashboard i dalsze ekrany nie pasują do siebie wizualnie, a obecna estetyka nie odpowiada użytkownikom. Wybór kryteriów wymaga uproszczenia, a podczas oczekiwania brakuje informacji o tym, co się dzieje. Celem jest spójny, prosty i intuicyjny interfejs w całym przepływie, przyjemny w codziennym użyciu na telefonie.

## North star

Gwiazda przewodnia to najmniejszy rezultat obejmujący rzeczywiste doświadczenie użytkownika, który pozwala sprawdzić podstawową wartość zmiany.

**S-01: Spójny przepływ od startu do listy zakupów** — pozwala rodzinie ocenić całość doświadczenia w praktyce, zachowując istniejące możliwości.

## At a glance

| ID | Change ID | Outcome (użytkownik może…) | Prerequisites | PRD refs | Status |
| --- | --- | --- | --- | --- | --- |
| S-01 | consistent-meal-flow | Przejść od strony startowej do listy zakupów w spójnym, czytelnym interfejsie. | — | US-01, FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007 | done |
| S-02 | guided-meal-criteria | Wybrać kryteria krok po kroku albo szybko przejść do propozycji. | S-01 | US-01, FR-002, FR-003, FR-004 | done |
| S-03 | clear-generation-wait | Rozpoznać oczekiwanie na propozycje i przepis oraz sterować dźwiękiem zakończenia. | S-01 | US-01, FR-003, FR-005 | in-progress |

## Baseline

Punkt bazowy zbadany przed rozpoczęciem M-2 i potwierdzony przez użytkownika; wcześniejsze wdrożenie jest udokumentowane, ale nie sprawdzono bieżącego stanu usługi. Opis poniżej zachowuje stan początkowy, nie bieżący stan implementacji.

- **Frontend: present** — istnieje przepływ kryteria → propozycje → przepis → lista zakupów z powrotami; kryteria są na jednym ekranie, oczekiwanie sygnalizuje tekst, a w zbadanym przepływie nie znaleziono dźwięku (`src/pages/dashboard.astro`).
- **Backend / API: present** — istnieją chronione operacje propozycji i przepisu (`src/pages/api/meal-proposals.ts`, `src/pages/api/meal-recipe.ts`).
- **Data: partial** — dostawca danych obsługuje uwierzytelnianie, a propozycje i przepisy są generowane bez ich zapisu do bazy (`src/lib/supabase.ts`, `src/pages/api/meal-recipe.ts`).
- **Auth: present** — istnieją sesje, logowanie i ochrona panelu (`src/lib/supabase.ts`, `src/middleware.ts`).
- **Deploy / infra: present** — istnieje konfiguracja oraz zapis wcześniejszego wdrożenia; nie jest to potwierdzenie obecnego stanu usługi (`wrangler.jsonc`, `context/changes/deployment/deploy-plan.md`).
- **Observability: partial** — istnieje podstawowa konfiguracja obserwowalności; nie potwierdzono monitorowania funkcji produktu (`wrangler.jsonc`).

Po ustaleniu punktu bazowego ukończono i zarchiwizowano S-01 oraz S-02. S-03 zaimplementowano i poddano przeglądowi; poprawki po przeglądzie zostały wprowadzone, a sama zmiana pozostaje aktywna do czasu archiwizacji.

## Foundations

Brak osobnych elementów przygotowawczych. Istniejący przepływ pozwala wprowadzać i oceniać zmiany bez odtwarzania warstw technicznych.

## Slices

### S-01: Spójny przepływ od startu do listy zakupów

- **Outcome:** Użytkownik może przejść od strony startowej do listy zakupów w spójnym, czytelnym na telefonie interfejsie, zachowując dostęp, kryteria, propozycje, przepis i kopiowanie lub udostępnianie listy.
- **Change ID:** consistent-meal-flow
- **PRD refs:** US-01, FR-001, FR-002, FR-003, FR-004, FR-005, FR-006, FR-007
- **Prerequisites:** —
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:**
  - Jaką konkretną postać powinien mieć styl interfejsu po sprawdzeniu kierunku pixel art? — Owner: użytkownik. Block: no.
- **Risk:** Ujednolicenie wielu ekranów nie może pogorszyć czytelności na telefonie ani naruszyć istniejących funkcji; styl należy sprawdzić z użytkownikami zamiast go zakładać.
- **Status:** done

### S-02: Wybór kryteriów krok po kroku

- **Outcome:** Użytkownik może wybierać kryteria kolejno, widząc ikony i nazwy, pomijać kroki, wracać do poprzednich wyborów albo szybko uzyskać propozycje bez opcjonalnych kryteriów.
- **Change ID:** guided-meal-criteria
- **PRD refs:** US-01, FR-002, FR-003, FR-004
- **Prerequisites:** S-01
- **Parallel with:** S-03
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Uproszczona nawigacja nie może zmienić zasad wyboru ani dopasowania kryteriów.
- **Status:** done

### S-03: Czytelne oczekiwanie na wynik

- **Outcome:** Użytkownik może podczas generowania propozycji i przepisu zobaczyć komunikat i animację oraz wyłączyć domyślnie włączony dźwięk zakończenia na czas bieżącego korzystania; brak dźwięku nie blokuje widocznego wyniku.
- **Change ID:** clear-generation-wait
- **PRD refs:** US-01, FR-003, FR-005
- **Prerequisites:** S-01
- **Parallel with:** S-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Informacja o zakończeniu nie może zależeć od tego, czy urządzenie odtworzy dźwięk.
- **Status:** in-progress
- **Postęp:** Implementacja i triage przeglądu zakończone. Testy automatyczne przeszły; widoczność oczekiwania i sterowanie dźwiękiem sprawdzono w Chrome z emulacją telefonu i kontrolowaną odpowiedzią. Użytkownik potwierdził odsłuch w Chrome. Ta próba nie obejmowała fizycznego Androida. Szczegóły: `context/changes/clear-generation-wait/reviews/impl-review.md`.

## Backlog Handoff

| Roadmap ID | Change ID | Suggested issue title | Ready for `/10x-plan` | Notes |
| --- | --- | --- | --- | --- |
| S-01 | consistent-meal-flow | Spójny przepływ od startu do listy zakupów | no | Zmiana ukończona i zarchiwizowana. |
| S-02 | guided-meal-criteria | Wybór kryteriów krok po kroku | no | Zmiana ukończona i zarchiwizowana. |
| S-03 | clear-generation-wait | Czytelne oczekiwanie na wynik | no | Implementacja i przegląd zakończone; zmiana pozostaje aktywna do archiwizacji. |

## Open Roadmap Questions

1. **Jaką konkretną postać powinien mieć styl interfejsu po sprawdzeniu kierunku pixel art?** — Owner: użytkownik. Block: —; do rozstrzygnięcia podczas sprawdzania kierunku wizualnego w S-01.

## Parked

- **Historia potraw i oceny** — poza zakresem pierwszej wersji w PRD; wcześniej wskazany kandydat na osobny kamień milowy, wymagający doprecyzowania zakresu.
- **Trwały zapis listy zakupów** — PRD przewiduje kopiowanie i udostępnianie tekstu.
- **Eksport PDF** — PRD odkłada go na rzecz udostępniania tekstu.
- **Filtr wysokobiałkowy i szczegółowe wartości odżywcze** — poza zakresem pierwszej wersji według PRD.
- **Działanie offline** — niewymagane w pierwszej wersji według PRD.
- **Wiele kont** — PRD przewiduje jedno wspólne konto.
- **Nowe kryteria i zmiany zasad dopasowania** — poza zakresem zmiany interfejsu według PRD.
- **Zmiany modelu dostępu oraz nowe funkcje przepisów i listy zakupów** — poza zakresem zmiany interfejsu według PRD.

## Milestone History

- **M-1: Rodzinne planowanie obiadu** (`family-meal-planning`) — closed 2026-12-17. Rodzina może wybrać obiad, odczytać przepis i utworzyć listę zakupów do skopiowania lub udostępnienia.

## Done

- **S-02: Użytkownik może wybierać kryteria kolejno, widząc ikony i nazwy, pomijać kroki, wracać do poprzednich wyborów albo szybko uzyskać propozycje bez opcjonalnych kryteriów.** — Archived 2027-01-01 → `context/archive/2027-01-01-guided-meal-criteria/`. Lesson: —.
- **S-01: Użytkownik może przejść od strony startowej do listy zakupów w spójnym, czytelnym na telefonie interfejsie, zachowując dostęp, kryteria, propozycje, przepis i kopiowanie lub udostępnianie listy.** — Archived 2027-01-01 → `context/archive/2027-01-01-consistent-meal-flow/`. Lesson: —.

Poniższe wpisy dotyczą M-1; identyfikatory wycinków są lokalne dla kamienia milowego.

- **S-01: Użytkownik może zalogować się loginem i hasłem do wspólnego konta i uzyskać dostęp do wspólnych danych.** — Archived 2026-11-25 → `context/archive/2026-11-24-shared-family-access/`. Lesson: —.
- **S-02: Użytkownik może podać liczbę osób i opcjonalne kryteria oraz otrzymać do trzech pasujących propozycji z kosztem i czasem albo informację o braku wyników i powrót do kryteriów.** — Archived 2026-11-30 → `context/archive/2026-11-28-matching-meal-proposals/`. Lesson: —.
- **S-03: Użytkownik może wybrać zaproponowaną potrawę i odczytać jej przepis oraz składniki na telefonie.** — Archived 2026-11-30 → `context/archive/2026-11-30-choose-meal-recipe/`. Lesson: —.
- **S-04: Użytkownik może wygodnie zaznaczyć brakujące składniki, utworzyć czytelną listę oraz skopiować ją lub udostępnić jako tekst z telefonu.** — Archived 2026-12-05 → `context/archive/2026-12-05-share-shopping-list/`. Lesson: —.
