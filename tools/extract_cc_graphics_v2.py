"""Lossless crops of approved originals. No painting, recoloring or AI calls."""
import hashlib
import json
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
G=ROOT/'content-agent-api/canarias_site/studio/graphics'
def extract():
 c=json.loads((G/'catalog.json').read_text());recipes=[]
 def crop(name,label,source,box,category,style='flat'):recipes.append((name,label,source,box,category,style))
 food='a_bright_clean_vector_flat_illustration_collage.png'
 boxes=[(0,0,560,325),(565,0,1050,320),(1055,0,1536,345),(0,340,545,665),(555,325,1015,665),(1020,350,1536,665),(0,680,560,1024),(570,675,1090,1024),(1095,685,1536,1024)]
 for (name,label),box in zip([('mojos','Mojos'),('gofio','Gofio'),('queso','Queso'),('platano','Plátano'),('barraquito','Barraquito'),('bienmesabe','Bienmesabe'),('ropa-vieja','Ropa vieja'),('almogrote','Almogrote'),('miel-palma','Miel de palma')],boxes):crop(name,label,food,box,'gastronomy')
 for name,label,box in [('playa-dorada','Playa dorada',(0,0,768,510)),('playa-volcanica','Playa volcánica',(768,0,1536,510)),('piscina-natural','Piscina natural',(0,510,512,1024)),('cala','Cala',(512,510,1024,1024)),('oleaje','Oleaje',(1024,510,1536,1024))]:crop(name,label,'a_bright_colorful_illustration_collage_of_five_se.png',box,'tourism')
 for i,(name,label) in enumerate([('descanso-playa','Descanso en la playa'),('costa-teide','Costa y Teide'),('mirador','Mirador'),('senderismo','Senderismo')]):
  x,y=i%2*768,i//2*512;crop(name,label,'a_clean_colorful_vector_illustration_style_set_of.png',(x,y,x+768,y+512),'tourism')
 for args in [
 ('papas-mojo','Papas con mojo','a_colorful_detailed_editorial_vector_style_illust.png',(0,0,1536,1024),'gastronomy','flat'),
 ('navidad-escena','Navidad · escena','a_detailed_cinematic_warmly_lit_christmas_themed.png',(0,560,1254,1254),'seasonal','photo'),
 ('romeria','Romería','a_vibrant_detailed_vector_illustration_scene_fla.png',(0,390,1254,1254),'seasonal','flat'),
 ('fiesta-musica','Música tradicional','a_vibrant_high_detail_colorful_square_social_med.png',(0,470,1254,1254),'seasonal','photo'),
 ('carnaval-mascara','Carnaval · máscara','a_vibrant_high_saturation_vector_illustration_ill.png',(0,0,1254,1254),'seasonal','flat'),
 ('acuarela-costa','Costa en acuarela','a_vibrant_watercolor_watercolor_style_social_media.png',(0,715,1254,1254),'frames','watercolor'),
 ('acuarela-flores','Flores en acuarela','a_vibrant_watercolor_watercolor_style_social_media.png',(0,0,290,300),'decorations','watercolor'),
 ('vintage-paisaje','Paisaje vintage','a_vintage_travel_poster_style_social_media_templa.png',(0,845,1254,1254),'frames','vintage'),
 ('vintage-balcon','Balcón vintage','a_vintage_travel_poster_style_social_media_templa.png',(0,180,285,950),'decorations','vintage'),
 ('minimal-drago','Drago · minimal','a_clean_minimalist_social_media_template_poster_f.png',(0,280,350,930),'decorations','minimal'),
 ('teide-editorial','Paisaje editorial','03-noticias-editorial-03.png',(0,490,1254,1254),'landscapes','photo')]:crop(*args)
 for r in c['originals']:
  if r.get('family')=='08-sabias-que-vintage':
   with Image.open(G/r['file']) as im:
    w,h=im.size;name=Path(r['file']).stem;crop('vintage-'+name,'Vintage · '+name.replace('_',' ')[:45],Path(r['file']).name,(0,round(h*.75),w,h),'frames','vintage')
 result=[]
 for name,label,file,box,category,style in recipes:
  original=next(r for r in c['originals'] if r['file'].endswith('/'+file))
  with Image.open(G/original['file']) as im:
   assert 0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height
   art=im.crop(box);dest=G/'derived-v2'/f'{name}.png';dest.parent.mkdir(exist_ok=True);art.save(dest)
  sha=hashlib.sha256(dest.read_bytes()).hexdigest()
  entry=dict(id='v2-art-'+name,file=str(dest.relative_to(G)),label=label,category=category,width=art.width,height=art.height,sha256=sha,source=original['file'],original_sha256=original['sha256'],crop=list(box),operation='crop_only',collection='v2-extracted',style=style)
  existing=next((r for r in c['assets'] if r['id']==entry['id']),None)
  if existing and existing!=entry:raise ValueError('Changed extraction recipe: '+name)
  if not existing and not any(r['sha256']==sha for r in c['assets']):c['assets'].append(entry)
  result.append(entry)
 c['categories'].update(gastronomy='Gastronomía',seasonal='Fiestas y temporadas',frames='Paisajes y marcos',decorations='Decoraciones',landscapes='Paisajes editoriales')
 (G/'catalog.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n')
 (ROOT/'docs/qa/graphics-v2/extracted-crops.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'additional_crops':len(result),'assets':len(c['assets']),'originals':len(c['originals'])}))
if __name__=='__main__':extract()
