# Dowody odbioru V2

Wersja implementacyjna: `828c45c6cdce27e8a116ca9d85f19ec9a2b5c106`; końcowe korekty i raport są w głowie PR #13. Odbiór lokalny: 4 grudnia 2026, środowisko odizolowane od produkcji.

- `visual-review.jpg`: osiem rzeczywistych podglądów z treścią; pogoda i statystyka używają zapisanych odpowiedzi źródłowych.
- `all-templates.jpg`, `templates/`: 30 rzeczywistych miniatur edytowalnych szablonów. Nie są gotowymi publikacjami ani poglądowymi planszami źródłowymi.
- `previews/`: większe PNG, cztery formaty akwareli oraz widoki edytora desktop/mobile.
- `browser-v2.json`: 136 zgodnych porównań pikseli; wszystkie oryginały, szablony, formaty, warstwy i niezależne wybory.
- `browser-visual.json`: 13 dodatkowych porównań po korekcie akwareli.
- `browser-gallery.json`: 30 miniatur, niezależność kategorii i jedno dodatkowe porównanie PNG.
- `browser-legacy.json`, `other-studio-browsers.json`: istniejące ścieżki Studio.
- `python-regression.txt`: 47 PASS / 26 SKIP. Testy wymagające izolowanej bazy są wyraźnie oznaczone.
- `python-integrity-final.txt`: 12 PASS po dodaniu 19 kolekcji.
- `baseline-assets.json`: 51 wcześniejszych wpisów, zachowanych dokładnie.
- `extracted-crops.json`: pochodzenie, ramki cięcia i SHA-256 35 nowych ilustracji. Test porównuje piksele z oryginałami.
- `import-*.json`: dry-run, zastosowanie i idempotencja importu.
- `templates.json`: definicje 30 wariantów, 24 kompozycji, 18 rodzin i 7 stylów.
- `evidence-manifest.json`: rozmiary i SHA-256 dowodów; nie obejmuje siebie.

Nie wykonywano płatnego AI, zapisów produkcyjnych, automatycznej publikacji ani benchmarków.
