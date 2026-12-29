"""Discovery creates review material; only explicit Studio publication changes news."""
from __future__ import annotations

import asyncio
import hashlib
import re
import unicodedata
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from uuid import UUID, uuid4
from urllib.parse import urljoin, urlsplit, parse_qsl, urlencode
from xml.etree import ElementTree as ET

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException
from sqlalchemy import select, text

from canarias_site.models.studio import StudioDocument
from canarias_site.services import studio
from canarias_site.services.news_fetch import public_url, fetch_page
from canarias_site.utils.islands import VALID_ISLANDS
from src.core.config import settings

CATEGORIES = {'transport':'Transport','environment':'Środowisko','culture':'Kultura','science':'Nauka','tourism':'Turystyka','society':'Społeczeństwo','other':'Inne'}
ISLANDS = {'canarias':'Całe Kanary','tenerife':'Tenerife','gran-canaria':'Gran Canaria','lanzarote':'Lanzarote','fuerteventura':'Fuerteventura','la-palma':'La Palma','la-gomera':'La Gomera','el-hierro':'El Hierro','la-graciosa':'La Graciosa'}
BUILTINS = [
    ('Instituto de Astrofísica de Canarias','canarias','https://www.iac.es/es/divulgacion/noticias?mode=news_list_simple'),
    ('Universidad de La Laguna','tenerife','https://www.ull.es/portal/noticias/feed/'),
    ('Diario de Tenerife · Cabildo','tenerife','https://www.diariodetenerife.info/feed/'),
    ('Escuela de Ingeniería ULPGC','gran-canaria','https://eiic.ulpgc.es/feed/'),
    ('Ayuntamiento de Teguise','canarias','https://teguise.es/feed/'),
    ('Lancelot Digital','lanzarote','https://www.lancelotdigital.com/lanzarote?format=feed&type=rss'),
    ('Canarias Ahora','canarias','https://www.eldiario.es/rss/canariasahora/'),
    ('Noticias Fuerteventura','fuerteventura','https://www.noticiasfuerteventura.com/fuerteventura'),
    ('El Apurón','la-palma','https://elapuron.com/feed/'),
    ('Gomera Noticias','la-gomera','https://www.gomeranoticias.com/feed/'),
    ('Gaceta del Meridiano','el-hierro','https://gacetadelmeridiano.com/feed/'),
    ('Diario de Avisos','tenerife','https://diariodeavisos.elespanol.com/feed/'),
    ('Gobierno de Canarias','canarias','https://www3.gobiernodecanarias.org/noticias/feed'),
    ('Webtenerife','tenerife','https://www.webtenerife.com/blogcorporativo/'),
    ('Turismo de Gran Canaria','gran-canaria','https://www.grancanaria.com/turismo/es/area-profesional/noticias/'),
    ('Turismo Lanzarote','lanzarote','https://corporativa.turismolanzarote.com/category/noticias/'),
    ('Visit La Graciosa','la-graciosa','https://www.visitlagraciosa.com/blog/'),
    ('Cabildo de La Palma','la-palma','https://www.cabildodelapalma.es/es/noticias'),
    ('Cabildo de La Gomera','la-gomera','https://www.lagomera.es/noticias/1'),
    ('Cabildo de El Hierro','el-hierro','https://www.elhierro.es/es/noticias'),
    ('Cabildo de Fuerteventura','fuerteventura','https://www.cabildofuer.es/cabildo/noticias/'),
]


def scope(island):
    if island not in VALID_ISLANDS and island != 'canarias':
        raise ValueError('Wybierz wyspę albo całe Kanary.')
    return island


def source_key(url):
    return hashlib.sha256(public_url(url).encode()).hexdigest()


def plain(value, limit=18000):
    return BeautifulSoup(str(value or ''), 'html.parser').get_text(' ', strip=True)[:limit]


def extract(page):
    soup = BeautifulSoup(page['html'], 'html.parser')
    for tag in soup(['script','style','nav','header','footer','aside','form','noscript']):
        tag.decompose()
    title = soup.find('h1') or soup.find('title')
    body = soup.find('article') or soup.find('main') or soup.body or soup
    paragraphs = [p.get_text(' ', strip=True) for p in body.select('h1,h2,h3,p,li')]
    material = '\n\n'.join(p for p in paragraphs if len(p) > 12)[:18000]
    if not material:
        raise ValueError('Nie znaleziono czytelnego tekstu. Wklej materiał ręcznie.')
    return {'title':plain(title.get_text() if title else urlsplit(page['url']).hostname, 250), 'source_url':page['url'], 'material':material}


def candidates(page, limit=10):
    raw = page['html']
    if isinstance(raw, str): raw = raw.encode()
    items = []
    if 'xml' in page['content_type'] or raw.lstrip().startswith((b'<?xml',b'<rss',b'<feed')):
        if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
            raise ValueError('Kanał zawiera niedozwolone deklaracje XML.')
        root = ET.fromstring(raw)
        for entry in root.iter():
            if entry.tag.split('}')[-1] not in {'item','entry'}: continue
            values = {child.tag.split('}')[-1]:child for child in entry}
            link = values.get('link')
            url = link.get('href') or link.text if link is not None else ''
            title = values.get('title')
            excerpt = next((values[k].text for k in ('description','summary','content') if k in values), '')
            items.append({'title':plain(title.text if title is not None else '',250),'source_url':urljoin(page['url'],url or ''),'excerpt':plain(excerpt,1200),'published_at':next((values[k].text for k in ('pubDate','published','date') if k in values),None)})
    else:
        soup = BeautifulSoup(raw,'html.parser')
        if (urlsplit(page['url']).hostname or '').removeprefix('www.') == 'iac.es':
            for tr in soup.select('tbody tr'):
                anchor = tr.select_one('.views-field-title a[href]')
                stamp = tr.select_one('time[datetime]')
                if anchor and stamp:
                    items.append({'title':plain(anchor.get_text(),250),'source_url':urljoin(page['url'],anchor['href']),'excerpt':'','published_at':stamp['datetime']})
            return items[:limit]
        article = soup.find('article')
        if article and article.find('h1'):
            material = extract(page)
            items.append({'title':material['title'],'source_url':page['url'],'excerpt':material['material'][:1200]})
        for tag in soup(['nav','footer','aside','script','style']):tag.decompose()
        for header in soup.find_all('header'):
            if not header.find_parent('article'): header.decompose()
        for anchor in soup.select('h2 a[href],h3 a[href]'):
            url = urljoin(page['url'],anchor.get('href',''))
            if urlsplit(url).hostname != urlsplit(page['url']).hostname:continue
            if urlsplit(url).path.rstrip('/') == urlsplit(page['url']).path.rstrip('/'):continue
            title = plain(anchor.get_text(),250)
            card = anchor.find_parent(['article','li'])
            stamp = card.select_one('time[datetime]:not([itemprop="dateModified"]):not([itemprop="startDate"]):not([itemprop="endDate"]):not(.updated)') if card and len(card.select('h2,h3')) == 1 else None
            paragraph = card.find('p') if card else None
            if len(title)>=10:items.append({'title':title,'source_url':url,'excerpt':plain(paragraph.get_text(),400) if paragraph else '', 'published_at':stamp['datetime'] if stamp else None})
    unique = {}
    for item in items:
        try: item['source_url']=public_url(item['source_url'])
        except ValueError:continue
        if item.get('published_at') is None: item.pop('published_at',None)
        if item['title']:unique.setdefault(item['source_url'],item)
    return list(unique.values())[:limit]


async def sources(session):
    values = {source_key(url):{'id':source_key(url),'name':name,'url':url,'island':island,'active':True,'version':0} for name,island,url in BUILTINS}
    rows = (await session.scalars(select(StudioDocument).where(StudioDocument.kind=='news-source'))).all()
    for row in rows:values[row.record_key]={'id':row.record_key,**row.draft,'version':row.version}
    return {'items':sorted(values.values(),key=lambda v:(v['island'],v['name']))}


async def save_source(session, name, url, island, active=True, expected_version=0):
    if not name.strip():raise ValueError('Wpisz nazwę źródła.')
    url=public_url(url);scope(island);key=source_key(url)
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),{'key':'news-source:'+key})
    row=await session.scalar(select(StudioDocument).where(StudioDocument.kind=='news-source',StudioDocument.record_key==key).with_for_update())
    if row and row.version!=expected_version:raise HTTPException(409,'Źródło zmieniło się. Odśwież listę.')
    if not row:
        if expected_version:raise HTTPException(409,'Odśwież listę źródeł.')
        row=StudioDocument(id=uuid4(),kind='news-source',island='canarias',resource='news',record_key=key,draft={},published=None,version=0,base_fingerprint=studio.fingerprint(None),status='source',updated_at=datetime.now(timezone.utc));session.add(row)
    row.draft={'name':name.strip(),'url':url,'island':island,'active':active};row.version+=1;row.updated_at=datetime.now(timezone.utc)
    await session.flush();await studio._revision(session,row,'news_source_update');await session.commit()
    return {'id':key,**row.draft,'version':row.version}


# Editorial discovery presets. One bounded provider request per click.
NEWS_SEARCH_TOPICS = {
    'interesting': 'novedades de interés para residentes y visitantes, cultura, naturaleza, ciencia, gastronomía, patrimonio, movilidad y apertura de lugares',
    'culture': 'cultura exposiciones teatro música fiestas patrimonio tradiciones',
    'food': 'gastronomía mercados productos locales restaurantes ferias gastronómicas',
    'nature': 'naturaleza biodiversidad volcanes senderos parques medio ambiente',
    'transport': 'transporte movilidad nuevas rutas vuelos ferris carreteras',
    'discovery': 'ciencia descubrimientos arqueología astronomía investigación',
    'tourism': 'turismo novedades lugares apertura museos actividades',
    'life': 'vida local servicios públicos cambios prácticos vivienda economía local',
}
REGIONAL_MEDIA = ('rtvc.es', 'eldiario.es', 'cadenaser.com')
ISLAND_MEDIA = {
    'tenerife': ('diariodeavisos.elespanol.com',),
    'gran-canaria': ('laprovincia.es',),
    'lanzarote': ('lancelotdigital.com',),
    'fuerteventura': ('noticiasfuerteventura.com',),
    'la-palma': ('elapuron.com',),
    'la-gomera': ('gomeranoticias.com',),
    'el-hierro': ('gacetadelmeridiano.com',),
    'la-graciosa': ('lancelotdigital.com',),
}
SEARCH_DAYS = (1, 3, 7)
GENERIC_NEWS_PATHS = {'noticias', 'actualidad', 'portada', 'inicio', 'news', 'home', 'canarias', 'ultimas-noticias'}


def search_parameters(query, island, limit, days, topic, source_scope):
    scope(island)
    if days not in SEARCH_DAYS or topic not in NEWS_SEARCH_TOPICS or source_scope not in {'all', 'media'}:
        raise ValueError('Nieprawidłowe filtry wyszukiwania.')
    geography = 'Islas Canarias' if island == 'canarias' else ISLANDS[island] + ', Islas Canarias'
    phrase = f'{query.strip()[:160] or NEWS_SEARCH_TOPICS[topic]}. {geography}'
    if query.strip() and topic != 'interesting':
        phrase += '. ' + NEWS_SEARCH_TOPICS[topic]
    phrase += '. Noticias recientes, artículos concretos, no portadas ni listados.'
    params = {'query': phrase, 'topic': 'news', 'days': days, 'max_results': limit,
              'search_depth': 'basic', 'include_answer': False, 'include_raw_content': False}
    if source_scope == 'media':
        domains = list(REGIONAL_MEDIA)
        if island == 'canarias':
            domains.extend(domain for group in ISLAND_MEDIA.values() for domain in group)
        else:
            domains.extend(ISLAND_MEDIA[island])
        params['include_domains'] = list(dict.fromkeys(domains))
    return params


def search_results(rows, limit, days):
    """Deduplicate review leads, never infer dates or an article's confirmed island."""
    items, seen_urls, seen_titles = [], set(), set()
    now = datetime.now(timezone.utc)
    for row in rows:
        try:
            url = public_url(row.get('url', ''))
        except (ValueError, AttributeError):
            continue
        parsed = urlsplit(url)
        path = parsed.path.strip('/').casefold()
        title = plain(row.get('title'), 250)
        if not path or path in GENERIC_NEWS_PATHS or len(title) < 10:
            continue
        if set(path.split('/')) & {'tag', 'tags', 'category', 'categories', 'categoria', 'categorias', 'author', 'search', 'busqueda', 'etiqueta', 'etiquetas'}:
            continue
        title_key = ' '.join(re.findall(r'\w+', title.casefold()))
        # Tracking parameters and fragments do not make a new candidate.
        query = urlencode([(k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=True)
                           if not k.casefold().startswith('utm_') and k.casefold() not in {'fbclid', 'gclid'}])
        url_key = (parsed.hostname.removeprefix('www.'), parsed.path.rstrip('/'), query)
        if url_key in seen_urls or title_key in seen_titles:
            continue
        published = None
        raw_date = row.get('published_date') or row.get('published_at')
        if raw_date:
            try:
                dt = datetime.fromisoformat(str(raw_date).replace('Z', '+00:00'))
            except ValueError:
                try:
                    dt = parsedate_to_datetime(str(raw_date))
                except (ValueError, TypeError, OverflowError):
                    dt = None
            if dt is not None:
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                dt = dt.astimezone(timezone.utc)
                # Compare calendar days; providers may give dates without a time.
                if dt.date() < (now - timedelta(days=days)).date() or dt.date() > now.date():
                    continue
                published = dt.date().isoformat()
        seen_urls.add(url_key)
        seen_titles.add(title_key)
        items.append({'title': title, 'source_url': url, 'excerpt': plain(row.get('content'), 1200),
                      'source': row.get('source') or parsed.hostname, 'published_at': published})
        if len(items) >= limit:
            break
    return items



def _fold(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(value).casefold()) if not unicodedata.combining(c))


_TOPIC_WORDS = {
    'culture': 'cultur exposicion teatro musica fiesta patrimonio tradicion carnaval concierto opera museo festival'.split(),
    'food': 'gastronom mercado restaurante feria producto cocina queso vino'.split(),
    'nature': 'naturaleza biodivers volc sender parques medio ambiente fauna flora cetace'.split(),
    'transport': 'transporte movilidad ruta vuelo ferry ferri carretera guagua aeropuerto puerto'.split(),
    'discovery': 'ciencia descubr arqueolog astronom investig universidad espacio telescop'.split(),
    'tourism': 'turismo apertura museo actividad visitante playa sender'.split(),
    'life': 'servicio vivienda economia local salud educacion comercio'.split(),
}
_GEOGRAPHY = {'tenerife': ('tenerife','tinerfen','la laguna'), 'gran-canaria': ('gran canaria','grancanaria','las palmas de gran canaria'), 'lanzarote': ('lanzarote','conejero','teguise'), 'fuerteventura': ('fuerteventura','majorero'), 'la-palma': ('la palma','palmero'), 'la-gomera': ('la gomera','gomero'), 'el-hierro': ('el hierro','herreno'), 'la-graciosa': ('la graciosa',)}


def _local_rank(items, query, topic, limit):
    terms = [t for t in re.findall(r'\w+', _fold(query)) if len(t) > 2 and t not in {'los','las','del','para','con','una','que'}]
    words = _TOPIC_WORDS.get(topic, [word for key, group in _TOPIC_WORDS.items() if key != 'life' for word in group])
    scored = []
    for item in items:
        title = _fold(item['title'])
        material = title + ' ' + _fold(item.get('excerpt',''))
        matches = sum(term in material for term in terms)
        hits = sum(word in material for word in words)
        if terms and not matches:
            continue
        if not terms and topic != 'interesting' and not hits:
            continue
        if not terms and topic == 'interesting' and not hits:
            continue
        routine = sum(word in title for word in ('licitacion','subvencion','convocatoria de empleo','pleno ordinario','adjudicacion'))
        score = 8 * matches + 3 * hits - 3 * routine
        scored.append((bool(item.get('published_at')), score, item.get('published_at') or '', item))
    scored.sort(key=lambda row: row[:3], reverse=True)
    selected, leftovers, counts = [], [], {}
    for _, _, _, item in scored:
        host = urlsplit(item['source_url']).hostname
        if counts.get(host, 0) >= max(2,limit//3):
            leftovers.append(item)
        else:
            selected.append(item)
            counts[host] = counts.get(host,0) + 1
    return (selected + leftovers)[:limit]


async def discover_sources(session, query='', island='canarias', limit=10, days=3, topic='interesting', source_scope='all'):
    search_parameters(query,island,limit,days,topic,source_scope)
    registry = (await sources(session))['items']
    domains = set(REGIONAL_MEDIA + tuple(domain for group in ISLAND_MEDIA.values() for domain in group))
    def is_media(url):
        host = (urlsplit(url).hostname or '').removeprefix('www.')
        return any(host == d or host.endswith('.'+d) for d in domains)
    selected = [s for s in registry if s['active'] and (island == 'canarias' or s['island'] in (island,'canarias') or (island == 'la-graciosa' and s['island'] == 'lanzarote')) and (source_scope == 'all' or is_media(s['url']))][:24]
    gate = asyncio.Semaphore(8)

    async def collect(source):
        async with gate:
            page = await asyncio.to_thread(fetch_page,public_url(source['url']))
            rows = []
            for item in candidates(page, 40):
                if island != 'canarias' and source['island'] != island:
                    if not any(term in _fold(item['title']+' '+item.get('excerpt','')) for term in _GEOGRAPHY[island]):
                        continue
                rows.append({'url':item['source_url'],'title':item['title'],'content':item.get('excerpt',''),'published_at':item.get('published_at'),'source':source['name']})
            return rows

    tasks = {asyncio.create_task(collect(s)):s for s in selected}
    done, pending = await asyncio.wait(tasks,timeout=22) if tasks else (set(),set())
    rows, report = [], []
    for task, source in tasks.items():
        if task in pending:
            task.cancel()
            report.append({'name':source['name'],'ok':False,'count':0})
            continue
        try:
            found = task.result()
            rows.extend(found)
            report.append({'name':source['name'],'ok':True,'count':len(found)})
        except Exception:
            report.append({'name':source['name'],'ok':False,'count':0})
    if pending:
        await asyncio.gather(*pending,return_exceptions=True)
    items = _local_rank(search_results(rows,len(rows),days),query,topic,limit)
    return {'items':items,'method':'sources','sources':report}


async def discover(url='', query='', island='canarias', limit=10, days=3, topic='interesting', source_scope='all'):
    scope(island)
    if url:
        try:return {'items':candidates(await asyncio.to_thread(fetch_page,public_url(url)),limit),'method':'source'}
        except ET.ParseError as exc:raise ValueError('Nie można odczytać kanału RSS/Atom.') from exc
    params = search_parameters(query, island, limit, days, topic, source_scope)
    if not settings.tavily_api_key:raise HTTPException(503,'Wyszukiwanie internetowe wymaga skonfigurowanego Tavily. Dodawanie ręczne i pobieranie z linku działają niezależnie.')
    async with httpx.AsyncClient(timeout=25) as client:
        try:
            response=await client.post('https://api.tavily.com/search',headers={'Authorization':'Bearer '+settings.tavily_api_key.get_secret_value()},json=params)
            response.raise_for_status();result=response.json()
        except (httpx.HTTPError,ValueError) as exc:raise HTTPException(502,'Wyszukiwanie nie powiodło się. Spróbuj ponownie albo podaj link.') from exc
    return {'items': search_results(result.get('results', []), limit, days), 'method': 'search'}


async def create_draft(session, *, title, description, summary, source_url, island, category, request_id):
    scope(island)
    if category not in CATEGORIES:raise ValueError('Wybierz kategorię wiadomości.')
    if source_url:source_url=public_url(source_url)
    origin=source_key(source_url) if source_url else str(request_id)
    identity={'kind':'news','island':island,'resource':'news','record_key':'new:noticias-'+origin}
    await session.execute(text("SELECT pg_advisory_xact_lock(hashtextextended(:key,0))"),{'key':'noticias:'+island+':'+origin})
    row=await session.scalar(select(StudioDocument).where(StudioDocument.kind=='news',StudioDocument.island==island,StudioDocument.draft['_studio_news_origin'].as_string()==origin))
    if row:return {'record':studio.document_view(row),'existing':True}
    payload={'title':title.strip(),'summary':summary.strip(),'description':description.strip(),'source_url':source_url,'url':'','source':'Canarias Cerca','category':category,'topics':[category],'island':island,'language':'es','hidden':False,'show_links':True,'published_at':datetime.now(timezone.utc).isoformat(),'_studio_news_origin':origin}
    record=await studio.save_draft(session,identity,payload,0,studio.fingerprint(None))
    return {'record':record,'existing':False}


async def queue(session, island='canarias', status='', q='', offset=0):
    scope(island)
    rows=(await session.scalars(select(StudioDocument).where(StudioDocument.kind=='news').order_by(StudioDocument.updated_at.desc()))).all()
    rows=[r for r in rows if (island=='canarias' or r.island==island) and (not status or r.status==status) and (not q or q.casefold() in str(r.draft.get('title','')).casefold())]
    return {'items':[studio.document_view(row) for row in rows[offset:offset+50]],'count':len(rows),'offset':offset}
