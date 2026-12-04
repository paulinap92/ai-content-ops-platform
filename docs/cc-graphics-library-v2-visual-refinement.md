# Studio V2 — końcowe dopracowanie wizualne

PR #13, gałąź `feature/cc-graphics-library-v2-20261203`. Wersja porównawcza: `478d8b2f3513a575292aa1464b4096ea6deaed6d`, której 5 kontroli CI zostało zaakceptowanych. Zakres tej aktualizacji: wygląd, przezroczyste kopie ilustracji, miniatury i regresja zmienionych funkcji. Bez merge i wdrożenia.

## Odbiór wszystkich 30 projektów

[Otwórz interaktywne zestawienie 30 porównań](qa/graphics-v2-polish/review.html) — **oryginalny zaakceptowany projekt → implementacja 478d8b2f → poprawiona implementacja**.

[Przykładowe porównania: ¿Sabías que?, Meteorología, Watercolor](qa/graphics-v2-polish/review-highlights.jpg).

Każdy projekt ma osobny duży JPG w [comparisons/](qa/graphics-v2-polish/comparisons/) i pełnowymiarowy PNG poprawionej wersji w [after/](qa/graphics-v2-polish/after/). W HTML obrazy są osadzone w pliku; można filtrować zestawienie i otwierać nietknięty oryginał. Dla Calimy pokazano odpowiadający jej fragment planszy zbiorczej, a dla przykładu miesięcznego oryginalną ilustrację grudnia. Całe plansze źródłowe pozostały zachowane.

Obie implementacje renderują te same treści z `visual-cases.json`; poprzedni renderer jest odczytywany z wersji bazowej. Nie porównujemy pustej poprzedniej wersji z poprawioną wersją zawierającą inne treści. Liczby z kolumny oryginału są poglądowymi elementami zaakceptowanej koncepcji i nie zostały przepisane jako dane. Pogoda, calima, sejsmika i statystyki w porównaniach pochodzą z istniejących zapisanych odpowiedzi źródłowych. Szablon morski pozostaje bez wymyślonych wartości. Porównania służą ocenie projektu, nie automatycznej publikacji.

## Co poprawiono

- Każdy z 30 szablonów ma jawne powiązanie z konkretnym oryginałem oraz opis charakterystycznej kompozycji w `reference-map.json`.
- Zamiast uniwersalnych pasów ilustracji zastosowano pełniejsze kompozycje i oryginalne ramy: narożniki, botanikę, architekturę, krajobrazy, fale, plakaty i elementy przy krawędziach.
- Przygotowano **32 dodatkowe PNG z przezroczystością**: oba dotychczasowe zestawy sylwetek i symboli. Usunięcie tła zmienia wyłącznie kanał alfa; wartości RGB są identyczne z plikiem źródłowym. Zachowano wszystkie oryginały.
- Przygotowano 30 ram z oryginalnych pikseli, 8 odseparowanych piktogramów i fragment oryginalnej faktury papieru vintage. Usunięto z ram napisy, przykładowe wartości i poglądowe mapy, które nie mogą zastępować edytowalnej treści.
- Logo jest większe, ma poprawne proporcje i okrągłe wycięcie zamiast widocznego prostokąta. Zmieniono hierarchię i wielkości tytułów, liczb, opisów oraz kart. Metadane mają czytelne podłoże zamiast nakładać się bezpośrednio na krajobraz.
- Lokalne kroje Archivo Black i Satisfy, wraz z istniejącymi krojami szeryfowymi i tekstowymi, odtwarzają ciężkie nagłówki, pismo odręczne, charakter vintage i typografię danych. Fonty i ich licencje są w repozytorium; przeglądarka nie pobiera ich z zewnętrznego serwisu.
- Zachowano siedem różnych stylistyk: Minimal, Flat, Vintage, Photo, Watercolor, Data i AI Generic. Zmiana stylu zachowuje treść i położenie warstw. AI Generic wykorzystuje istniejącą ilustrację i nie uruchamia AI.
- Meteorología, Calima, Actividad sísmica, Estado del mar, ¿Sabías que…? i Observatorio mają większe liczby, oryginalne piktogramy, karty danych i odrębne układy. Agenda i plany obsługują rozdzielone karty treści zamiast jednego jednolitego bloku.
- Wszystkie wcześniejsze warstwy i funkcje pozostały. Edytor udostępnia obecnie **25 warstw**, w tym dodatkowe etykiety, wartości i jednostki kart, ramę oraz piktogramy. Pozostają edytowalne teksty, dane, daty, zdjęcia, GeoJSON, dane wykresu, pozycje, rozmiary, kadrowanie, obrót, krycie i widoczność.

## Dane pozostają prawdziwe i edytowalne

Dodatkowe pola pogodowe korzystają wyłącznie z tej samej odpowiedzi i tego samego punktu co wybrany pomiar. Nie mieszamy stacji, jednostek ani pomiarów. Zakres temperatur jest pokazywany tylko wtedy, gdy istniejący produkt zawiera `forecast_context.temperature_min` i `temperature_max`; opisy rozróżniają wartość aktualną i zakres modelu. Nie powstaje fikcyjna prognoza na następne dni. Braki pozostają brakami.

Wartości główne mają czytelny zapis hiszpański, ale surowe pola edytora i wartości źródłowe pozostają niezmienione. Formatowanie nie zaokrągla małego niezerowego odczytu do zera ani nie uszkadza dużej ręcznie wpisanej liczby całkowitej. Wszystkie wartości kart można zmienić osobno.

Szablony liczbowe nadal wymagają wartości, daty i źródła. Błąd źródła lub zmiana zakresu usuwa stare dane pochodne. Mapa przyjmuje rzeczywisty GeoJSON albo własny obraz. W dwóch szablonach mapowych bez załadowanej geometrii widoczna jest oryginalna dekoracyjna sylwetka wyspy; po podaniu GeoJSON zastępuje ją właściwa warstwa danych. Nie dodano fikcyjnych punktów, granic ani skali geograficznej. Szablon morski pozostaje do ręcznego uzupełnienia ze źródłem i datą; nie powstał nowy importer.

## Zachowanie biblioteki i lekkie miniatury

| Element | Stan |
| --- | ---: |
| Nietknięte oryginały | 108/108 |
| Dotychczasowe ilustracje i ich metadane | 114/114 |
| Zachowane szablony | 30/30 |
| Style / formaty publikacji | 7 / 4 |
| Dodatkowe przezroczyste kopie sylwetek i symboli | 32 |
| Miniatury oryginałów i ilustracji | 222 pozycje |
| Gotowe miniatury renderowanych szablonów | 30 |

Miniatury są osobnymi WebP. Łącznie zajmują około **4,7 MB** dla oryginałów i ilustracji oraz **0,55 MB** dla szablonów. Współdzielone obrazy nie są powielane fizycznie. Galeria ładuje lekkie podglądy, a edytor, otwarcie oryginału i eksport korzystają z pełnych plików. Zrezygnowano z wykonywania w przeglądarce 30 pełnowymiarowych renderów tylko po to, aby wyświetlić galerię. Zachowano lazy loading, kategorie i 19 kolekcji plansz.

Te liczby opisują rozmiary plików, nie nowy benchmark. Oryginały nie zostały skompresowane ani przeskalowane.

## Regresja

- **10 testów JS — PASS**: modele, zachowanie danych, wszystkie formaty i style, granice warstw, bezpieczne formatowanie liczb i dodatkowe pola tego samego pomiaru.
- **25 testów Python — PASS**: integralność 108 oryginałów i 114 ilustracji, zachowanie 51 najstarszych pozycji, piksele wycinków, nowe przezroczystości i ramy, miniatury, autoryzacja, allowlista plików, pełny lokalny profil i nawigacja.
- **Biblioteka — PASS**: otwarcie wszystkich 114 pozycji, cztery formaty, rzeczywiste zapisane produkty, błędy źródeł, zapis szkicu Social Media i brak powtórnego zapisu.
- **Edytor strony — PASS**: nawigacja, treści, przełączniki, zachowanie szkicu i linki do właściwych rekordów.
- **Pełna kontrola V2 — PASS**: 108 oryginałów, 30 szablonów × 4 formaty, edycja 25 warstw, osiem wysp, siedem stylów, źródła treści, miesiące i mobile 390 px. **136 porównań podglądu z odkodowanym PNG ma identyczne piksele.**
- Sprawdzono osobno porównania miesięczne oraz mapowe; brakujące dane nie zostały zastąpione fikcyjnymi wartościami.
- Bez płatnych wywołań AI, zapisów produkcyjnych, automatycznej publikacji i lokalnych przebudów Docker.

Dowody są w [docs/qa/graphics-v2-polish/](qa/graphics-v2-polish/). Odbiór techniczny nie zastępuje Twojej oceny wyglądu. Zestawienie wszystkich 30 projektów jest przygotowane do tej oceny. Stan CI nowej głowy należy sprawdzić w PR #13; zaakceptowane 5/5 dotyczy wersji 478d8b2f.

## Narzędzia i odtworzenie

`tools/prepare_cc_graphics_visual.py` przygotowuje dodatkowe wersje PNG, ramy i podglądy bez modyfikowania źródeł. Wymaga Pillow, NumPy i SciPy tylko podczas przygotowania zasobów; nie są to nowe zależności wykonawcze Studio. `graphics-visual-compare.browser.mjs` renderuje te same dane w poprzedniej i poprawionej implementacji. `tools/build_cc_visual_review.py` buduje zestawienie i gotowe WebP szablonów. Przeglądarkowa regresja działa na serwerze loopback z fixtures.

Pliki fontów mają dołączone licencje: Archivo Black — SIL Open Font License; Satisfy — Apache 2.0. Źródła: [Archivo Black](https://github.com/google/fonts/tree/main/ofl/archivoblack) i [Satisfy](https://github.com/google/fonts/tree/main/apache/satisfy).

Nie wykonano merge, wdrożenia, zmian planów ani operacji na produkcyjnej bazie. `production`, PR #12, backend, Observatorio i pozostałe repozytoria pozostają poza zakresem. Kolejna decyzja należy do Ciebie: akceptacja wyglądu. Merge i wdrożenie wymagają osobnej zgody.

## Powiązanie każdego szablonu z oryginałem

| Szablon | Oryginał / cechy odtworzone |
| --- | --- |
| `news-editorial` | Paisaje editorial, titular alto y composición a sangre |
| `news-photo` | Marco floral y fotografía destacada |
| `event-island` | Banderines, silueta grande, tarjetas de fecha y lugar |
| `event-minimal` | Invitación con palmera y arquitectura en los bordes |
| `agenda-week` | Agenda vertical, siete líneas y motivos insulares |
| `weekend-plans` | Tres propuestas, ilustraciones y tarjetas separadas |
| `map-flat` | Mapa con ficha lateral y zócalo de paisaje |
| `map-color` | Atlas colorido, mar de fondo y tarjetas de datos |
| `fact-flat` | Silueta central, cifra protagonista y acento amarillo |
| `fact-vintage` | Papel cálido, tipografía editorial y paisaje completo |
| `weather-card` | Botánica en esquinas, iconos y tarjetas meteorológicas |
| `weather-landscape` | Meteorología vintage y datos junto a la isla |
| `calima-card` | Paisaje cálido de calima y tarjetas de lectura · fragmento central de la plancha original |
| `seismic-card` | Mapa, tarjetas de magnitud y paisaje volcánico |
| `marine-card` | Oleaje, temperatura y viento; costa y faro |
| `observatorio-chart` | Cabecera ilustrada, tarjetas y gráfico legible |
| `observatorio-number` | Composición estadística y paisaje integrado |
| `gastronomy` | Gastronomía protagonista, composición sin recortes en bandas |
| `tourism-guide` | Costa y excursiones integradas en la ficha |
| `seasonal-festival` | Carnaval, color y retrato a sangre |
| `month-editorial` | Diciembre: ilustración original del mes en la plancha estacional |
| `universal-minimal` | Drago en el lateral y texto con espacio equilibrado |
| `universal-flat` | Sol, mar, flores y tarjeta central de pincel |
| `universal-vintage` | Balcón, marco antiguo y paisaje volcánico |
| `universal-photo` | Fotografía con marco y titular editorial al pie |
| `universal-watercolor` | Marco acuarela, flores, palmas y costa continua |
| `universal-data` | Gráfico grande y lenguaje gráfico atlántico |
| `universal-ai-generic` | Collage original de viaje, sin nueva generación |
| `discover-island` | Ficha insular, silueta y paisaje botánico |
| `island-symbol` | Siluetas cromáticas originales y símbolos independientes |
