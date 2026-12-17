# Studio V3 — Windows, zasoby i plan wydania

Stan sprawdzony 4 grudnia 2026. Aplikacja: `7c0aa0ca2e1c3577db202d12b336777cb6512f86`, PR #13, gałąź `feature/cc-graphics-library-v2-20261203`. Ten pakiet dodaje wyłącznie izolację launchera, kontrolę jej zachowania i informacje o wydaniu. Grafiki, typografia, edytor, produkcyjny Dockerfile i `render.yaml` pozostają bez zmian. CI aplikacji: [5/5 PASS](https://github.com/paulinap92/ai-content-ops-platform/actions/runs/47345121724). Nowa głowa z przygotowaniem wydania ma własny przebieg CI w PR.

**Teraz przygotowujemy i oceniamy lokalnie. Merge oraz wdrożenie wymagają osobnej akceptacji Pauliny.** Nie utworzono usług Render, nie wykonano migracji ani zapytań do produkcyjnej bazy i nie zmieniono PR #12.

## 1. Uruchomienie na Windows w osobnym katalogu

Wymagane: Git, działający Docker Desktop z kontenerami Linux, kontekst `desktop-linux`, Compose i Buildx. Nie trzeba instalować lokalnie Pythona ani Node. Lokalny profil korzysta z istniejącego `Start-LocalStudio.ps1` i uruchamia pełne `app:app`, a nie demonstrację samych grafik.

W PowerShell wklej poniższy blok. Jeżeli katalog docelowy już istnieje, blok zatrzyma się bez nadpisywania plików. Nie przełącza gałęzi w dotychczasowych projektach i nie kopiuje ich `.env` ani danych.

```powershell
$ErrorActionPreference = 'Stop'
$ccV3Path = Join-Path $env:USERPROFILE 'CanariasCerca-V3-review-20261204'
if (Test-Path -LiteralPath $ccV3Path) { throw 'Katalog juz istnieje. Zachowaj go i wybierz nowa nazwe ccV3Path.' }
git clone --single-branch --branch feature/cc-graphics-library-v2-20261203 https://github.com/paulinap92/ai-content-ops-platform.git $ccV3Path
if ($LASTEXITCODE -ne 0) { throw 'Nie udalo sie pobrac repozytorium.' }
Set-Location -LiteralPath $ccV3Path
git log -1 --oneline
docker --context=desktop-linux info --format '{{.OSType}}'
if ($LASTEXITCODE -ne 0) { throw 'Uruchom Docker Desktop w trybie kontenerow Linux.' }
powershell -NoProfile -ExecutionPolicy Bypass -File .\content-agent-api\Start-LocalStudio.ps1 -ProjectName cc-studio-v3-review -ImageTag cc-studio-v3-review:v3 -WithoutMonitor -Build -Verify -Open
if ($LASTEXITCODE -ne 0) { throw 'Start Studio nie zakonczyl sie powodzeniem. Przeczytaj komunikat powyzej.' }
```

`ExecutionPolicy Bypass` dotyczy tylko tego procesu PowerShell. Launcher tworzy klucze wyłącznie w nowym `content-agent-api\.env.studio-local` i korzysta z:

| Zasób | Nazwa / adres |
| --- | --- |
| Projekt Compose | `cc-studio-v3-review` |
| Obraz aplikacji | `cc-studio-v3-review:v3` |
| Builder | `cc-studio-v3-review-builder` |
| Lokalna baza | `canarias_studio_local`, host `studio-db`, bez publicznego portu bazy |
| Własne wolumeny | `cc-studio-v3-review_studio-db`, `cc-studio-v3-review_studio-output`, `cc-studio-v3-review_studio-inbox` |
| Studio / logowanie | http://127.0.0.1:8004/site/ oraz http://127.0.0.1:8004/login |
| Szablony | http://127.0.0.1:8004/site/?view=templates |

Port 8004 jest wymagany przez istniejące lokalne adresy zdjęć i ich allowlistę. Nie zamieniaj go samym mapowaniem portów. Jeśli zajmuje go inny projekt lub proces, launcher zatrzyma się przed budowaniem i niczego nie zatrzyma. Odrzuca również nazwę projektu Compose przypisaną do kontenerów z innego katalogu. Starsze Studio na 8068, frontend 5501 i pozostałe stosy pozostają osobno. Jeśli 8004 jest zajęty, najpierw potrzebna jest osobna decyzja dotycząca portu; ten pakiet nie przebudowuje obsługi adresów w edytorze.

Do logowania użyj wartości `CC_STUDIO_EDITOR_TOKEN` z nowego pliku `.env.studio-local`. Możesz skopiować ją bez wypisywania do konsoli:

```powershell
$ccV3Env = Join-Path $ccV3Path 'content-agent-api\.env.studio-local'
$ccV3TokenLine = Get-Content -LiteralPath $ccV3Env | Where-Object { $_ -match '^CC_STUDIO_EDITOR_TOKEN=' } | Select-Object -Last 1
if (!$ccV3TokenLine) { throw 'Nie znaleziono lokalnego klucza Studio.' }
Set-Clipboard -Value (($ccV3TokenLine -split '=', 2)[1])
Remove-Variable ccV3TokenLine
```

Nie używaj do tej próby `tools/Start-ContentEditor.ps1`: to inny, starszy launcher, który może pozyskiwać konfigurację Neon. Nie kopiuj do nowego katalogu produkcyjnego `.env`, URL bazy ani tokenów operatora. Lokalny profil sam inicjalizuje **wyłącznie nową bazę lokalną**; nie pobiera ani nie modyfikuje produkcyjnych danych. Lista treści i zdjęć początkowo jest pusta, ale pełna biblioteka grafik pochodzi z repozytorium. Publikacja w tym profilu zapisuje tylko do lokalnej bazy.

Ponowny start, z katalogu repozytorium:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\content-agent-api\Start-LocalStudio.ps1 -ProjectName cc-studio-v3-review -ImageTag cc-studio-v3-review:v3 -WithoutMonitor -Verify -Open
```

Po pobraniu zmian z gałęzi dodaj `-Build`, żeby nie oglądać starego obrazu. Nie usuwaj `.env.studio-local`: hasło musi odpowiadać istniejącemu własnemu wolumenowi.

Logi i bezpieczne zatrzymanie tylko tej próby:

```powershell
docker --context=desktop-linux logs --tail 80 cc-studio-v3-review-studio-full-1
docker --context=desktop-linux stop cc-studio-v3-review-studio-full-1 cc-studio-v3-review-studio-db-1
```

Nie używaj `down -v`, `system prune`, resetu Docker Desktop ani poleceń zatrzymujących wszystkie kontenery.

## 2. Zakres lokalnego odbioru

1. Zaloguj się, przejdź przez Noticias, Lugares, Eventos, Calendario, Guía, Zdjęcia, Plantillas, bazę i Social Media.
2. W Plantillas oceń 30 szablonów, przezroczyste sylwetki, oba fonty i cztery formaty; otwórz oryginał. Zmień tekst i wyeksportuj PNG. To odbiór wyglądu przez Paulinę, nie ponowny import grafik ani ponowne generowanie raportów.
3. Zapisz lokalny szkic i ewentualnie własne zdjęcie, uruchom ponownie Studio i potwierdź zachowanie danych w dedykowanym wolumenie. Te ręczne zapisy dotyczą nowej lokalnej bazy.
4. `-Verify` kontroluje istniejące strony, sesję i endpointy. Nie uruchamia modeli AI, importerów, publikacji ani ręcznych zadań monitora. Dodatkowe zabezpieczenia bazowego profilu odrzucają obcy host bazy.

Pierwsze uruchomienie używa `-WithoutMonitor`: monitor i bieżące produkty danych nie będą dostępne bez lokalnego backendu. Braki nie są zastępowane fikcyjnymi wartościami. Podgląd strony wskazuje istniejące `http://127.0.0.1:5501`; uruchomienie Studio nie uruchamia frontendu ani API. Publikacja do bazy próbnej nie synchronizuje treści z inną bazą lokalnego backendu.

Opcjonalnie, gdy istniejący backend 6G jest już uruchomiony, ponów launcher bez `-WithoutMonitor`, wskazując **lokalny** plik 6G przez `-Local6GEnv 'D:\projekty\canarias-dashboards\.env.local-6g'`. Launcher jedynie dołącza do istniejącej sieci; nie uruchamia ani nie rekonfiguruje backendu. Ręczne uruchamianie jobów pozostaje wyłączone. AI wymaga osobnego świadomego dodania klucza — do odbioru grafik nie jest potrzebne.

## 3. RAM, pliki i Docker

Wartości plików poniżej to suma rozmiarów śledzonych blobów Git, a nie benchmark ani rozmiar skompresowanego obrazu.

| Element | Obecna produkcja `2c647d28` | V3 `7c0aa0ca` |
| --- | ---: | ---: |
| Biblioteka `studio/graphics/` | 40 385 509 B | 360 155 953 B |
| Pliki w kontekście `content-agent-api/` przed filtrowaniem `.dockerignore` | 43 341 908 B | 363 201 208 B |
| Same pochodne `visual-v3/` | 0 B | 80 466 862 B |
| Materiały porównawcze `docs/qa/graphics-v2-polish/` | 0 B | 48 195 337 B |

Biblioteka rośnie o 319 770 444 B (około 305 MiB). Cały kontekst aplikacji o około 305 MiB. Porównania znajdują się **poza** kontekstem produkcyjnej budowy `content-agent-api` i nie trafiają do obrazu. Oryginały pozostają w obrazie. Rzeczywisty checkout zawiera także historię Git; potrzebuje więcej miejsca niż powyższa suma.

Galeria korzysta z osobnych WebP: fizyczne miniatury oryginałów i ilustracji to 4 672 196 B, a 30 podglądów szablonów 558 446 B. Pełne pliki są pobierane przy użyciu w edytorze lub otwieraniu oryginału. Nie należy mnożyć rozmiaru całej biblioteki przez każdą sesję. Canvas i dekodowanie obrazu obciążają przede wszystkim przeglądarkę. Serwer odsyła pliki przez `FileResponse`; nie generuje wszystkich ilustracji w RAM. Katalog JSON ma 394 774 B i jest odczytywany przy obsłudze zasobów.

Produkcja nadal uruchamia jeden proces Uvicorn. Zależności aplikacji nie dostały nowego renderera obrazów: Pillow dodano do grupy dev, pomijanej przez produkcyjne `uv sync --frozen --no-dev`. Skrypty przygotowania grafik nie są uruchamiane podczas startu.

**Dokładny rozmiar obrazu:** ta sesja nie ma lokalnego demona Docker, więc nie podaje oszacowania jako pomiaru. Istniejący job Docker w CI buduje ten sam produkcyjny Dockerfile i teraz wypisuje wynik `docker image inspect ... .Size` w kroku **Record release image size**. To rzeczywista nieskompresowana wielkość obrazu CI, nie rozmiar transferu rejestru ani zużycie RAM. Aktualny przebieg jest dostępny w [Actions](https://github.com/paulinap92/ai-content-ops-platform/actions/workflows/studio-checks.yml). Baza `python:3.13-slim` nie jest przypięta digestem, więc późniejsza budowa Render może nieznacznie różnić się od obrazu CI. Lokalny `Dockerfile.studio-local` jest oddzielny i ma inny układ warstw.

Po pierwszym lokalnym buildzie sprawdź własny obraz i kontenery:

```powershell
docker --context=desktop-linux image inspect cc-studio-v3-review:v3 --format 'Size bytes: {{.Size}}'
docker --context=desktop-linux stats --no-stream cc-studio-v3-review-studio-full-1 cc-studio-v3-review-studio-db-1
docker --context=desktop-linux system df
```

Jako budżet do lokalnego odbioru proponuję 2–4 GiB dla Dockera, minimum 8 GiB RAM komputera (16 GiB wygodniej przy równoległych projektach) i około 10 GiB wolnego miejsca na checkout, dwa obrazy i cache budowy. To zapas operacyjny, nie zmierzony minimalny próg V3. Nie ograniczamy ani nie zmieniamy konfiguracji innych kontenerów.

### Obecny Render Free

Odczyt konfiguracji potwierdził usługę `canarias-content-editor`, `srv-dbjp7367bikc7385p0l0`, Frankfurt, jeden kontener na **Free**, bez tworzenia nowych usług. Specyfikacja Free to 0,1 CPU i 512 MB RAM. Dostępna próbka metryki z 3 grudnia 2026, 10:00 UTC: **209 854 460 B = 200,13 MiB**; zgłoszony limit: **536 870 900 B ≈ 512 MiB**. W zapytaniu za 37 godzin była tylko jedna próbka. Nie jest to maksimum, test obciążenia ani pomiar V3.

Wniosek: sam wzrost biblioteki nie wymaga płatnej instancji, ale 5/5 CI nie dowodzi zapasu RAM-u w ruchu produkcyjnym. Pozostawiamy Free. Po zaakceptowanym wdrożeniu trzeba zmierzyć pracę galerii, otwarcie dużego oryginału i eksport, sprawdzić restart/OOM i responsywność. Próg operacyjny do reakcji: utrzymująca się pamięć powyżej około 430 MiB albo OOM/restarty/utrata gotowości — wstrzymać odbiór i rozważyć rollback, bez samoczynnego zakupu większego planu.

Free usypia po 15 minutach bez ruchu; wznowienie trwa orientacyjnie minutę. 750 godzin miesięcznie jest współdzielone w workspace z innymi bezpłatnymi web services, w tym istniejącym Observatorio. Większy obraz może wydłużyć budowę i start; nie zwiększa automatycznie limitu pamięci ani ceny compute. Budowanie zużywa pipeline minutes, a pobieranie oryginałów transfer wychodzący. Nie odczytano bieżącego salda limitów billing; przed wdrożeniem sprawdź je w Dashboard. Nie włączamy keep-alive.

Pliki zapisane podczas działania kontenera Free są nietrwałe. Pliki biblioteki wbudowane w obraz wracają przy starcie; trwałe treści i zdjęcia muszą pozostać w dotychczasowym magazynie bazy/R2. Nie dodajemy dysku ani nowej bazy.

## 4. Automatyczne wdrażanie i punkt rollbacku

Konfiguracja odczytana zarówno z Render, jak i `render.yaml`:

| Ustawienie | Stan |
| --- | --- |
| Repozytorium / gałąź usługi | `paulinap92/ai-content-ops-platform` / `production` |
| Auto Deploy | `no` / trigger `off` |
| PR preview services | wyłączone |
| Dockerfile / kontekst | `content-agent-api/Dockerfile` / `content-agent-api` |
| Nadpisany Docker Command | brak; używany `python -m src.core.run` |
| Readiness | `/health/ready` |
| Aktualny live deploy | `dep-dc7rtb3clfvs73e79mkg` |
| Aktualny live commit | `2c647d28f7083a1c50b53003eb77f5a368254de1` |

Dashboard: https://dashboard.render.com/web/srv-dbjp7367bikc7385p0l0

Przesunięcie gałęzi PR nie wdraża usługi. Przy obecnym ustawieniu również merge do `production` nie powinien automatycznie wywołać wdrożenia. Sprawdź ustawienia ponownie bezpośrednio przed merge: to stan z chwili audytu. Nie odczytywano sekretów deploy hooków ani ustawień konta; sprawdzenie dotyczy usługi i śledzonych workflow GitHub. Workflow `studio-checks.yml` uruchamia testy, nie wdrożenie.

### Procedura rollbacku — przygotowana, nie wykonana

1. Przed wydaniem ponownie zapisz live deploy ID, SHA i stan Auto Deploy. Zweryfikuj, że wybrany artefakt jest nadal dostępny; na Free rollback obejmuje dwa poprzednie deploye. Nie wykonuj kilku kolejnych prób, które mogłyby wypchnąć punkt powrotu z retencji.
2. Jeśli V3 po przejściu live powoduje błędy: Dashboard usługi → **Deploys** → poprzedni dobry deploy `dep-dc7rtb3clfvs73e79mkg` → **Rollback** → **Rollback to this deploy**. Jeśli live zmienił się przed wydaniem, użyj nowo zapisanego punktu, nie starego ID z tej instrukcji.
3. To nowy deploy wykorzystujący poprzedni artefakt. Poczekaj na `live`, sprawdź logowanie, `/health/ready`, stare Plantillas i logi. Potwierdź, że Auto Deploy nadal jest Off. Rollback w Dashboard wyłącza autodeploy; wywołanie przez API tego nie gwarantuje.
4. Rollback nie cofa treści w bazie, szkiców, zdjęć ani migracji. V3 nie dodaje wymaganej ręcznej migracji schematu, a plan nie obejmuje próbnych zapisów produkcyjnych. Istniejący start aplikacji nadal wykonuje dotychczasowe idempotentne inicjalizacje prywatnych tabel; kod tych inicjalizatorów nie zmienił się w PR #13.
5. Jeśli artefakt jest niedostępny: dopiero w ramach zaakceptowanej operacji awaryjnej użyj **Manual Deploy → Deploy a specific commit** z zapisanym dobrym SHA. To pełna budowa, wolniejsza od rollbacku artefaktu. Sprawdź zgodność z bieżącą konfiguracją i pozostaw Auto Deploy Off.
6. Rollback usługi nie cofa gałęzi Git. Późniejsze **Deploy latest commit** ponownie wdroży najnowszy kod `production`; nie używaj go do czasu usunięcia przyczyny. Ewentualny revert kodu przygotuj jako osobny PR, bez force-push i bez dotykania PR #12.

Jeśli nowy build lub readiness zawiedzie **przed** wejściem live, Render zachowuje dotychczasową wersję. Nie wywołuj od razu kolejnych deployów: najpierw odczytaj pierwszy błąd.

## 5. Końcowy plan wydania PR #13

| Krok | Warunek / działanie | Status teraz |
| --- | --- | --- |
| 1. Zamrożenie zakresu | 30 szablonów i edytor bez kolejnych zmian | wykonane |
| 2. Techniczny odbiór aplikacji | `7c0aa0ca`, CI 5/5; zachowane raporty V3 | wykonane |
| 3. Izolowana próba Windows | powyższy launcher, lokalna baza, `-Build -Verify`, ocena wyglądu Pauliny | przygotowana; do uruchomienia na komputerze Pauliny |
| 4. Zasoby | obraz zmierzony w CI; metryki starej produkcji i ograniczenia Free opisane | przygotowane; brak benchmarku V3 na Render |
| 5. Kontrola przed wydaniem | aktualna głowa PR, 5/5 CI, brak konfliktów, właściwy live SHA, rollback w retencji, saldo build/transfer | do potwierdzenia przed wydaniem |
| 6. Akceptacja | Paulina zatwierdza wygląd oraz osobno merge i wdrożenie | oczekuje |
| 7. Merge | wyłącznie PR #13 do `production`, bez PR #12; zachować Auto Deploy Off | nie wykonano |
| 8. CI gałęzi docelowej | pełne 5/5 na powstałym merge SHA | po merge |
| 9. Ręczne wdrożenie | istniejąca usługa Free, dokładny zaakceptowany merge SHA; bez zmiany planu, sekretów, bazy i innych usług | nie wykonano |
| 10. Kontrola po live | login, `/health/ready`, 30 miniatur, fonty, PNG bez zapisu treści do produkcji, RAM, błędy i restart; po jednym uśpieniu ponowne logowanie | po zaakceptowanym wdrożeniu |
| 11. Decyzja | odbiór wydania lub rollback do zapisanego deployu | po obserwacji |

Kroki 7–11 są procedurą na później, nie poleceniem do wykonania podczas przygotowania. Nie zmieniaj planów, nie inicjalizuj produkcyjnych danych i nie wykonuj importerów w celu testowania grafik. Jeśli którykolwiek warunek odbioru nie jest spełniony, pozostań przy lokalnym przeglądzie.

## Źródła i ograniczenia weryfikacji

- Repozytorium i raporty: [PR #13](https://github.com/paulinap92/ai-content-ops-platform/pull/13), [raport wyglądu V3](cc-graphics-library-v2-visual-refinement.md), [dokumentacja istniejącego profilu lokalnego](../content-agent-api/STUDIO-LOCAL.md).
- Odczyty Render: `get_service`, `list_deploys`, `get_metrics`; żadne endpointy modyfikujące usługę ani bazę nie były używane. Parametry i wyniki bez sekretów: [release-v3-readiness.json](qa/release-v3-readiness.json).
- Aktualna dokumentacja: [Free](https://render.com/docs/free), [compute](https://render.com/docs/compute-plans), [deploys](https://render.com/docs/deploys), [health checks](https://render.com/docs/health-checks), [rollbacks](https://render.com/docs/rollbacks), [Docker](https://render.com/docs/docker), odczytana 4 grudnia 2026.
- W tej sesji nie wykonano instalacji na Windowsie Pauliny ani budowy Docker lokalnie. CI sprawdza składnię launchera i jego izolację przez atrapy poleceń, a istniejący job buduje i uruchamia produkcyjny kontener w izolowanym środowisku CI. To nie zastępuje pierwszego startu pełnego profilu z lokalnym PostGIS na Windowsie ani późniejszego pomiaru V3 na Render.
