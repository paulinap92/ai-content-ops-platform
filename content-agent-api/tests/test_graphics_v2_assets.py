"""Offline asset provenance: full-quality originals, baseline retention, exact crop pixels."""
import hashlib,json,struct
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
G=ROOT/'content-agent-api/canarias_site/studio/graphics'
def test_original_archive_and_baseline_integrity():
 c=json.loads((G/'catalog.json').read_text());baseline=json.loads((ROOT/'docs/qa/graphics-v2/baseline-assets.json').read_text())
 assert len(baseline)==51 and all(next(a for a in c['assets'] if a['id']==b['id'])==b for b in baseline)
 assert len(c['collections'])==19 and sum(len(g['originals']) for g in c['collections'])==108
 assert len(c['originals'])==108 and len({r['sha256'] for r in c['originals']})==108 and len(c['assets'])==114
 for r in c['originals']+c['assets']:
  data=(G/r['file']).read_bytes();assert hashlib.sha256(data).hexdigest()==r['sha256']
  if data.startswith(b'\x89PNG'):assert struct.unpack('>II',data[16:24])==(r['width'],r['height'])
def test_crop_provenance_matches_full_resolution_sources():
 c=json.loads((G/'catalog.json').read_text());by_hash={r['sha256']:r for r in c['originals']};crops=[r for r in c['assets'] if r.get('collection') in {'v2','v2-extracted'}];assert len(crops)==63
 for r in crops:
  with Image.open(G/by_hash[r['original_sha256']]['file']) as original,Image.open(G/r['file']) as art:
   expected=original.crop(r['crop']);assert art.size==expected.size and art.mode==expected.mode and art.tobytes()==expected.tobytes(),r['id']
