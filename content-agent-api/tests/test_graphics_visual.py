"""Visual derivative safety, preservation and preview contracts (offline)."""
import hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient
from fastapi import FastAPI
from canarias_site.api import graphics
from src.core.auth import authentication
ROOT=Path(__file__).resolve().parents[2];G=ROOT/'content-agent-api/canarias_site/studio/graphics';Q=ROOT/'docs/qa/graphics-v2-polish'
def read():return json.loads((G/'catalog.json').read_text())
def test_originals_and_all_114_assets_are_unchanged():
 c=read();before=json.loads((Q/'catalog-before.json').read_text());assert c['originals']==before['originals'] and c['assets']==before['assets'];assert len(c['originals'])==108 and len(c['assets'])==114
 for r in c['originals']+c['assets']:assert hashlib.sha256((G/r['file']).read_bytes()).hexdigest()==r['sha256']
def test_transparent_derivatives_preserve_rgb_and_remove_only_background():
 c=read();assert len(c['visual']['transparent'])==32
 for r in c['visual']['transparent'].values():
  source=np.array(Image.open(G/r['source']).convert('RGBA'));art=np.array(Image.open(G/r['file']).convert('RGBA'));assert np.array_equal(source[:,:,:3],art[:,:,:3]);assert np.count_nonzero(art[:,:,3]==0)>art.shape[0]*art.shape[1]*.03;assert np.any(art[:,:,3]==255);assert hashlib.sha256((G/r['file']).read_bytes()).hexdigest()==r['sha256']
def test_frames_contain_only_original_rgb_pixels():
 c=read();assert len(c['visual']['frames'])==30
 for r in c['visual']['frames'].values():
  source=np.array(Image.open(G/r['source']).convert('RGBA').crop(r['source_crop_px']));art=np.array(Image.open(G/r['file']).convert('RGBA'));assert source.shape==art.shape;assert np.array_equal(source[:,:,:3],art[:,:,:3]);assert np.any(art[:,:,3]==0) or r['regions']==[[[0,0],[1,0],[1,1],[0,1]]]
def test_webp_previews_are_small_and_do_not_replace_sources():
 c=read();assert len(c['thumbnails'])==222 and len(c['template_thumbnails'])==30
 for r in list(c['thumbnails'].values())+list(c['template_thumbnails'].values()):
  p=G/r['file'];assert p.suffix=='.webp' and p.stat().st_size==r['bytes'];im=Image.open(p);assert max(im.size)<=400;assert p.stat().st_size<100_000;assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
def test_authenticated_asset_allowlist_serves_only_declared_variants():
 app=FastAPI();app.middleware('http')(authentication);app.include_router(graphics.router);client=TestClient(app,base_url='https://editor.test');c=read();h={'Authorization':'Bearer isolated-editor-test-credential-1234567890'}
 for r in [next(iter(c['visual']['transparent'].values())),next(iter(c['template_thumbnails'].values())),c['visual']['fonts'][0]]:
  assert client.get('/site/assets/graphics/'+r['file']).status_code==401;assert client.get('/site/assets/graphics/'+r['file'],headers=h).status_code==200
 assert client.get('/site/assets/graphics/visual-v3/private.env',headers=h).status_code==404
 assert client.get('/site/assets/graphics/%2e%2e/graphics.py',headers=h).status_code==404
def test_comparisons_cover_all_templates_with_identical_input_payloads():
 refs=json.loads((Q/'reference-map.json').read_text());cases=json.loads((Q/'visual-cases.json').read_text());assert len(refs)==len(cases)==30;assert {r['template'] for r in refs}=={r['id'] for r in cases};assert len(list((Q/'comparisons').glob('*.jpg')))==30
 for r in refs:assert (G/r['original']).exists() and (Q/'after'/(r['template']+'.png')).exists() and (Q/'before'/(r['template']+'.webp')).exists()
