# Wybór potrawy i odczyt przepisu — brief planu

> Pełny plan: `context/changes/choose-meal-recipe/plan.md`

## What & Why

Rodzina wybierze jedną z proponowanych potraw i odczyta jej przepis wraz ze składnikami dla wskazanej liczby osób. To realizuje FR-005 i przygotowuje kolejną zmianę dotyczącą listy zakupów.

## Starting Point

Chroniony panel generuje przez OpenRouter do trzech propozycji zawierających nazwę oraz szacunkowe koszt i czas. Przepisy nie są generowane ani przechowywane; istniejące tagi nie dowodzą rzeczywistego składu dań.

## Desired End State

Po wyborze propozycji użytkownik widzi składniki z ilościami, numerowane kroki i oznaczenie, że przepis wygenerowała AI. Może wrócić do tych samych propozycji lub zachowanych kryteriów; błędy generowania nie usuwają wyników. Widok jest czytelny na telefonie.

## Key Decisions Made

| Decyzja | Wybór | Dlaczego |
| --- | --- | --- |
| Źródło przepisu | Generowanie przez OpenRouter po wyborze | Wykorzystuje istniejącą integrację dla dowolnej propozycji. |
| Wiarygodność | Widoczne oznaczenie generowania przez AI | Walidacja formatu nie dowodzi poprawności przepisu. |
| Kontekst | Nazwa potrawy i pierwotne kryteria z liczbą osób | Przepis ma odpowiadać wyborowi i wielkości rodziny. |
| Przechowywanie | Stan przeglądarki, bez trwałego zapisu | Wystarcza dla bieżącego przepływu; odświeżenie usuwa stan. |
| Następny etap | Lista zakupów poza zakresem | Roadmapa przewiduje ją w S-04. |

## Scope

**W zakresie:** wybór propozycji; generowanie i walidacja przepisu; składniki i przygotowanie; błędy, powroty, dostępność i mobilność.

**Poza zakresem:** weryfikowany katalog i gwarancja poprawności kulinarnej; lista zakupów, udostępnianie, trwały zapis, historia i offline.

## Architecture / Approach

Panel przekazuje nazwę i zachowane kryteria do uwierzytelnionej operacji serwerowej. Serwer waliduje niezaufane wejście, wywołuje OpenRouter z ograniczeniem czasu i ścisłym schematem, a przed odpowiedzią sprawdza strukturę przepisu. Przeglądarka renderuje treść jako tekst; klucz pozostaje na serwerze. Klient nie dowodzi serwerowi, że nazwa była jedną z wcześniejszych propozycji.

## Phases at a Glance

| Faza | Rezultat | Główne ryzyko |
| --- | --- | --- |
| 1. Kontrakt i generowanie przepisu | Walidowany przepis i chroniona operacja | Poprawny format nie gwarantuje prawdziwości treści. |
| 2. Wybór i widok przepisu | Mobilny wybór, odczyt, powroty i błędy | Opóźniona odpowiedź nie może nadpisać bieżącego widoku. |
| 3. Weryfikacja przepływu | Testy oraz sprawdzenie pełnej ścieżki w przeglądarce | Rzeczywista jakość zależy od odpowiedzi modelu. |

**Warunki wstępne:** działający dostęp do wspólnego konta, serwerowy klucz OpenRouter i model obsługujący structured outputs.
**Szacowany nakład:** średni; trzy fazy, rzeczywisty czas zależy od konfiguracji i ręcznej oceny odpowiedzi modelu.

## Open Risks & Assumptions

- Model może podać błędny, niebezpieczny lub niespójny z kryteriami przepis mimo poprawnego formatu; oznaczenie AI nie jest weryfikacją kulinarną.
- Koszt i dostępność generowania zależą od dostawcy. Nie przechowujemy przepisu po odświeżeniu strony.

## Success Criteria (Summary)

- Po wybraniu propozycji zalogowany użytkownik widzi przepis dla wskazanej liczby osób, w tym składniki i kroki.
- Widok oznacza treść AI, działa na telefonie i pozwala wrócić bez utraty kryteriów lub propozycji.
- Błędy, nieprawidłowe odpowiedzi i wygaśnięcie sesji są obsługiwane bez ujawniania sekretów.
