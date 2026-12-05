# Repository Guidelines

Obiadek is a family meal-planning web application; its product requirements are in @context/foundation/prd.md and its current stack is described in @README.md. Planned product behavior is not necessarily implemented yet.

## Hard rules and commands

- Archived changes in `context/archive/` are immutable. `/10x-archive` may move a completed change into that directory; do not modify it after the move. Open a new change with `/10x-new` instead.
- Preserve `context/` during scaffolding. For file collisions, retain the existing file and place the starter copy alongside it with the `.scaffold` suffix; merge `.gitignore` by appending unique lines.
- Keep `SUPABASE_URL` and `SUPABASE_KEY` server-only; configure local `.env` and `.dev.vars` as described in @README.md. Do not expose credentials in client code.
- See @package.json for development and verification scripts and @README.md for smoke test prerequisites.

## Structure and conventions

- See @README.md for the project structure. `src/lib/` and `src/styles/` hold shared server helpers and styles.
- Add protected route prefixes to `PROTECTED_ROUTES` in @src/middleware.ts. Supabase client creation is in @src/lib/supabase.ts.
- Use the `@/` alias for `src/` imports; see @tsconfig.json. Lint and formatting configuration: @eslint.config.js and @.prettierrc.json.

## Verification and deployment

- See @.github/workflows/ci.yml for CI checks and @README.md for smoke testing and deployment.
- The bootstrap handoff is @context/foundation/tech-stack.md; verification records belong in `context/changes/bootstrap-verification/`.
<!-- BEGIN @przeprogramowani/10x-cli -->

## Zestaw narzędzi AI 10xDevs — Moduł 2, Lekcja 3

Przed scaleniem przejrzyj kod wygenerowany przez AI za pomocą **łańcucha przeglądu implementacji**:

```
/10x-implement -> /10x-impl-review -> triage -> (/10x-lesson | fix | skip | disagree)
```

`/10x-impl-review` jest głównym tematem lekcji. Przegląd jest bramką jakości, a nie poleceniem naprawienia każdego znaleziska.

### Router zadań — od czego zacząć

| Umiejętność | Użyj jej, gdy |
| --- | --- |
| **Przegląd kodu (główny temat lekcji)** | |
| `/10x-impl-review <change-id>` | Zaimplementowałeś kod i chcesz przeprowadzić ustrukturyzowany przegląd przed scaleniem. Umiejętność sprawdza zgodność z planem, dyscyplinę zakresu, bezpieczeństwo i jakość, architekturę, spójność wzorców oraz kryteria sukcesu, a następnie przedstawia znaleziska do triage. |
| **Rezultat powtarzającej się lekcji** | |
| `/10x-lesson` | Znalezisko ujawnia powtarzającą się regułę projektu lub wzorzec błędów agenta. Zapisz je w `context/foundation/lessons.md` zamiast traktować jako jednorazową notatkę. |

### Dyscyplina triage

- Severity określa, jak poważne jest znalezisko. Impact określa, jak duże znaczenie ma teraz decyzja.
- Prawidłowe rezultaty: napraw teraz, napraw inaczej, pomiń, zaakceptuj jako ryzyko, zapisz jako powtarzającą się regułę (`/10x-lesson`), nie zgódź się.
- Napraw krytyczne znaleziska. Nie poświęcaj godzin na obserwacje o niskim wpływie tylko dlatego, że agent je znalazł.
- Świadome pomijanie znalezisk o niskim wpływie jest prawidłowym wynikiem przeglądu, a nie zaniedbaniem.
- Jeśli nie zgadzasz się ze znaleziskiem, zapisz dlaczego. Błędne rozumowanie agenta również jest sygnałem.

### Granice przeglądu

- Ta lekcja dotyczy przeglądu zaimplementowanego kodu. Nie tworzy planu, nie wykonuje nowych faz ani nie uczy przeglądu CI.
- Strategia testowania i bramki jakości są wprowadzane w Module 3.
- W tej lekcji nie używaj `/10x-contract` jako wyniku triage.

### Ścieżki używane przez tę lekcję

- `context/changes/<change-id>/plan.md` — oczekiwany kontrakt implementacji
- `context/changes/<change-id>/reviews/` — wynik przeglądu
- `context/foundation/lessons.md` — powtarzające się lekcje

Umiejętności nie mogą zapisywać do `context/archive/`. Zarchiwizowane zmiany są niezmienne; jeśli rozwiązana ścieżka docelowa zaczyna się od `context/archive/`, przerwij z komunikatem: „Ta zmiana jest zarchiwizowana. Zamiast tego otwórz nową zmianę za pomocą `/10x-new`.”

<!-- END @przeprogramowani/10x-cli -->
