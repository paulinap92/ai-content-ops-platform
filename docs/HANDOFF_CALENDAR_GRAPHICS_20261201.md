# CanariasCerca — handoff kalendarza i systemu grafik, 01.12.2026

Kod przygotowany do przeglądu i wdrożenia po akceptacji. W tej pracy nie wdrożono produkcji, nie scalono PR-ów i nie odpytywano Neon. Lokalne pliki etapu 6G w drugim katalogu pozostały nietknięte.

## Zakres

1. **Frontend PR #61**, istniejąca gałąź `feature/calendar-watercolors-20261130`, baza `production`: zachowane 12 ilustracji, niebieski kalendarz, poprawiony korpus kalendarza, dni tygodnia, weekendy, oznaczenia wydarzeń, dzisiejszego i wybranego dnia, legenda. Zmiana miesiąca automatycznie zmienia motyw. Mapa, filtry, lista wydarzeń i tryb historyczny pozostają dostępne. Poprawiono również błędne wyświetlanie jednej oficjalnej publikacji przy zerowej liczbie źródeł.
2. **Studio, gałąź `feature/cc-graphics-system-20261201`, baza `production`**: 11 oryginalnych plansz PNG, 51 zasobów, 9 kategorii, edytor warstw, 4 formaty PNG, uzupełnianie z treści i kanonicznych produktów danych, istniejący zapis grafiki i szkicu social media.

Dokumentacja systemu: [GRAPHICS_SYSTEM.md](GRAPHICS_SYSTEM.md). Zasoby i ich SHA-256: `content-agent-api/canarias_site/studio/graphics/catalog.json`.

## Wyniki weryfikacji

| Sprawdzenie | Wynik |
|---|---|
| Pełne `npm test` frontendu | PASS |
| Zachowanie kalendarza | 7 testów PASS |
| Przeglądarka kalendarza | 12 motywów, filtry łączone, wybór dnia, błąd i powrót, desktop i mobile, rzeczywiste WebGL — PASS |
| Python Studio | 86 PASS, 46 SKIP; pominięte istniejące testy wymagają osobnych baz testowych |
| Model treści i danych grafik | 4 PASS |
| Przeglądarka grafik | 51 kart otwiera edytor, 4 formaty PNG, dane zapisane wcześniej, obsługa błędu, szkic bez duplikacji, desktop/mobile — PASS |
| Istniejący visual Studio | PASS: wybór wpisu, edytor, zdjęcia, galeria, podgląd, zapis i publikacja w izolowanym teście |

Testy lokalne nie wymagają Dockera. Nie korzystają z produkcyjnej bazy. Browser QA kalendarza używa rzeczywistego kodu i geometrii wysp z repozytorium, z bazową warstwą offline; nie weryfikuje zewnętrznych kafli i hillshade. Wydarzenia w screenshotach są wyraźnie oznaczonymi przykładami testowymi. Grafiki danych używają zachowanego autentycznego wycinka z 26.11 i zachowują daty obserwacji/okres statystyczny.

## Kolejność wdrażania

1. **Istniejąca infrastruktura 6G**: oddzielnie zatwierdzić i wdrożyć przygotowaną wersję backendu udostępniającą `/api/regions/canarias/data/v1/environment/{resource}` oraz `/statistics/{key}`. To zależność trwającej centralizacji, a nie nowy pipeline tej zmiany. Dotychczasowy produkcyjny backend `8404d106…` nie ma tych tras. Nie uruchamiać importów/retencji ani innych operacji Neon w ramach wdrażania biblioteki grafik.
2. **Studio**: scalić nowy PR do `production`, ustawić istniejące `CANARIAS_API_URL` na origin kanonicznego backendu, wdrożyć usługę Studio. Nie ma nowych migracji bazy. Do samej galerii, ręcznej edycji i lokalnego eksportu kanoniczne API nie jest potrzebne; zapis grafiki/szkicu nadal korzysta z istniejącej konfiguracji mediów i bazy Studio.
3. **Frontend PR #61**: scalić do `production` i wdrożyć dotychczasowym mechanizmem hostingu. Frontend jest niezależny od nowego edytora i nie wymaga migracji bazy; można go również wydać osobno wcześniej.
4. **Krótka weryfikacja po wdrożeniu**: otworzyć kalendarz na komputerze i telefonie, zmienić miesiąc, sprawdzić filtry i mapę; w Studio wybrać ilustrację, wpisać tekst i pobrać PNG; następnie świadomie wykonać jeden odczyt wybranego produktu kanonicznego, sprawdzić źródło/datę i zapisać szkic. Wysłanie/publiczne opublikowanie posta pozostaje osobną decyzją.

## Powrót do poprzedniej wersji

- Frontend: przywrócić poprzedni deployment; nowe zmiany nie zmieniają danych wydarzeń ani mapy.
- Studio: przywrócić deployment z `4f671d2382068160e68f1faeca0902e5a17096c7`. Nie usuwać zapisanych mediów ani szkiców; nowa wersja nie wprowadza schematu wymagającego cofania migracji.

## Materiały do akceptacji

- [Kalendarz desktop](https://github.com/paulinap92/canarias-frontend/blob/feature/calendar-watercolors-20261130/docs/qa/calendar/calendar-desktop-december.png)
- [Kalendarz mobile](https://github.com/paulinap92/canarias-frontend/blob/feature/calendar-watercolors-20261130/docs/qa/calendar/calendar-mobile-december.png)
- [Galeria, edytor i wyeksportowane PNG](qa/graphics/README.md)

Zakres akceptacji obejmuje te dwie zmiany kodu i kolejność wydania. Nie wykonano wdrożenia produkcyjnego.
