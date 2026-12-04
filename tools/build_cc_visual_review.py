"""Build the 30 original/baseline/refined review rows from real renderer exports."""
import base64,hashlib,html,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1];G=ROOT/'content-agent-api/canarias_site/studio/graphics';Q=ROOT/'docs/qa/graphics-v2-polish'
def review_font(size,bold=False):
 for name in (['DejaVuSans-Bold.ttf','arialbd.ttf'] if bold else ['DejaVuSans.ttf','arial.ttf']):
  try:return ImageFont.truetype(name,size)
  except OSError:pass
 return ImageFont.load_default(size=size)
def main():
 labels={t['id']:t['label'] for t in json.loads((ROOT/'docs/qa/graphics-v2/templates.json').read_text())['templates']};base='https://github.com/paulinap92/ai-content-ops-platform/blob/feature/cc-graphics-library-v2-20261203/';
 c=json.loads((G/'catalog.json').read_text());refs=json.loads((Q/'reference-map.json').read_text());cases=json.loads((Q/'visual-cases.json').read_text());(Q/'comparisons').mkdir(exist_ok=True);rows=[];thumbs={}
 def small(path,w=420,crop=None):
  im=Image.open(path);im=im.crop(crop) if crop else im;im.thumbnail((w,w*1.25));p=im.convert('RGB') if im.mode not in ['RGB','RGBA'] else im;import io
  s=io.BytesIO();p.save(s,'WEBP',quality=84,method=5);return s.getvalue()
 for n,ref in enumerate(refs,1):
  id=ref['template'];before=Q/'before'/f'{id}.png';after=Q/'after'/f'{id}.png';original=G/ref['original'];(Q/'before'/f'{id}.webp').write_bytes(small(before,720))
  # Three columns have identical display bounds; no stretching of originals.
  sheet=Image.new('RGB',(1920,920),'#e9edf0');d=ImageDraw.Draw(sheet);d.text((24,14),f'{n:02d} · {labels[id]}',fill='#123c51',font=review_font(28,True));headings=['ORYGINAŁ ZAAKCEPTOWANY','OBECNA WERSJA · 478d8b2f','POPRAWIONA WERSJA']
  for i,p in enumerate([original,before,after]):
   im=Image.open(p).convert('RGB');im=im.crop(ref['reference_crop_px']) if i==0 and ref.get('reference_crop_px') else im;im.thumbnail((610,800));x=i*640+15+(610-im.width)//2;y=72+(800-im.height)//2;sheet.paste(im,(x,y));d.text((i*640+24,44),headings[i],fill='#123c51',font=review_font(24,True))
  d.text((24,888),ref['features'],fill='#123c51',font=review_font(20));sheet.save(Q/'comparisons'/f'{n:02d}-{id}.jpg',quality=91)
  b=small(after,320);p=G/'visual-v3'/f'template-{id}.webp';p.write_bytes(b);im=Image.open(p);r=dict(file=str(p.relative_to(G)),width=im.width,height=im.height,bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),source='renderer:'+id,operation='rendered_template_preview');thumbs[id]=r
  images=[base64.b64encode(small(p,crop=ref.get('reference_crop_px') if i==0 else None)).decode() for i,p in enumerate([original,before,after])]
  rows.append(f'<section id="{id}" data-name="{id}"><h2>{n:02d} · {html.escape(labels[id])}</h2><a href="{base}content-agent-api/canarias_site/studio/graphics/{ref['original']}" target="_blank" rel="noopener">Otwórz nietknięty oryginał w pełnej jakości</a><p>{html.escape(ref["features"])}</p><div class="row">'+''.join(f'<figure><figcaption>{label}</figcaption><img loading="lazy" src="data:image/webp;base64,{img}" alt="{html.escape(id)} · {label}"></figure>' for label,img in zip(['Oryginalny zaakceptowany projekt','Obecna implementacja · 478d8b2f','Poprawiona implementacja'],images))+'</div><a href="comparisons/'+f'{n:02d}-{id}.jpg">Otwórz duże porównanie</a> · <a href="after/'+id+'.png">Pełny PNG poprawionej wersji</a></section>')
 c['template_thumbnails']=thumbs;c['render_assets']=[r for r in c['render_assets'] if r.get('operation')!='rendered_template_preview']+list(thumbs.values());(G/'catalog.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n')
 page='''<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CanariasCerca — 30 porównań wizualnych</title><style>body{margin:0;background:#eaf0f3;color:#143e53;font:16px/1.5 system-ui}header{padding:30px 4vw;background:#103e56;color:white}main{max-width:1600px;margin:auto;padding:20px}section{background:white;border-radius:20px;margin:24px 0;padding:24px}h2{font-size:21px}p{color:#4d6c7d}.row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}figure{margin:0;text-align:center;background:#f8f6f0;border-radius:10px;padding:12px}figcaption{font-weight:700;min-height:48px}img{width:100%;height:auto;max-height:650px;object-fit:contain}a{color:#0b688b}input{padding:12px;border-radius:8px;border:0;width:min(90%,400px)}[hidden]{display:none}@media(max-width:700px){main{padding:8px}section{padding:12px}.row{gap:4px}figure{padding:3px}figcaption{font-size:11px;min-height:55px}h2{font-size:16px}}</style><header><h1>CanariasCerca · odbiór wizualny</h1><p style="color:#c8e5ef">30 oryginałów → poprzedni renderer → poprawiony renderer. Te same edytowalne treści po obu stronach.</p><input id="filter" type="search" placeholder="Filtruj szablony" aria-label="Filtruj szablony"></header><main><p>Podglądy ze zapisanymi danymi testowymi lub jawnie opisanymi polami redakcyjnymi. Szablon morski bez wymyślonych wartości. Oryginały zachowano w pełnej jakości; nie generowano nowych ilustracji. Wygląd oczekuje na Twoją akceptację.</p>'''+''.join(rows)+'''</main><script>document.getElementById('filter').oninput=e=>document.querySelectorAll('section').forEach(n=>n.hidden=!n.dataset.name.includes(e.target.value.toLowerCase()))</script></html>'''
 page=page.replace('href="after/','href="'+base+'docs/qa/graphics-v2-polish/after/').replace('href="comparisons/','href="'+base+'docs/qa/graphics-v2-polish/comparisons/')
 (Q/'review.html').write_text(page)
 feature=[r for r in refs if r['template'] in ['weather-card','fact-flat','universal-watercolor']];overview=Image.new('RGB',(1440,3*650),'#e9edf0')
 for i,r in enumerate(feature):
  n=refs.index(r)+1;im=Image.open(Q/'comparisons'/f'{n:02d}-{r["template"]}.jpg');im.thumbnail((1440,650));overview.paste(im,(0,i*650))
 overview.save(Q/'review-highlights.jpg',quality=93)
 (Q/'review-summary.json').write_text(json.dumps({'comparisons':len(refs),'same_fields':True,'baseline':'478d8b2f3513a575292aa1464b4096ea6deaed6d','template_preview_bytes':sum(r['bytes'] for r in thumbs.values()),'illustration_preview_bytes':sum(r['bytes'] for r in c['thumbnails'].values()),'artifacts':'PNG after / WebP before / full original unchanged'},indent=2)+'\n')
 print(json.dumps({'comparisons':len(refs),'template_webp':len(thumbs),'template_webp_bytes':sum(r['bytes'] for r in thumbs.values())}))
if __name__=='__main__':main()
