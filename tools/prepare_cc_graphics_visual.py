"""Original-pixel frame/cutout derivatives and small WebP previews. Never rewrite originals."""
import hashlib,json
from pathlib import Path
from urllib.request import urlopen
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy.ndimage import binary_propagation
ROOT=Path(__file__).resolve().parents[1];G=ROOT/'content-agent-api/canarias_site/studio/graphics';OUT=G/'visual-v3'
# Original indices refer to the append-only, SHA-verified V2 catalog.
REFERENCES={
 'news-editorial':(0,'Paisaje editorial, titular alto y composición a sangre'),
 'news-photo':(11,'Marco floral y fotografía destacada'),
 'event-island':(20,'Banderines, silueta grande, tarjetas de fecha y lugar'),
 'event-minimal':(21,'Invitación con palmera y arquitectura en los bordes'),
 'agenda-week':(31,'Agenda vertical, siete líneas y motivos insulares'),
 'weekend-plans':(35,'Tres propuestas, ilustraciones y tarjetas separadas'),
 'map-flat':(40,'Mapa con ficha lateral y zócalo de paisaje'),
 'map-color':(47,'Atlas colorido, mar de fondo y tarjetas de datos'),
 'fact-flat':(53,'Silueta central, cifra protagonista y acento amarillo'),
 'fact-vintage':(60,'Papel cálido, tipografía editorial y paisaje completo'),
 'weather-card':(74,'Botánica en esquinas, iconos y tarjetas meteorológicas'),
 'weather-landscape':(77,'Meteorología vintage y datos junto a la isla'),
 'calima-card':(5,'Paisaje cálido de calima y tarjetas de lectura'),
 'seismic-card':(79,'Mapa, tarjetas de magnitud y paisaje volcánico'),
 'marine-card':(78,'Oleaje, temperatura y viento; costa y faro'),
 'observatorio-chart':(80,'Cabecera ilustrada, tarjetas y gráfico legible'),
 'observatorio-number':(8,'Composición estadística y paisaje integrado'),
 'gastronomy':(83,'Gastronomía protagonista, composición sin recortes en bandas'),
 'tourism-guide':(87,'Costa y excursiones integradas en la ficha'),
 'seasonal-festival':(91,'Carnaval, color y retrato a sangre'),
 'month-editorial':(95,'Ilustración mensual a gran tamaño'),
 'universal-minimal':(98,'Drago en el lateral y texto con espacio equilibrado'),
 'universal-flat':(100,'Sol, mar, flores y tarjeta central de pincel'),
 'universal-vintage':(102,'Balcón, marco antiguo y paisaje volcánico'),
 'universal-photo':(99,'Fotografía con marco y titular editorial al pie'),
 'universal-watercolor':(101,'Marco acuarela, flores, palmas y costa continua'),
 'universal-data':(7,'Gráfico grande y lenguaje gráfico atlántico'),
 'universal-ai-generic':(12,'Collage original de viaje, sin nueva generación'),
 'discover-island':(105,'Ficha insular, silueta y paisaje botánico'),
 'island-symbol':(9,'Siluetas cromáticas originales y símbolos independientes'),
}
# Kept regions, in source proportions. All other pixels become transparent.
POLYGONS={
 0:[[(0,.305),(1,.305),(1,1),(0,1)],[(.65,0),(1,0),(1,.09),(.80,.12)]],
 11:[[(0,0),(.04,0),(.12,.2),(.08,.75),(.28,1),(0,1)],[(.94,0),(1,0),(1,1),(.90,.90)],[(0,.95),(1,.95),(1,1),(0,1)]],
 20:[[(.63,0),(1,0),(1,.11),(.63,.08)],[(0,.32),(.16,.42),(.18,1),(0,1)],[(0,.94),(.8,.92),(1,.86),(1,1),(0,1)]],
 21:[[(.79,0),(1,0),(1,.4),(.85,.28)],[(0,.70),(.26,.70),(.26,1),(0,1)],[(0,.97),(1,.92),(1,1),(0,1)]],
 31:[[(0,.92),(1,.9),(1,1),(0,1)],[(.93,0),(1,0),(1,.12),(.93,.12)]],
 35:[[(0,.83),(.2,.83),(.2,1),(0,1)],[(0,.95),(1,.92),(1,1),(0,1)]],
 40:[[(.86,0),(1,0),(1,.13),(.86,.13)],[(0,.94),(.5,.91),(.76,.83),(1,.81),(1,1),(0,1)]],
 47:[[(.45,0),(1,0),(1,.18),(.45,.09)],[(0,.87),(.25,.87),(.25,1),(0,1)],[(.89,.83),(1,.83),(1,1),(.7,1)]],
 53:[[(.28,0),(1,0),(1,.13),(.70,.10)],[(0,.79),(.15,.83),(.25,.92),(1,.90),(1,1),(0,1)]],
 60:[[(0,0),(.44,0),(.44,.03),(.13,.07),(0,.14)],[(0,.40),(.18,.50),(.21,.72),(.39,.73),(.7,.68),(1,.70),(1,1),(0,1)]],
 74:[[(0,0),(.18,0),(.18,.09),(.09,.17),(0,.27)],[(.80,0),(1,0),(1,.22),(.97,.22),(.97,.10),(.83,.10)],[(0,.75),(.22,.80),(.44,.79),(.65,.86),(.65,1),(0,1)],[(0,.97),(1,.97),(1,1),(0,1)]],
 77:[[(0,0),(.15,0),(.15,.19),(0,.21)],[(.88,0),(1,0),(1,.22),(.88,.16)],[(0,.79),(.4,.83),(1,.87),(1,1),(0,1)]],
 78:[[(.78,.57),(1,.49),(1,1),(0,1),(0,.84),(.2,.88),(.53,.87)]],
 79:[[(.84,.22),(1,.22),(1,.33),(.84,.33)],[(0,.72),(.23,.75),(.33,.73),(.64,.86),(1,.91),(1,1),(0,1)]],
 80:[[(.46,0),(1,0),(1,.26),(.65,.23),(.65,.14),(.46,.10)],[(.83,.72),(1,.72),(1,.90),(.83,.90)]],
 8:[[(0,0),(.35,0),(.35,.07),(0,.07)],[(.71,0),(1,0),(1,.12),(.8,.1)],[(0,.14),(1,.14),(1,.29),(0,.29)],[(0,.88),(.15,.83),(.35,.9),(1,.90),(1,1),(0,1)]],
 83:[],
 87:[[(0,0),(1,0),(1,.28),(.60,.28),(.60,.48),(.27,.48),(.27,.40),(0,.40)],[(.73,.45),(1,.45),(1,.66),(.73,.66)],[(0,.87),(1,.87),(1,1),(0,1)]],
 91:[[(.55,0),(1,0),(1,1),(0,1),(0,.64),(.55,.64)]],
 95:[],
 98:[[(0,.23),(.25,.23),(.25,.57),(.54,.87),(1,.88),(1,1),(0,1)]],
 100:[[(0,.59),(.3,.72),(.68,.75),(1,.70),(1,1),(0,1)]],
 102:[[(0,0),(.2,0),(.2,.02),(0,.02)],[(0,.12),(.26,.18),(.26,.39),(.15,.66),(.4,.66),(.68,.57),(1,.42),(1,1),(0,1)]],
 99:[[(0,0),(.25,0),(.25,.12),(.14,.41),(.2,.81),(.35,1),(0,1)],[(.97,0),(1,0),(1,1),(.97,1)],[(0,.97),(1,.97),(1,1),(0,1)]],
 101:[[(0,0),(.26,0),(.26,.22),(.06,.45),(.20,.55),(.8,.56),(.83,.45),(1,.4),(1,1),(0,1)],[(.73,0),(1,0),(1,.23),(.78,.23)]],
 7:[[(0,0),(.60,0),(1,.06),(1,.16),(.54,.08),(0,.05)],[(0,.80),(1,.80),(1,1),(0,1)]],
 12:[[(0,0),(1,0),(1,1),(0,1)]],
 105:[[(0,0),(.2,0),(.2,.12),(0,.15)],[(.85,0),(1,0),(1,.16),(.85,.12)],[(0,.76),(.16,.80),(.4,.84),(.72,.79),(1,.78),(1,1),(0,1)]],
 9:[],
}

def sha(data):return hashlib.sha256(data).hexdigest()
def main():
 c=json.loads((G/'catalog.json').read_text());OUT.mkdir(exist_ok=True);renders=[]
 def save(im,name,source,operation,**extra):
  p=OUT/name;im.save(p);b=p.read_bytes();r=dict(file=str(p.relative_to(G)),width=im.width,height=im.height,bytes=len(b),sha256=sha(b),source=source,operation=operation,**extra);renders.append(r);return r
 # Connected background removal protects enclosed white clouds/details. RGB channels are untouched.
 cutouts={}
 for a in c['assets']:
  if a['category'] not in {'islands','symbols'}:continue
  with Image.open(G/a['file']) as src:
   im=src.convert('RGBA');arr=np.array(im);near=(arr[:,:,:3].min(axis=2)>240)&(arr[:,:,:3].max(axis=2)-arr[:,:,:3].min(axis=2)<14);seed=np.zeros_like(near);seed[[0,-1],:]=near[[0,-1],:];seed[:,[0,-1]]=near[:,[0,-1]];outside=binary_propagation(seed,mask=near);arr[outside,3]=0;im=Image.fromarray(arr);cutouts[a['id']]=save(im,'transparent-'+a['id']+'.png',a['file'],'connected_background_alpha_only',source_sha256=a['sha256'])
 frames={};mapping=[]
 for id,(index,reason) in REFERENCES.items():
  original=c['originals'][index];im=Image.open(G/original['file']).convert('RGBA')
  if id=='calima-card':im=im.crop((round(im.width/3),round(im.height/3),round(im.width*2/3),round(im.height*2/3)))
  w,h=im.size;mask=Image.new('L',(w,h));d=ImageDraw.Draw(mask)
  polys=POLYGONS.get(index,[])
  if id=='calima-card':polys=[[(.46,.35),(1,.35),(1,1),(0,1),(0,.80),(.46,.80)],[(.76,.04),(1,.04),(1,.31),(.76,.31)]]
  for points in polys:d.polygon([(round(x*w),round(y*h)) for x,y in points],fill=255)
  exclusions={11:[(0,0,1,.22)],47:[(.50,.88,1,1)],53:[(0,.945,1,1)],78:[(.50,.53,.78,.85)],91:[(0,0,.68,.39)],99:[(.12,.79,.96,.96)],102:[(.27,.29,.80,.62)],100:[],105:[(.59,.76,1,1)]}
  for x0,y0,x1,y1 in exclusions.get(index,[]):d.rectangle((round(w*x0),round(h*y0),round(w*x1),round(h*y1)),fill=0)
  # A tiny alpha transition blends paper edges without synthesizing or recoloring illustration pixels.
  mask=mask.filter(ImageFilter.GaussianBlur(30 if id=='calima-card' else 10 if index in [0,100] else 2));arr=np.array(im);arr[:,:,3]=np.minimum(arr[:,:,3],np.array(mask))
  rgb=arr[:,:,:3].astype('int16');paper=(rgb.min(axis=2)>185)&(rgb.mean(axis=2)>220)&(rgb[:,:,0]>=rgb[:,:,1]-5)&(rgb[:,:,1]>=rgb[:,:,2]-5)&(rgb.max(axis=2)-rgb.min(axis=2)<65);empty=arr[:,:,3]==0;matte=binary_propagation(empty,mask=empty|paper);arr[matte,3]=0
  if index==100:
   blue=(rgb[:,:,2]>rgb[:,:,0]+30)&(rgb[:,:,1]>rgb[:,:,0]+25);blue[round(h*.85):]=False;arr[blue,3]=0
  im=Image.fromarray(arr)
  frames[id]=save(im,'frame-'+id+'.png',original['file'],'selected_original_pixels_alpha_only',original_sha256=original['sha256'],regions=polys,source_crop_px=[round(original['width']/3),round(original['height']/3),round(original['width']*2/3),round(original['height']*2/3)] if id=='calima-card' else [0,0,original['width'],original['height']])
  mapping.append(dict(template=id,original=original['file'],original_sha256=original['sha256'],reference_index=index,features=reason,frame=frames[id]['file']))
 # Original pictograms, isolated from surrounding labels and values.
 icons={}
 for name,index,box in [('weather',74,(.34,.27,.49,.40)),('wind',74,(.775,.26,.835,.318)),('humidity',74,(.78,.357,.82,.41)),('seismic',79,(.60,.40,.72,.49)),('depth',79,(.61,.54,.72,.61)),('wave',78,(.01,.36,.19,.50)),('water',78,(.34,.37,.43,.50)),('population',40,(.10,.66,.23,.72))]:
  a=c['originals'][index];src=Image.open(G/a['file']).convert('RGBA');w,h=src.size;im=src.crop(tuple(round(v*(w if j%2==0 else h)) for j,v in enumerate(box)));arr=np.array(im);rgb=arr[:,:,:3];bg=(rgb.min(axis=2)>208)&((rgb.max(axis=2)-rgb.min(axis=2))<35);arr[bg,3]=0;icons[name]=save(Image.fromarray(arr),'icon-'+name+'.png',a['file'],'icon_crop_alpha_only',crop_normalized=box)
 paper_source=c['originals'][60];paper=Image.open(G/paper_source['file']);pw,ph=paper.size;paper_box=[round(pw*.30),round(ph*.33),round(pw*.65),round(ph*.55)];texture=save(paper.crop(paper_box),'vintage-paper.png',paper_source['file'],'texture_crop_only',crop_px=paper_box)
 # Locally served open fonts. No runtime third-party font or AI request.
 fonts=[]
 for family,file in [('archivoblack','ArchivoBlack-Regular.ttf'),('satisfy','Satisfy-Regular.ttf')]:
  folder='apache' if family=='satisfy' else 'ofl'
  license='LICENSE.txt' if family=='satisfy' else 'OFL.txt'
  for remote,name in [(file,file),(license,family+'-'+license)]:
   p=OUT/name
   if not p.exists():p.write_bytes(urlopen('https://raw.githubusercontent.com/google/fonts/main/'+folder+'/'+family+'/'+remote,timeout=30).read())
   b=p.read_bytes();r=dict(file=str(p.relative_to(G)),bytes=len(b),sha256=sha(b),operation='licensed_font',source='https://github.com/google/fonts/tree/main/'+folder+'/'+family);renders.append(r);fonts.append(r)
 thumbs={}
 for a in c['originals']+c['assets']:
  im=Image.open(G/a['file']);im.thumbnail((360,360));p=OUT/('thumb-'+a['sha256'][:20]+'.webp');im.save(p,'WEBP',quality=78,method=5);b=p.read_bytes();thumbs[a['file']]={**dict(file=str(p.relative_to(G)),width=im.width,height=im.height,bytes=len(b),sha256=sha(b),operation='preview_only',source=a['file'])};renders.append(thumbs[a['file']])
 # The append-only originals/assets collections stay byte-for-byte identical.
 renders.extend(r for r in c.get('render_assets',[]) if r.get('operation')=='rendered_template_preview' and (G/r['file']).exists())
 c['render_assets']=list({r['file']:r for r in renders}.values());c['visual']={'version':3,'transparent':cutouts,'frames':frames,'icons':icons,'fonts':fonts,'textures':{'vintage':texture}};c['thumbnails']=thumbs
 (G/'catalog.json').write_text(json.dumps(c,ensure_ascii=False,indent=2)+'\n');(ROOT/'docs/qa/graphics-v2-polish/reference-map.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'originals':len(c['originals']),'unchanged_assets':len(c['assets']),'cutouts':len(cutouts),'frames':len(frames),'icons':len(icons),'thumbnails':len(thumbs),'thumbnail_bytes':sum(r['bytes'] for r in thumbs.values())}))
if __name__=='__main__':main()
