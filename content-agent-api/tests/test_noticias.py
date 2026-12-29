from contextlib import asynccontextmanager
from types import SimpleNamespace
from uuid import uuid4
import json
import os
import socket

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import select

from canarias_site.services import news_desk as desk, news_fetch, studio
from canarias_site.models.design_db import NewsItem
from canarias_site.models.studio import StudioDocument
from canarias_site.api.noticias import router
from canarias_site.services.studio_auth import studio_session
from src.core.auth import authentication
from src.services import canarias_publisher
from src.domain.schemas import CanariasPublishRequest
from tests.test_site_sql import session


def test_source_extraction_rss_atom_and_html_are_review_material_only():
    rss=b'<rss><channel><item><title>Nuevo transporte</title><link>https://example.com/news/1</link><description>&lt;p&gt;Material RSS&lt;/p&gt;</description></item><item><title>Duplicate</title><link>https://example.com/news/1</link></item></channel></rss>'
    rows=desk.candidates({'url':'https://example.com/feed','html':rss,'content_type':'application/rss+xml'})
    assert rows==[{'title':'Nuevo transporte','source_url':'https://example.com/news/1','excerpt':'Material RSS'}]
    atom=b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Noticias de cultura</title><link href="https://example.com/culture"/><summary>Texto</summary></entry></feed>'
    assert desk.candidates({'url':'https://example.com/feed','html':atom,'content_type':'application/atom+xml'})[0]['title']=='Noticias de cultura'
    page={'url':'https://example.com/news','html':'<main><h1>Titulo</h1><script>SECRET</script><p>Un texto para preparar una noticia.</p><h2><a href="/detail">Otro titular importante</a></h2><h2><a href="http://127.0.0.1/private">Private</a></h2></main>','content_type':'text/html'}
    assert 'SECRET' not in desk.extract(page)['material']
    assert desk.candidates(page)[0]['source_url']=='https://example.com/detail'
    with pytest.raises(ValueError):desk.candidates({'url':'https://example.com/','html':b'<!DOCTYPE rss [<!ENTITY x "bad">]><rss/>','content_type':'application/xml'})


@pytest.mark.parametrize('url',['http://127.0.0.1/','http://[::1]/','http://169.254.169.254/latest','https://user:pass@example.com/','file:///etc/passwd','https://foo.internal/','https://example.com:5432/'])
def test_private_urls_are_not_fetchable(url):
    with pytest.raises(ValueError):news_fetch.public_url(url)


def test_fetch_pins_validated_address_and_checks_redirects(monkeypatch):
    monkeypatch.setattr(socket,'getaddrinfo',lambda *a,**k:[(socket.AF_INET,socket.SOCK_STREAM,6,'',('127.0.0.1',443))])
    with pytest.raises(ValueError):news_fetch.public_address('evil.example',443)
    calls=[]
    class Response:
        status=302
        def getheader(self,key,default=None):return 'http://127.0.0.1/private' if key=='Location' else default
    class Connection:
        def __init__(self,*a,**k):pass
        def request(self,*a,**k):calls.append(a)
        def getresponse(self):return Response()
        def close(self):pass
    monkeypatch.setattr(news_fetch,'PinnedHTTPS',Connection)
    with pytest.raises(ValueError):news_fetch.fetch_page('https://example.com/news')
    assert len(calls)==1


def test_https_connection_uses_validated_ip_and_original_tls_name(monkeypatch):
    calls=[]
    monkeypatch.setattr(news_fetch,'public_address',lambda host,port:'93.184.216.34')
    fake_socket=object()
    monkeypatch.setattr(socket,'create_connection',lambda address,timeout:(calls.append(address) or fake_socket))
    connection=news_fetch.PinnedHTTPS('example.com',timeout=12)
    connection._context=SimpleNamespace(wrap_socket=lambda sock,server_hostname:(calls.append(server_hostname) or sock))
    connection.connect()
    assert calls==[('93.184.216.34',443),'example.com']


def test_news_desk_endpoints_require_the_existing_login(monkeypatch):
    monkeypatch.setenv('EDITOR_TOKEN','isolated-editor-test-credential-1234567890')
    app=FastAPI();app.middleware('http')(authentication);app.include_router(router)
    app.dependency_overrides[studio_session]=lambda:None
    with TestClient(app,base_url='https://editor.example') as client:
        for path in ['options','sources','queue']:
            assert client.get('/site/api/noticias/'+path).status_code==401
        for path in ['draft','discover','extract','sources']:
            assert client.post('/site/api/noticias/'+path,json={}).status_code==401
        token={'Authorization':'Bearer isolated-editor-test-credential-1234567890'}
        assert client.get('/site/api/noticias/options',headers=token).status_code==200
        assert client.post('/site/api/noticias/discover',json={'url':'https://example.com/','query':'test'},headers=token).status_code==422


@pytest.mark.asyncio
@pytest.mark.skipif(not os.getenv('CC_SQL_TEST_URL'),reason='Disposable PostgreSQL required')
async def test_discover_manual_draft_publication_visibility_and_deduplication(session,monkeypatch):
    url='https://example.com/news/'+uuid4().hex
    monkeypatch.setattr(desk,'fetch_page',lambda value:{'url':value,'html':f'<rss><channel><item><title>Una noticia propia</title><link>{url}</link><description>Material para redactar</description></item></channel></rss>'.encode(),'content_type':'application/rss+xml'})
    source=await desk.save_source(session,'Custom source',url,'tenerife')
    assert source['version']==1 and source['active']
    source=await desk.save_source(session,'Custom source',url,'tenerife',False,1)
    assert source['version']==2 and not source['active']
    assert any(r['id']==source['id'] for r in (await desk.sources(session))['items'])
    proposal=(await desk.discover(url=url,island='tenerife'))['items'][0]
    assert await session.scalar(select(NewsItem).where(NewsItem.url==url)) is None
    inputs={'title':proposal['title'],'description':'## Información\n\nUna noticia escrita por la redacción.','summary':'Nuestro resumen.','source_url':url,'island':'tenerife','category':'transport','request_id':uuid4()}
    saved=await desk.create_draft(session,**inputs)
    assert saved['record']['published'] is None
    again=await desk.create_draft(session,**{**inputs,'description':'Do not overwrite'})
    assert again['existing'] and again['record']['id']==saved['record']['id']
    assert again['record']['draft']['description']==inputs['description']
    pub=await studio.publish(session,saved['record']['id'],saved['record']['version'])
    key=pub['identity']['record_key']
    assert pub['published']['description']==inputs['description']
    assert '_studio_news_origin' not in pub['published']
    assert pub['published']['url']=='' and pub['published']['source_url']==url
    assert pub['published']['cc_studio_links']['links'][0]['url']==url
    assert (await desk.create_draft(session,**inputs))['record']['identity']['record_key']==key
    hidden=await studio.save_draft(session,pub['identity'],{**pub['draft'],'hidden':True},pub['version'],pub['base_fingerprint'])
    hidden=await studio.publish(session,hidden['id'],hidden['version'])
    assert hidden['published']['hidden']
    rows=(await desk.queue(session,'tenerife','hidden'))['items']
    assert any(r['id']==pub['id'] for r in rows)
    assert not (await desk.queue(session,'el-hierro'))['items']


@pytest.mark.asyncio
@pytest.mark.skipif(not os.getenv('CC_SQL_TEST_URL'),reason='Disposable PostgreSQL required')
async def test_ai_draft_cannot_publish_empty_material_and_delivers_into_noticias(session,tmp_path,monkeypatch):
    saved=(await desk.create_draft(session,title='Noticia con AI',description='',summary='',source_url='',island='canarias',category='science',request_id=uuid4()))['record']
    with pytest.raises(ValueError,match='treść'):await studio.publish(session,saved['id'],saved['version'])
    package={'type':'news','island':'tenerife','category':'news','slug':'ai-noticia','sources':[],'public_content':{'es':{'title':'Título revisado','summary':'Resumen verificado','body_markdown':'Cuerpo para revisar.'}}}
    path=tmp_path/'news.json';path.write_text(json.dumps(package))
    @asynccontextmanager
    async def scope():yield session
    monkeypatch.setattr(canarias_publisher,'session_scope',scope)
    monkeypatch.setattr(canarias_publisher,'settings',SimpleNamespace(canarias_publish_enabled=True,content_language_codes=('es',)))
    target={'identity':saved['identity'],'payload':saved['draft'],'version':saved['version'],'base_fingerprint':saved['base_fingerprint']}
    result=await canarias_publisher.CanariasPublisherService().publish_file(file_path=str(path),request=CanariasPublishRequest(section='nature'),site_target=target)
    row=result.backend_response
    assert row['identity']['kind']=='news' and row['identity']['island']=='canarias' and row['published'] is None
    assert row['draft']['title']=='Título revisado' and row['draft']['category']=='science'
    assert row['draft']['description']=='Cuerpo para revisar.'
    published=await studio.publish(session,row['id'],row['version'])
    assert published['published']['title']=='Título revisado'


@pytest.mark.parametrize('kind,review,expected',[('news',False,'ready'),('news',True,'awaiting_review'),('guide',False,'awaiting_review')])
def test_simple_news_generation_keeps_publication_review_but_skips_outline_review(monkeypatch,kind,review,expected):
    from langgraph.checkpoint.memory import MemorySaver
    from src.agent import graph as module
    monkeypatch.setattr(module,'research',lambda state:{'research_data':'Facts'})
    monkeypatch.setattr(module,'curate',lambda state:{'outline':'Outline','status':'awaiting_review'})
    monkeypatch.setattr(module,'write',lambda state:{'draft':'Private draft','status':'exporting'})
    monkeypatch.setattr(module,'publish',lambda state:{'status':'ready','file_path':'private.json'})
    graph=module.build_content_agent(MemorySaver())
    config={'configurable':{'thread_id':str(uuid4())}}
    graph.invoke({'topic':'Test','content_type_hint':kind,'review_outline':review},config)
    snapshot=graph.get_state(config)
    assert snapshot.values['status']==expected
    assert bool(snapshot.next)==(expected=='awaiting_review')


def test_news_search_presets_scope_and_cost():
    params = desk.search_parameters('', 'la-graciosa', 20, 7, 'food', 'media')
    assert params['topic'] == 'news' and params['days'] == 7
    assert params['search_depth'] == 'basic' and params['max_results'] == 20
    assert 'gastronomía' in params['query'] and 'La Graciosa' in params['query']
    assert 'lancelotdigital.com' in params['include_domains']
    for island in desk.VALID_ISLANDS:
        assert desk.ISLAND_MEDIA[island]
        assert desk.ISLANDS[island] in desk.search_parameters('', island, 10, 3, 'culture', 'all')['query']
    assert 'include_domains' not in desk.search_parameters('carnaval', 'canarias', 10, 1, 'interesting', 'all')
    with pytest.raises(ValueError):
        desk.search_parameters('', 'canarias', 10, 99, 'interesting', 'all')


def test_search_results_reject_homepages_old_and_duplicate_candidates():
    from datetime import datetime, timezone, timedelta
    today = datetime.now(timezone.utc).date().isoformat()
    old = (datetime.now(timezone.utc) - timedelta(days=30)).date().isoformat()
    rows = [
        {'url':'https://example.com/', 'title':'Últimas noticias Canarias'},
        {'url':'https://example.com/category/cultura', 'title':'Cultura de Canarias'},
        {'url':'https://example.com/old-story', 'title':'Una noticia antigua', 'published_date':old},
        {'url':'http://127.0.0.1/story', 'title':'This is not a public source'},
        {'url':'https://example.com/new-story?utm_source=x', 'title':'Nueva exposición en la isla', 'published_date':today},
        {'url':'https://example.com/new-story?utm_source=y', 'title':'Otro titular del mismo artículo'},
        {'url':'https://other.example/story', 'title':'Nueva exposición en la isla'},
        {'url':'https://example.com/no-date', 'title':'Una noticia sin fecha detectable'},
    ]
    result = desk.search_results(rows, 20, 3)
    assert len(result) == 2
    assert result[0]['published_at'] == today and result[0]['source'] == 'example.com'
    assert result[1]['published_at'] is None


@pytest.mark.asyncio
async def test_tavily_discover_one_request_with_filters(monkeypatch):
    calls = []
    class Client:
        def __init__(self, **kw): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *args): pass
        async def post(self, url, **kw):
            calls.append(kw['json'])
            return SimpleNamespace(raise_for_status=lambda: None, json=lambda: {'results': []})
    monkeypatch.setattr(desk.httpx, 'AsyncClient', Client)
    monkeypatch.setattr(desk, 'settings', SimpleNamespace(tavily_api_key=SimpleNamespace(get_secret_value=lambda: 'test')))
    assert (await desk.discover(island='el-hierro', topic='nature', days=1, source_scope='media'))['items'] == []
    assert len(calls) == 1
    assert calls[0]['days'] == 1 and 'El Hierro' in calls[0]['query']
    assert 'gacetadelmeridiano.com' in calls[0]['include_domains']


@pytest.mark.asyncio
async def test_local_discovery_filters_date_topic_island_and_isolates_failures(monkeypatch):
    from datetime import datetime, timezone, timedelta
    today = datetime.now(timezone.utc).isoformat()
    old = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()

    async def sources(session):
        return {'items':[
            {'name':'Regional','island':'canarias','url':'https://example.com/feed','active':True},
            {'name':'Broken','island':'tenerife','url':'https://broken.example/feed','active':True},
            {'name':'Disabled','island':'tenerife','url':'https://disabled.example/feed','active':False},
        ]}
    def fetch(url):
        if 'broken' in url:
            raise OSError('network')
        assert 'disabled' not in url
        xml = f"""<rss><channel>
        <item><title>Nueva exposición en Tenerife</title><link>https://example.com/story</link><pubDate>{today}</pubDate></item>
        <item><title>Festival antiguo en Tenerife</title><link>https://example.com/old</link><pubDate>{old}</pubDate></item>
        <item><title>Concierto en La Palma</title><link>https://example.com/palma</link><pubDate>{today}</pubDate></item>
        <item><title>Carretera de Tenerife</title><link>https://example.com/road</link><pubDate>{today}</pubDate></item>
        </channel></rss>"""
        return {'url':url,'html':xml,'content_type':'application/rss+xml'}
    monkeypatch.setattr(desk,'sources',sources)
    monkeypatch.setattr(desk,'fetch_page',fetch)
    result = await desk.discover_sources(None,island='tenerife',topic='culture')
    assert [r['title'] for r in result['items']] == ['Nueva exposición en Tenerife']
    assert result['items'][0]['published_at'] == today[:10]
    assert [s['ok'] for s in result['sources']] == [True,False]


def test_iac_discovery_takes_dates_from_table():
    page = {'url':'https://www.iac.es/es/divulgacion/noticias?mode=news_list_simple','content_type':'text/html','html':'<table><tbody><tr><td class="views-field-title"><a href="/es/divulgacion/noticias/ciencia">Nuevo descubrimiento astronómico</a></td><td><time datetime="2024-12-01T10:00:00Z">01/12/2024</time></td></tr></tbody></table>'}
    result = desk.candidates(page)
    assert result[0]['published_at'] == '2024-12-01T10:00:00Z'
    assert result[0]['source_url'].endswith('/ciencia')


def test_article_header_in_news_listing_is_preserved():
    page = {'url':'https://example.com/fuerteventura','content_type':'text/html',
            'html':'<header><h2><a href="/home">Navigate elsewhere</a></h2></header><article><header><h2><a href="/fuerteventura/concierto">Concierto en Fuerteventura</a></h2></header><p>Música y cultura</p><time datetime="2024-12-01T10:00:00Z">01/12/2024</time></article>'}
    results = desk.candidates(page)
    assert len(results) == 1
    assert results[0]['published_at'] == '2024-12-01T10:00:00Z'
