# CanariasCerca Studio — biblioteka grafik V2

> Raport poniżej opisuje wersję techniczną `478d8b2f`. Końcowe dopracowanie wyglądu i wszystkie 30 porównań są opisane w [odbiorze wizualnym](cc-graphics-library-v2-visual-refinement.md).

Stan: implementacja i lokalny odbiór zakończone 4 grudnia 2026. PR #13 pozostaje Draft; bez merge i bez wdrożenia.

Repozytorium: `paulinap92/ai-content-ops-platform`. Gałąź: `feature/cc-graphics-library-v2-20261203`. Punkt wyjścia: `d25a047c2f07bdf4bbae08c65206370ce36827eb`; bazowa produkcja: `2c647d28f7083a1c50b53003eb77f5a368254de1`. Commit implementacji: `828c45c6cdce27e8a116ca9d85f19ec9a2b5c106`; końcowy commit raportów i korekt jest głową PR #13.

## Wynik importu

| Element | Wynik |
| --- | ---: |
| Oryginały PNG w archiwum i katalogu | 108 |
| Kolekcje tematyczne oryginałów | 19 |
| Nowe pliki oryginałów | 97 |
| Oryginały już obecne, pominięte po SHA-256 | 11 |
| Wcześniejsze pozycje biblioteki zachowane bez zmiany metadanych i plików | 51/51 |
| Przygotowane ilustracje z archiwum | 28 |
| Dodatkowe wydzielone ilustracje | 35 |
| Nowe samodzielne ilustracje łącznie | 63 |
| Wszystkie pozycje biblioteki ilustracji | 114 |
| Edytowalne warianty szablonów | 30 |
| Odrębne kompozycje warstw | 24 |
| Rodziny szablonów | 18 |
| Style | 7 |

Pobrano dokładnie `/CanariasCerca-Grafiki/CanariasCerca-Biblioteka-v2.zip`, identyfikator `file_00000000b92c81f4a27c2928c7ec2a6f`. Archiwum: 244 741 361 B; SHA-256 `77c27acd589ba50c622edfdddc470de9cb4467f6f86050319853aa8f0d04ccc6`.

Importer `tools/import_cc_graphics_v2.py` najpierw uruchomiono w dry-run. Plan: 97 oryginałów + 28 ilustracji, 219 219 868 B zapisu. Po zastosowaniu ponowny plan wykazał **0 nowych plików i 0 B zapisu**. Zachowano wszystkie 51 wcześniejszych wpisów; usuwanie historycznych wpisów nie było częścią deduplikacji. Dodatkowy deterministyczny ekstraktor `tools/extract_cc_graphics_v2.py` wydziela 35 fragmentów oryginalnych plansz, bez malowania, ponownego generowania, zmiany kolorów lub resamplingu. Test porównuje każdy z 63 nowych wycinków piksel po pikselu z odpowiednim pełnowymiarowym oryginałem.

Dodatkowe ilustracje obejmują m.in. papas con mojo, mojos, gofio, queso, plátano, barraquito, bienmesabe, ropa vieja, almogrote i miel de palma; plaże, baseny naturalne, wybrzeże, mirador i senderismo; Carnaval, romería, muzykę i Navidad; oryginalne fragmenty akwarelowe i vintage. Osiem kolorowych sylwetek i symbole pochodzą z dostarczonych plansz.

Oryginały są oddzielone od ilustracji i eksportów: osobna rozwijana sekcja z filtrem 19 kolekcji. Pełne plansze zawierające przykładowe liczby, mapy, teksty i wygenerowane logotypy pozostają materiałami referencyjnymi, a nie gotowymi tłami do publikacji. Edytor korzysta z istniejącego oficjalnego logo Studio. Nie dodano żadnych zamienników ilustracji w SVG/CSS.

## Edytor

Zachowano pełną aplikację Studio. Rozszerzenie jest w jej dotychczasowej zakładce Plantillas; nie wprowadzono profilu monitor-local. Przeanalizowano jako referencję `backend/news/static/news/social_graphics.js` w `paulinap92/blizej-walencji`: osobne kompozycje, oryginalne motywy, edytowalny tekst, lokalne zdjęcia i eksport z tego samego canvas, bez nadpisywania ręcznie zmienianego opisu posta.

Niezależne selektory: źródło treści, kategoria, szablon, wyspa, ilustracja, dekoracja, styl i format. Kategoria filtruje propozycje oraz ustawia edytowalny rótulo, nie zmieniając wybranego szablonu ani stylu. Zmiana ilustracji nie przestawia źródła treści ani wyspy. Style: Minimal, Flat, Vintage, Photo, Watercolor, Data i AI Generic. AI Generic wykorzystuje istniejącą ilustrację; jego wybór nie uruchamia AI.

Każdy szablon udostępnia 15 oddzielnych warstw: rótulo, tytuł, opis/agenda, wartość, jednostka, data, miejsce, źródło, link, ilustracja, fotografia, oryginalna sylwetka, dekoracja, mapa i wykres. Warstwy niepotrzebne w danej kompozycji są puste lub ukryte. Można zmieniać treść, widoczność, pozycję, szerokość i wysokość; dla tekstu także rozmiar i kolor, a dla ilustracji kadrowanie, krycie i obrót. Obsługiwane są przesuwanie myszą/dotykiem i strzałkami. Cztery formaty: Instagram 1080×1350, Facebook 1200×630, WhatsApp 1080×1080 i Stories 1080×1920.

Automatyczne uzupełnianie korzysta z istniejących zapisanych rekordów Noticias, Eventos, Lugares i Rutas oraz ograniczonego adaptera kanonicznego dla pogody, calimy, sejsmiki i Observatorio. Tygodniowa agenda korzysta z rzeczywistych wydarzeń, również na granicy miesiąca. Miesiąc ilustracji zachowuje wybraną kolekcję; oba zestawy miesięczne pozostają w bibliotece.

Wartość, jednostka, data, punkt, źródło i definicja statystyki pozostają rozdzielone. Nie dodano importerów, uśredniania punktów, domyślnych zer ani wymyślonych danych. Szablony liczbowe wymagają wartości, daty i źródła również przy niezależnym źródle treści ustawionym na Noticias. Błąd odczytu lub zmiana zakresu usuwa stare dane pochodne. Wykresy obsługują do 32 edytowalnych wartości z etykietą; błędny JSON blokuje eksport i nie zachowuje poprzedniego wykresu. Automatyczny wykres przedstawia wybrany rzeczywisty pomiar — nie tworzy sztucznego trendu.

Mapy są osobnymi warstwami: współrzędne rekordu, edytowalny GeoJSON Point/LineString/Polygon albo własny PNG/JPEG/WebP. Limit: 64 obiekty i 2048 współrzędnych. Nie wykorzystuje się poglądowych geometrii z plansz jako map geograficznych. Warstwa fotograficzna może pochodzić z rekordu przez istniejący chroniony adapter mediów lub z lokalnego pliku. Zapis PNG do biblioteki i zapis szkicu Social Media zachowują dotychczasowy kontrakt API; nie publikują automatycznie.

## Podglądy do oceny

- [Zestaw podglądów z treścią](qa/graphics-v2/visual-review.jpg).
- [Wszystkie 30 kompozycji — miniatury rzeczywistego renderera](qa/graphics-v2/all-templates.jpg).
- [Pojedyncze podglądy wszystkich szablonów](qa/graphics-v2/templates/).
- [Edytor desktop](qa/graphics-v2/previews/editor-desktop.png) i [mobile](qa/graphics-v2/previews/editor-mobile.png).
- [Watercolor Instagram](qa/graphics-v2/previews/preview-watercolor-ig.png), [Facebook](qa/graphics-v2/previews/preview-watercolor-fb.png), [WhatsApp](qa/graphics-v2/previews/preview-watercolor-wa.png), [Stories](qa/graphics-v2/previews/preview-watercolor-story.png).
- [Pogoda z zapisanego pomiaru](qa/graphics-v2/previews/preview-weather-card-recorded.png) oraz [statystyka z zapisanego produktu](qa/graphics-v2/previews/preview-observatorio-chart-recorded.png).

Podglądy opisowe pokazują przykładową kompozycję redakcyjną, bez wymyślonych dat wydarzeń. Podglądy pogodowe/statystyczne bazują na istniejących zapisanych odpowiedziach testowych; ich daty i zakres są widoczne na grafice. Nie są odczytem bieżącej produkcji. Wszystkie 30 miniatur to rzeczywiste obrazy tego samego renderera z edytowalnym tytułem; nie są pełnymi planszami referencyjnymi.

## Weryfikacja

| Kontrola | Wynik |
| --- | --- |
| Testy modelu JS | 8 PASS |
| Wybrane testy Python: grafiki, logowanie i pełny lokalny profil, nawigacja, editor, Noticias, wydarzenia i social | 47 PASS; 26 wymagających izolowanej bazy SKIP |
| Końcowa integralność, kolekcje, autoryzacja i allowlista nowych modułów | 12 PASS — podzbiór powyższego zakresu |
| Dotychczasowy test przeglądarkowy biblioteki | 114 pozycji otwartych; 4 formaty; źródła, błędy API, szkic Social Media, brak powtórnego zapisu, desktop/mobile — PASS |
| Nowy test V2 | 108 oryginałów odkodowanych w pełnym rozmiarze; 30 szablonów × 4 formaty; edycja 15 warstw; 8 wysp; 7 stylów; mapy/zdjęcia/wykresy; selektor miesiąca — PASS |
| Piksele podglądu i odkodowanego eksportu | 136 identycznych porównań w głównym teście |
| Po korekcie dekoracji akwarelowej | 13 kolejnych identycznych porównań; w tym wszystkie 4 formaty i mobile |
| Końcowa niezależność kategorii/szablonu | PASS, 1 identyczne porównanie PNG |
| Pozostałe przeglądarkowe regresje Studio | site_editor, Lugares, Visual Studio, Noticias — PASS |
| Błędy JavaScript w nowych testach | 0 |
| Zapisy do produkcji, płatne AI, automatyczna publikacja | 0 |

26 testów SQL pominięto lokalnie, ponieważ nie wskazano izolowanej bazy testowej; nie zastępowano jej produkcją. Macierz CI nadal przygotowuje jednorazowe serwisy PostgreSQL i MongoDB. Wynik końcowego CI należy odczytać z PR #13; nie jest zastępowany lokalnymi testami. Nie uruchamiano benchmarków ani lokalnych przebudów Docker.

Dowody: [`docs/qa/graphics-v2/`](qa/graphics-v2/), w tym JSON-y importu, pełny spis 30 szablonów, wyniki przeglądarkowe, zachowany katalog bazowych 51 pozycji, pochodzenie 35 dodatkowych wycinków i manifest SHA-256 plików raportu. Po utracie katalogu przez automatyczne czyszczenie środowiska odtworzono pracę z tego samego archiwum i zweryfikowano odtworzony kod; raport zawiera wyniki aktualnego przebiegu.

## Odtworzenie testów bez AI i produkcji

Z katalogu `content-agent-api`:

```powershell
uv sync --frozen
uv run --frozen python -m pytest -q tests/test_graphics.py tests/test_graphics_v2_assets.py tests/test_full_local_studio.py tests/test_studio_navigation_contract.py
```

Z katalogu repozytorium, z dostępnym testowym Chromium/Playwright:

```powershell
node --test content-agent-api/tests/graphics-model.test.mjs content-agent-api/tests/graphics-v2-model.test.mjs
node content-agent-api/tests/graphics.browser.mjs
node content-agent-api/tests/graphics-v2.browser.mjs
```

Testy przeglądarkowe uruchamiają własny serwer loopback z fixtures. Nie wymagają Dockera, bazy produkcyjnej ani płatnych kluczy. Kolejnych pełnych przebiegów nie trzeba powtarzać po zmianie dokumentacji. CI zapisuje wyniki i zrzuty jako `editor-ui-screenshots`.

## Granice i decyzja o wydaniu

- PR #13 pozostaje Draft. Nie wykonano merge, wdrożenia ani zmian Render.
- `production`, PR #12, istniejące szkice i opublikowane treści, backend, Observatorio oraz kalendarz frontendu nie były zmieniane.
- Morski szablon jest edytowalny ręcznie, ze źródłem i datą; istniejący adapter automatycznego uzupełniania nie zawiera produktu morskiego. Nie dodano importera.
- Wycięte ilustracje zachowują oryginalne tła; nie deklarujemy przezroczystości, jeśli nie miała jej plansza źródłowa. Oryginały są przechowywane bezstratnie.
- Zachowano istniejący zapis PNG i szkiców social. Zapisany PNG jest obrazem rastrowym; edycja warstw odbywa się w edytorze szablonu przed eksportem.
- Grafiki oryginalne zajmują 236 904 450 B; pliki ilustracji katalogu 51 487 798 B. Nowe grafiki zwiększają checkout o 248 031 573 B, dodatkowo dochodzą raporty i podglądy QA. Przed ewentualnym wdrożeniem trzeba uwzględnić rozmiar obrazu i czas pobierania ilustracji. Nie wykonano benchmarku ani zmiany planu.
- Do zatwierdzenia pozostają: wygląd podglądów, następnie ewentualny merge PR #13 i wdrożenie pełnego Studio. Obecny koszt hostingu nie został zmieniony.
