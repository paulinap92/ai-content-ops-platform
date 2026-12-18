# CanariasCerca Photography — design review

All six compositions reuse the existing Canvas renderer and layer editor. A separate Photography section in Plantillas displays the previews. Each photo template starts with an empty photograph slot; Photo Collage starts with three independent slots. Placeholder imagery cannot be exported. Upload JPEG, PNG or WebP (up to 20 MB and 36 MP per image). There are no new production API calls for local photo uploads. Each photo can be independently positioned, resized, rotated, cropped (horizontal/vertical focal point), fitted and hidden. Text and metadata are editable; four formats use separate reflow recipes. Export remains PNG; saved/social draft workflows remain unchanged.

| Design | Review |
|---|---|
| Full Photo | ![Full Photo](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-full.webp) |
| Travel Magazine | ![Magazine](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-magazine.webp) |
| Vintage Postcard | ![Postcard](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-postcard.webp) |
| Photo Collage | ![Collage](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-collage.webp) |
| Nature Focus | ![Nature](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-nature.webp) |
| Descubre este lugar | ![Place](../content-agent-api/canarias_site/studio/graphics/photography/cc-photo-place.webp) |

The thumbnail photos are synthetic demonstrations generated for this review; they are not documented real locations or user photos, and are not loaded into the editor as default photos. Replace them with your own photos before publication. No existing illustration or template is replaced.

Validation: 13 model tests pass locally, and 24 sample renders across all four formats report no overflow or out-of-bounds layers. The browser test suite now covers mandatory uploads, collage slot replacement, focal-point editing, format reflow and exported PNG pixel equality. Local Chromium binary unavailable: browser CI is required before merge. No production deployment until explicitly approved.
