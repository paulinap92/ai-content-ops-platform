"""Import the approved boards without resampling; retain originals and crop provenance.

Usage: python tools/import_graphics.py ZIP FRONTEND/assets/calendar
Requires Pillow only for this one-time editorial import, not the Studio runtime.
"""
import hashlib
import json
from pathlib import Path
import shutil
import sys
import zipfile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'content-agent-api/canarias_site/studio/graphics'
CATEGORIES = {
    'monthly': 'Ilustraciones mensuales', 'islands': 'Ilustraciones de las islas',
    'symbols': 'Símbolos regionales', 'backgrounds': 'Fondos y decoración',
    'information': 'Plantillas informativas', 'tourism': 'Plantillas turísticas',
    'events': 'Plantillas de eventos', 'weather': 'Plantillas meteorológicas',
    'statistics': 'Plantillas estadísticas',
}

def build(archive, calendar):
    ROOT.mkdir(parents=True, exist_ok=True)
    originals = ROOT / 'originals'
    originals.mkdir(exist_ok=True)
    assets = []
    boards = []
    def register(path, label, category, source, box=None, **extra):
        im = Image.open(path)
        entry = dict(id=path.stem, file=str(path.relative_to(ROOT)), label=label,
                     category=category, width=im.width, height=im.height,
                     source=source, crop=box, sha256=hashlib.sha256(path.read_bytes()).hexdigest(), **extra)
        assets.append(entry)
        return entry
    def crop(source, name, label, category, box, **extra):
        p = ROOT / category / (name + '.png')
        p.parent.mkdir(exist_ok=True)
        Image.open(originals / source).crop(box).save(p)
        return register(p, label, category, source, list(box), **extra)
    with zipfile.ZipFile(archive) as z:
        for item in sorted(z.infolist(), key=lambda i:i.filename):
            if not item.filename.lower().endswith('.png') or '/' in item.filename:
                continue
            data = z.read(item)
            path = originals / item.filename
            path.write_bytes(data)
            im = Image.open(path)
            boards.append(dict(file='originals/'+item.filename, width=im.width, height=im.height,
                               sha256=hashlib.sha256(data).hexdigest(), bytes=len(data)))
    if len(boards) != 11:
        raise ValueError('Expected exactly the eleven approved PNG boards')
    months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
    for i, label in enumerate(months, 1):
        p = ROOT/'monthly'/f'{i:02}.webp'
        p.parent.mkdir(exist_ok=True)
        shutil.copyfile(Path(calendar)/p.name, p)
        register(p, label, 'monthly', f'canarias-frontend/assets/calendar/{p.name}', month=i, style='watercolor')
    # Each board is retained byte-for-byte; crops keep native pixels and omit labels where practical.
    for n in range(1,4):
        source = next(p.name for p in originals.glob(f'0{n}-*.png'))
        crop(source, f'noticias-{n}', f'Noticias · editorial {n}', 'information', (0,450,1254,1180), style='editorial', topic='news')
    source='05-kolekcje-rozne-style.png'
    cards=[('noticias-flat','Noticias','information','news'),('fiestas','Fiestas','events','events'),('rutas','Rutas','tourism','routes'),
           ('agenda','Agenda semanal','events','agenda'),('playas','Playas','tourism','places'),('lanzarote','Lanzarote','tourism','places'),
           ('planes','Planes de fin de semana','events','agenda'),('carnaval','Carnaval','events','events'),('meteorologia','Meteorología','weather','weather')]
    for i,(name,label,category,topic) in enumerate(cards):
        col,row=i%3,i//3
        # Weather crop excludes the baked-in empty forecast panel.
        box=(col*512+6,row*341+100,(col+1)*512-6,(row+1)*341-8)
        if name=='meteorologia':box=(1030,790,1190,1010)
        if name=='planes':box=(6,855,504,1015)
        if name=='lanzarote':box=(1030,490,1530,673)
        crop(source,name,label,category,box,style='flat' if name in ('playas','meteorologia') else 'editorial',topic=topic)
    source='06-gastronomia-fiesta-calima-datos.png'
    for i,name,label,category,topic in [(0,'gastronomia','Gastronomía','tourism','places'),(2,'tenerife','Tenerife','tourism','places'),
            (3,'tradiciones','Tradiciones','events','events'),(4,'calima','Calima','weather','calima'),
            (5,'sismos','Actividad sísmica','information','seismic'),(6,'laurisilva','Laurisilva','tourism','routes'),
            (7,'navidad','Navidad','events','events')]:
        col,row=i%3,i//3
        box=(col*482+10,row*362+150,(col+1)*482-10,(row+1)*362-10)
        if name=='calima':box=(700,485,950,714) # excludes baked-in icon values
        if name=='sismos':box=(974,540,1240,714) # excludes the decorative statistic cards
        crop(source,name,label,category,box,style='editorial',topic=topic)
    # Island silhouettes are illustrative artwork, not cartographic geometry.
    for i,(name,label) in enumerate([('tenerife','Tenerife'),('gran-canaria','Gran Canaria'),('lanzarote','Lanzarote'),('fuerteventura','Fuerteventura'),('la-palma','La Palma'),('la-gomera','La Gomera'),('el-hierro','El Hierro'),('la-graciosa','La Graciosa')]):
        col,row=i%4,i//4
        crop('10-sylwetki-wysp.png','island-'+name,label,'islands',(col*384+8,row*512+12,(col+1)*384-8,(row+1)*512-12),style='flat',topic='places',island=name)
    for i,(name,label) in enumerate([('teide','Teide'),('drago','Drago'),('ola','Atlántico'),('palmera','Palmera'),('volcan','Volcán'),('laurisilva','Laurisilva'),('balcon','Balcón canario'),('timple','Tambor y fiesta')]):
        col,row=i%4,i//4
        crop('11-symbole-kanaryjskie.png','symbol-'+name,label,'symbols',(col*384+8,row*512+12,(col+1)*384-8,(row+1)*512-12),style='flat',topic='places')
    for i,source in enumerate(['07-observatorio-statystyki-01.png','08-observatorio-statystyki-02.png','09-observatorio-statystyki-03.png'],1):
        # Only regional decoration: baked-in bars, donut and trend are NOT rendered as data.
        box=(0,1120,1122,1402) if i<3 else (0,190,1122,550)
        crop(source,f'observatorio-{i}',f'Observatorio · {i}','statistics',box,style='minimal' if i==2 else 'flat',topic='observatorio')
    crop('02-noticias-editorial-02.png','atlantic-background','Atlántico','backgrounds',(0,450,1254,1180),style='editorial',topic='news')
    (ROOT/'catalog.json').write_text(json.dumps(dict(version=1,categories=CATEGORIES,originals=boards,assets=assets),ensure_ascii=False,indent=2)+'\n')
    print(f'{len(boards)} original boards, {len(assets)} native-resolution assets')

if __name__ == '__main__':
    build(*sys.argv[1:])
