# Pełne lokalne CanariasCerca Studio

Uruchamia pełną aplikację `app:app` pod [http://127.0.0.1:8004/site/](http://127.0.0.1:8004/site/) i korzysta z oddzielnego PostgreSQL/PostGIS. Monitor 6G pod [http://127.0.0.1:8004/site/monitor](http://127.0.0.1:8004/site/monitor) używa tej samej sesji Studio i lokalnego backendu 6G. Uruchamianie jobów z monitora jest wyłączone. Dotychczasowy kontener na 8068 pozostaje odrębny.

## Windows

Uruchom Docker Desktop z kontenerami Linux. Jeśli chcesz mieć aktualny monitor i podgląd strony, pozostaw uruchomiony dotychczasowy stos 6G z backendem 8067 i frontendem 5501. Skrypt wykorzystuje dotychczasowy kontekst `desktop-linux` i dołącza do istniejącej sieci. Gdy backend 6G jest zatrzymany, pełne Studio może wystartować samodzielnie. Monitor oraz podgląd na żywo wymagają wtedy uruchomienia usług 6G i ponownego wywołania skryptu.

```powershell
Set-Location 'C:\projects\canariascerca-6g\ai-content-ops-platform'
git switch test/centralizacion-6g-monitor
if ($LASTEXITCODE -ne 0) { throw 'Nie można przełączyć gałęzi.' }
git pull --ff-only origin test/centralizacion-6g-monitor
if ($LASTEXITCODE -ne 0) { throw 'Nie udało się pobrać zmian.' }
.\content-agent-api\Start-LocalStudio.ps1 -Build -Verify -Open
```

Lokalny Dockerfile instaluje zablokowane paczki bezpośrednio w obrazie docelowym i nie zachowuje cache pobrań. Skrypt używa jednego dedykowanego buildera `cc-studio-local-builder` przy kolejnych buildach. Produkcyjny Dockerfile jest osobny.

Jeśli Docker wcześniej zwrócił `read-only file system`, najpierw wybierz **Troubleshoot → Restart Docker Desktop**, a następnie sprawdź wolne miejsce na dysku z magazynem Dockera, zwykle C:. Jeśli błąd wróci także po restarcie, sprawdź diagnostykę Docker Desktop przed kolejną próbą budowania. Nie używaj resetu ani usuwania wolumenów.

Po pierwszym budowaniu wystarczy `.\content-agent-api\Start-LocalStudio.ps1 -Open`. Opcja `-Verify` wykonuje odczyty i kontrolę logowania, bez zapisu treści i bez wywoływania AI. Skrypt sam generuje lokalny klucz edytora i hasło bazy. Do formularza logowania wklej wartość `CC_STUDIO_EDITOR_TOKEN` z pliku `content-agent-api\.env.studio-local`. Możesz otworzyć go poleceniem `notepad .\content-agent-api\.env.studio-local`. Zachowaj ten plik, ponieważ hasło nowej bazy pozostaje stałe przy kolejnych uruchomieniach. Nie publikuj pliku ani tokenu.

Jeżeli repozytorium dashboardów jest w innym katalogu, podaj absolutną ścieżkę `-Local6GEnv 'D:\projekty\canarias-dashboards\.env.local-6g'`. Możesz uruchomić samodzielne Studio z `-WithoutMonitor`.

## Dane, zdjęcia i AI

- Nowa baza `canarias_studio_local` i nazwane wolumeny przechowują prywatne szkice, edycje, historię, bibliotekę zdjęć i checkpointy LangGraph. Inicjalizator wymaga specjalnego znacznika w bazie, tworzy tabele z ORM i wykorzystuje istniejące migracje Lugares z fixtures. Pierwszy start dodaje osiem wysp oraz stosuje istniejące w aplikacji katalogi źródeł. Baza startuje z pustą kolejką redakcyjną. Dotychczasowe wolumeny, bazy i pliki pozostają do dyspozycji.
- Publikacja z edytora zapisuje do tej samej lokalnej bazy Studio. Podgląd strony na 5501 nadal renderuje dane z osobnej bazy backendu 6G. Podgląd szkicu w ramce używa istniejącego mostu Studio. Stan opublikowany w lokalnym edytorze nie synchronizuje się automatycznie z bazą 6G. Mapa tras w Studio korzysta z dołączonego lokalnego snapshotu manifestu wygenerowanego z kodu routingu frontendu.
- Zdjęcia możesz dodawać z zakładki Zdjęcia. Dla skanera folderów możesz skopiować swoje kopie plików do lokalnego inboxu, np. `docker --context=desktop-linux cp 'C:\zdjecia\.' cc-studio-local-studio-full-1:/app/photo_inbox/`. Wbudowany magazyn PostgreSQL obsługuje podgląd z sesją i zdjęcia szkiców społecznościowych. Dostarczanie szkiców do Metricool lub WhatsApp pozostaje ręczne.
- Moduł AI, jego endpointy oraz checkpointy są dostępne. Jeśli chcesz wykonywać rzeczywiste generowanie, skonfiguruj wybranego dostawcę w prywatnym `.env.studio-local` przez `CC_STUDIO_MODEL_PROVIDER` i `CC_STUDIO_OPENAI_API_KEY` lub `CC_STUDIO_ANTHROPIC_API_KEY`. Opcjonalne zmienne to `CC_STUDIO_OPENAI_MODEL_NAME`, `CC_STUDIO_ANTHROPIC_MODEL_NAME` i `CC_STUDIO_TAVILY_API_KEY`. Uruchom ponownie ten sam skrypt bez `-Build`. AI i wyszukiwanie wywoływane są przy zleceniu z UI.

## Zatrzymanie i logi

```powershell
docker --context=desktop-linux stop cc-studio-local-studio-full-1 cc-studio-local-studio-db-1
docker --context=desktop-linux logs --tail 80 cc-studio-local-studio-full-1
```

Kontenery i nazwane wolumeny zachowują się po zatrzymaniu. Przy kolejnym starcie użyj tego samego skryptu i pliku konfiguracyjnego.

## Weryfikacja

Pełne Studio uruchomiono na Linuxie na porcie 8004 z PostgreSQL 16 i PostGIS 3.7. **139 testów pytest przeszło**, w tym testy SQL Lugares, Noticias, Kalendarza, Guía, zdjęć, przeglądarki bazy, kolejek społecznościowych i wznowienia LangGraph z atrapą modelu. Osobno przeszło 46 odczytów i kontroli HTTP na uruchomionym Studio, zapis oraz odczyt zdjęcia, szkic Guide, szkic społecznościowy z obrazem i zachowanie szkicu po restarcie. Chromium sprawdziło nawigację z Monitora do 12 pozostałych zakładek. W tej kopii wykonawczej nie pobrano dużego pliku binarnego `social-logo.png`; plik nadal znajduje się w repozytorium, a pełna kontrola Windows go sprawdza. Połączenia Monitora sprawdzono z lokalną atrapą kontraktu 6G, w tym listę, szczegóły, pojemność, wymóg sesji i blokadę żądania uruchomienia.

Do potwierdzenia na Windowsie pozostają pierwszy build/start w Docker Desktop, monitor połączony z rzeczywistym backendem 6G oraz render strony w Visual Studio z podglądu 5501 (w teście nawigacji Chromium żądania do iframe były wyłączone). Nie wywoływano prawdziwego modelu AI, dostawców wydarzeń, R2, Neon ani publikacji społecznościowej.
