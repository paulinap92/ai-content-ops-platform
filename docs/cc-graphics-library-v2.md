# CanariasCerca graphics V2 — integration handoff

Base: production commit 2c647d28f7083a1c50b53003eb77f5a368254de1 (PR #11).
Work only on feature/cc-graphics-library-v2-20261203. Do not merge or deploy; do not touch PR #12 or production data.

## Import
Use the original `CanariasCerca-Biblioteka-v2.zip` supplied in ChatGPT, not a recreated archive. From the repository root in an isolated checkout:
```powershell
git switch feature/cc-graphics-library-v2-20261203
python tools/import_cc_graphics_v2.py "C:\path\CanariasCerca-Biblioteka-v2.zip"
python tools/import_cc_graphics_v2.py "C:\path\CanariasCerca-Biblioteka-v2.zip" --apply
python tools/import_cc_graphics_v2.py "C:\path\CanariasCerca-Biblioteka-v2.zip"
git status --short
```
The first command is read-only. Review the proposed size before applying. The second import plan must show zero pending assets and originals. Preserve all existing catalog entries. Commit only the intended graphics files and catalog. Review repository and deployment size before any deployment.

The archive contains 108 original PNGs (11 already present in the baseline by SHA-256) and 28 decorative crops. All original hashes/dimensions and all crop pixels were independently checked against the archive in ChatGPT. The actual importer and browser integration have not yet been executed against the full repository. Binary PNG transfer is pending.

Full reference boards contain unverified numbers, illustrative maps, embedded text and generated logos. Keep them separate from exportable artwork. Never use as ready-to-publish backgrounds. The 28 decorative crops are separate editor assets, not complete layout templates.

## Next implementation / acceptance
- Compare existing Bliżej Walencji editor and CC renderer before expanding layouts.
- Keep existing 51 gallery entries and real logo; use original illustration pixels.
- Derive clean, separate artwork layers from selected references, including food, places, marine, events, news and seasonal families; design individual editable layouts rather than applying a generic header to every reference.
- Editable typography, dates, values, photos, map overlays and sources; never bake placeholders into exports.
- Verify all original asset hashes and browser loading. Compare preview/export pixels in all four existing formats, including mobile.
- Exercise existing Studio regression tests, data guards, content editing, social drafts, and monthly selector. No production writes or paid AI calls.
- Open or update the draft PR with actual results and outstanding limitations. No merge/deploy until approved.
