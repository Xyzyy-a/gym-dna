# GYM DNA — wydanie konkursowe

## Zobacz aplikację
Otwórz dołączony samodzielny plik HTML w przeglądarce. Nie wymaga konta, serwera ani połączenia z Hevy. Przełącz między Pattern demo, Fixed routine demo i Coach demo. Wszystkie zestawy są całkowicie syntetyczne. Zmiana scenariusza resetuje eksperymenty demonstracyjne. W Pattern demo kliknij „Zobacz dowody”, przejrzyj kontrolę dowodów, zaplanuj eksperyment i kliknij „Symuluj kolejny trening” lub „Symuluj wszystkie osiem”. Wybierz także przypadek zerowy i nieporównywalny. Symulacja jest odizolowana od historii treningów i Coacha. W Coach demo kliknij Has my progress stalled? oraz Should I change an exercise? Zobacz dowody dla każdego ruchu. W Plan Lab wybierz cel, poziom, sprzęt, dni i kliknij Generate draft. Edytuj ćwiczenia, zapisuj i eksportuj szkice. Plan nie zmienia planów Hevy. Przed zapisem potwierdź, że to propozycja dla zdrowych dorosłych.

## Uruchom aplikację lokalnie
Rozpakuj ZIP, wejdź do katalogu gym-dna, użyj Node.js 22+.
```bash
npm ci
npm run dev
```
Otwórz http://localhost:3000. Bez konfiguracji OAuth aplikacja działa w trybie demo.
```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Przygotuj zgłoszenie
1. Sprawdź aktualne zasady, kwalifikowalność i termin na https://www.hevyapp.com/labs/rules/.
2. Utwórz repozytorium i umieść w nim zawartość katalogu gym-dna. Nie dodawaj pliku .env z prawdziwymi wartościami.
3. Załóż projekt Supabase i zastosuj migrację zgodnie z README.
4. Uzyskaj rejestrację aplikacji OAuth Hevy, używając dokumentacji https://developers.hevy.com/authentication.
5. Opcjonalny model AI jest domyślnie wyłączony. Aktywacja dopiero po zatwierdzeniu Hevy i sprawdzeniu prywatności dostawcy (docs/COACH.md). Coach lokalny działa bez klucza.
6. Wdróż repozytorium na Vercel. Ustaw zmienne środowiskowe wyłącznie w panelu serwera według .env.example i README. Zarejestruj dokładny adres callback.
7. Uzupełnij prawdziwe dane operatora oraz zweryfikuj opis prywatności. Przejdź realne testy dwóch kont, zgody, importu, aktualizacji, odłączenia i usunięcia danych.
8. Do formularza konkursowego dodaj repozytorium, działający adres HTTPS, trzy wybrane zrzuty z docs/judge-screenshots oraz opis z docs/SUBMISSION.md. Wybierz Best Insight.

## Ważne
Kod i demonstracja zostały przetestowane. Nie uzyskano dostępu OAuth projektu ani nie zweryfikowano produkcyjnego wdrożenia. Nie zgłaszaj pliku HTML jako działającej integracji. Szczegóły metody i testów znajdziesz w docs/ i TESTING.md.

## Zmiana języka
Na górnym pasku wybierz **PL · Polski** lub **EN · English**. Angielski jest domyślny dla jurorów. Zmiana języka nie resetuje bieżącego ekranu ani edycji planu. Wybór zostaje zapamiętany w przeglądarce (jeżeli pamięć lokalna jest dostępna).

## Audyt konkursowy
Najważniejsze ustalenia, poprawki, źródła zasad i pozostałe blokery: docs/CONTEST_AUDIT.md. Scenariusz dla jurora: docs/JUDGE_WALKTHROUGH.md. Termin w Polsce: 17 stycznia 2027, 08:59. Regulamin: ukończone 18 lat.

## Test przy stałej kolejności
Wybierz „Demo stałej kolejności”. Karta „Przy tym samym ciężarze” pokazuje ostatnią kwalifikującą się serię i do pięciu porównywalnych poprzednich serii. Jeśli wcześniejszych sesji jest mniej niż trzy, aplikacja pokazuje licznik. Pojedynczy wynik nie przesądza o stagnacji.

Wybierz „Porównaj dwie kolejności”, zapisz eksperyment i ustaw „Nieporównywalne sesje”. Po symulacji ośmiu sesji rozwiń „Dlaczego sesje nie mają pary?”. W tym przykładzie różnica wynosi więcej niż jedno powtórzenie. Wynik pozostaje nierozstrzygający. Symulacja pokazuje sposób obliczeń na wygenerowanych danych.
