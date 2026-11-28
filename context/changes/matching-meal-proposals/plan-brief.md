# Pasujące propozycje obiadu — brief planu

> Pełny plan: `context/changes/matching-meal-proposals/plan.md`

## What & Why

Zalogowana rodzina poda liczbę osób i preferencje, aby otrzymać do trzech propozycji obiadu wraz z czasem i orientacyjnym kosztem całkowitym. To S-02 na drodze do wyboru przepisu i listy zakupów.

## Starting Point

Istnieje chroniony panel i uwierzytelnianie Supabase, ale nie ma formularza potraw, danych domenowych ani integracji LLM.

## Desired End State

Formularz działa na telefonie, zwraca propozycje zgodne z zadeklarowanymi kryteriami i pozwala wrócić do zachowanych ustawień. Pusty wynik modelu jest odróżniony od błędu usługi; szacunki są wyraźnie oznaczone.

## Key Decisions Made

| Decyzja | Wybór | Dlaczego |
| --- | --- | --- |
| Źródło danych | Generowanie przez OpenRouter | Wybór użytkownika; bez katalogu potraw. |
| Koszt | Całość dla liczby osób; aplikacja zaokrągla do 5 zł | Wybór użytkownika i reguła PRD. |
| Wybór wyników | Losowo spośród poprawnych kandydatów odpowiedzi | Wybór użytkownika; brak gwarancji reprezentowania wszystkich dań. |
| Kontrakt | Schemat JSON, walidacja i weryfikacja tagów na serwerze | Ograniczenie wadliwych odpowiedzi; nie potwierdza rzeczywistego składu. |
| Konfiguracja | Sekretny klucz serwerowy, konfigurowalny model | Klucz nie trafia do przeglądarki; model można zmienić. |

## Scope

**W zakresie:** formularz sześciu kategorii, wywołanie LLM, walidacja, losowanie, koszt, wyniki i stany błędu.

**Poza zakresem:** przepisy, lista zakupów, katalog, historia, aktualne ceny i gwarancja poprawności treści LLM.

## Architecture / Approach

Chroniony panel wysyła kryteria jako `FormData` przez `fetch` do serwerowej operacji i zachowuje je w stanie strony; podczas żądania blokuje ponowne wysłanie. Serwer waliduje wejście, pobiera kandydatów z OpenRouter i waliduje odpowiedź, a następnie zwraca JSON z maksymalnie trzema propozycjami albo kodem błędu. Przepływ wymaga JavaScript; przeglądarka nigdy nie otrzymuje klucza.

## Phases at a Glance

| Faza | Rezultat | Główne ryzyko |
| --- | --- | --- |
| 1. Kontrakt kryteriów i integracja OpenRouter | Walidacja, koszt i serwerowy klient LLM | Zgodność wybranego modelu ze structured outputs. |
| 2. Formularz i wyniki na chronionym panelu | Mobilny przepływ i komunikaty | Model może błędnie opisać danie lub nie wygenerować istniejącego dopasowania. |

**Warunki wstępne:** konto OpenRouter z kluczem i dostępem do zgodnego modelu; lokalna konfiguracja Supabase.
**Szacowany nakład:** dwie fazy; rzeczywisty czas zależy od przygotowania konta i jakości odpowiedzi modelu.

## Open Risks & Assumptions

- Deklarowane tagi modelu można sprawdzić względem kryteriów, lecz nie stanowią niezależnego dowodu składu potrawy.
- Pusty wynik oznacza wyłącznie, że model nie wygenerował propozycji; ceny nie są aktualnymi ofertami sklepów.
- Koszt i dostępność modelu zależą od OpenRouter; domyślny model można skonfigurować.

## Success Criteria (Summary)

- Zalogowany użytkownik podaje liczbę osób i kryteria, widzi do trzech propozycji oraz może zmienić ustawienia.
- Koszt jest zaokrąglony zgodnie z PRD; błędy dostawcy nie są mylone z brakiem wyników.
- Formularz i wyniki pozostają czytelne na telefonie; klucz OpenRouter pozostaje na serwerze.
