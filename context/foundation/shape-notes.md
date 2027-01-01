---
project: Obiadek
context_type: greenfield
created: 2026-10-31
updated: 2026-10-31
product_type: web-app
target_scale:
  users: small
timeline_budget:
  mvp_weeks: 5
  hours_per_week: 5
  hard_deadline: null
  after_hours_only: true
checkpoint:
  current_phase: 8
  phases_completed: [1, 2, 3, 4, 5, 6, 7]
  gray_areas_resolved:
    - topic: Główni użytkownicy
      decision: Użytkownik i jego żona, planujący obiady dla swojej rodziny.
    - topic: Dostęp i uprawnienia
      decision: Wspólne konto w MVP zamiast osobnych kont; logowanie przy użyciu loginu i hasła.
    - topic: Zakres pierwszego przepływu
      decision: Kryteria, trzy propozycje, wybór potrawy, przepis i składniki oraz lista zakupów kopiowana i udostępniana jako tekst. Trwały zapis listy, historia potraw i oceny nie są konieczne w pierwszej wersji; PDF odłożony.
  frs_drafted: 7
  quality_check_status: accepted
---

## Vision & Problem Statement

Przygotowanie obiadu dla pięcioosobowej rodziny wiąże się z nużącym wymyślaniem lub szukaniem potraw, co zabiera cenny czas. Trudność obejmuje znalezienie dań spełniających warunki, codzienne podejmowanie decyzji oraz sprawdzenie składników i zaplanowanie zakupów.

Wygodniej byłoby wybrać spośród trzech propozycji spełniających wstępne kryteria.

## User & Persona

Głównymi użytkownikami są autor pomysłu i jego żona, planujący obiad dla rodziny: dwojga dorosłych i trojga dzieci.

## Access Control

Użytkownik i jego żona korzystają w MVP ze wspólnego konta i wspólnych danych. Logowanie odbywa się przy użyciu loginu i hasła.

## Success Criteria

### Primary

- Pełny przepływ: podanie kryteriów, trzy propozycje, wybór potrawy, przepis i składniki, wskazanie produktów do zakupów oraz utworzenie listy zakupów.
- Korzystanie z pełnego przepływu średnio cztery dni w tygodniu.

### Secondary

- Pozytywny feedback od żony udzielony słownie.

### Guardrails

- Przepis i lista zakupów są czytelne na telefonie bez powiększania i przewijania w poziomie.
- Składniki można wygodnie zaznaczać palcem.
- Listę można skopiować lub udostępnić jako tekst z telefonu; systemowe menu udostępniania, jeśli jest dostępne.

Budżet: pięć godzin tygodniowo przez pięć tygodni.

## User Stories

### US-01: Wybór potrawy i lista zakupów

- **Given** użytkownik korzysta z aplikacji i podaje liczbę osób oraz wybrane kryteria.
- **When** użytkownik otrzymuje propozycje i wybiera potrawę.
- **Then** otrzymuje przepis przygotowania oraz listę składników. Po zaznaczeniu brakujących składników może utworzyć listę zakupów, skopiować ją lub udostępnić jako tekst.

## Functional Requirements

### Dostęp

- FR-001: Użytkownik może korzystać ze wspólnego konta i wspólnych danych. Priority: must-have
  > Socrates: Osobne konta zwiększają zakres prac nad wspólnymi danymi; decyzja: uprościć MVP do wspólnego konta.

### Wybór potrawy

- FR-002: Użytkownik może podać liczbę osób i opcjonalnie wybrać kryteria dotyczące kuchni, mięsa, węglowodanów, rodzaju dania, temperatury i obróbki; w temperaturze i obróbce dopuszczalny jest wielokrotny wybór, w pozostałych kategoriach pojedynczy. Priority: must-have
  > Socrates: Łączenie wszystkich kryteriów może ograniczyć liczbę wyników; decyzja: zachować wszystkie kryteria.
- FR-003: Użytkownik może otrzymać do trzech pasujących propozycji z nazwą, szacunkowym kosztem całości zaokrąglonym w górę do wielokrotności 5 zł i czasem przygotowania. Priority: must-have
  > Socrates: Szacunki kosztu i czasu mogą być niedokładne; decyzja: zachować oba na liście propozycji.
- FR-004: Użytkownik może otrzymać informację o braku propozycji i wrócić do określenia kryteriów. Priority: must-have
  > Socrates: Obsługę braku wyników można uprościć do pustej listy; decyzja: zachować informację i powrót do kryteriów.
- FR-005: Użytkownik może wybrać potrawę i zobaczyć jej przepis oraz składniki. Priority: must-have
  > Socrates: Pełny przepis wymaga pozyskania i sprawdzenia treści; decyzja: zachować przepis i składniki w MVP.

### Lista zakupów

- FR-006: Użytkownik może zaznaczyć brakujące składniki i utworzyć z nich listę zakupów. Priority: must-have
  > Socrates: Zaznaczanie brakujących składników dodaje krok; decyzja: zachować ten sposób tworzenia listy.
- FR-007: Użytkownik może skopiować listę zakupów i udostępnić ją jako tekst z telefonu. Priority: must-have
  > Socrates: Trwały zapis listy zwiększa zakres; decyzja: zachować tylko kopiowanie i udostępnianie.

## Business Logic

Propozycja potrawy musi spełniać wszystkie wybrane kategorie kryteriów, przy czym w kategorii z wieloma wybranymi opcjami wystarczy dopasowanie do jednej z nich.

Użytkownik podaje liczbę osób i może wybrać kryteria kuchni, mięsa, węglowodanów, rodzaju dania, temperatury oraz sposobu obróbki. W temperaturze i sposobie obróbki można wybrać kilka opcji; w pozostałych kategoriach jedną. Wynikiem jest do trzech pasujących propozycji, a przy braku dopasowania użytkownik otrzymuje informację i może wrócić do kryteriów.

Szacunkowy koszt zaokrągla się w górę do najbliższej wielokrotności 5 zł; kwota będąca już wielokrotnością 5 zł pozostaje bez zmian. Przykłady: 9,99 zł → 10 zł; 10,00 zł → 10 zł; 10,01 zł → 15 zł; 12,50 zł → 15 zł.

## Non-Functional Requirements

- Aplikacja działa na telefonach z systemem Android 15 i nowszym.
- Przepis i lista zakupów są czytelne na telefonie bez powiększania i przewijania w poziomie; składniki można wygodnie zaznaczać palcem.

## Timeline acknowledgment

Użytkownik zaakceptował plan pięciu godzin tygodniowo przez pięć tygodni po omówieniu ryzyka przekroczenia i potrzeby stałego wysiłku.

## Non-Goals

- Historia potraw i oceny — nie są konieczne w pierwszej wersji.
- Trwały zapis listy zakupów — w MVP wystarczy kopiowanie i udostępnianie.
- Eksport PDF — odłożony na rzecz udostępniania tekstu.
- Filtr wysokobiałkowy i szczegółowe wartości odżywcze — poza pierwszą wersją.
- Działanie offline — nie jest wymagane w MVP.
- Wiele kont — MVP ogranicza się do wspólnego konta.

## Forward: tech-stack

- Koszt potrawy ma być szacowany przez LLM na podstawie danych o potrawie. Bez aktualnych cen wynik może odbiegać od rzeczywistości.
- Dobór technologii powinien uwzględnić aplikację przeglądarkową, korzystanie na Androidzie oraz wykorzystanie LLM. Konkretne technologie pozostają do wyboru po PRD.

## Quality cross-check

- Kwestie wskazane w kontroli dotyczące logowania, wersji Androida i prezentacji kosztu zostały rozstrzygnięte.

## Zmiana: spójny i przyjemny interfejs

### Problem i cel

Strona startowa oraz dashboard i dalsze ekrany nie pasują do siebie wizualnie, a obecna estetyka nie odpowiada użytkownikom. Wybór kryteriów wymaga uproszczenia, a podczas oczekiwania brakuje informacji o tym, co się dzieje.

Celem jest spójny, prosty i intuicyjny interfejs w całym przepływie, przyjemny w codziennym użyciu na telefonie. Prosty pixel art jest kierunkiem do sprawdzenia, nie przesądzonym wyborem; czytelność i wygoda mają pierwszeństwo.

### Zakres zmiany

- Ujednolicenie interfejsu od strony startowej przez wybór kryteriów, propozycje i przepis po listę zakupów.
- Formularz wyboru kryteriów krok po kroku, z ikonami i nazwami. Użytkownik może pominąć kroki, wrócić do wcześniejszych wyborów i szybko przejść do propozycji bez wybierania opcjonalnych kryteriów.
- Podczas oczekiwania na propozycje i generowanie przepisu użytkownik widzi komunikat oraz animację.
- Po zakończeniu oczekiwania może zabrzmieć dźwięk. Jest domyślnie włączony i można go wyłączyć na czas bieżącego korzystania; ustawienie nie musi przetrwać odświeżenia. Brak dźwięku nie blokuje odbioru widocznego wyniku.

### Zachowane zachowanie

- Obecne kryteria i zasady dopasowania, propozycje posiłków, przepis oraz lista zakupów pozostają dostępne.
- Wspólne konto i sposób dostępu pozostają bez zmian.
- Obsługa pozostaje prosta, a akceptowalny czas wykonywania działań nie powinien się pogorszyć.

### Kryteria sukcesu i czas

- Żona korzysta z aplikacji codziennie przez dwa tygodnie.
- Budżet zmiany: dwa tygodnie po pięć godzin; brak twardego terminu.

### Poza zakresem

- Nowe kryteria i zmiany zasad dopasowania posiłków — zmiana dotyczy interfejsu.
- Nowe konta i zmiany modelu dostępu — obecny model pozostaje bez zmian.
- Nowe funkcje przepisów i listy zakupów — obecne możliwości pozostają dostępne.

### Otwarte pytanie

- Jaką konkretną postać powinien mieć styl interfejsu po sprawdzeniu kierunku pixel art?
