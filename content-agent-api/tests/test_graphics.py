import asyncio
import hashlib
import json
from pathlib import Path
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient
import httpx
import pytest

from canarias_site.api import graphics
from src.core.auth import authentication

TOKEN = 'isolated-editor-test-credential-1234567890'

@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(graphics, 'canonical_origin', lambda: 'https://canonical.example')
    graphics._cache.clear()
    app=FastAPI()
    app.middleware('http')(authentication)
    app.include_router(graphics.router)
    with TestClient(app,base_url='https://editor.test') as c:
        yield c

def test_catalog_is_authenticated_and_original_files_are_exact(client):
    assert client.get('/site/api/graphics/catalog').status_code==401
    c=client.get('/site/api/graphics/catalog',headers={'Authorization':'Bearer '+TOKEN})
    assert c.status_code==200
    data=c.json()
    assert len(data['originals'])==108 and len(data['assets'])==114 and len(data['categories'])==14
    assert len({r['sha256'] for r in data['originals']})==108
    assert len({r['id'] for r in data['assets']})==114
    for row in data['originals']+data['assets']:
        p=graphics.ROOT/row['file']
        assert hashlib.sha256(p.read_bytes()).hexdigest()==row['sha256']
    assert {r['month'] for r in data['assets'] if r['category']=='monthly'}==set(range(1,13))

def test_asset_allowlist_rejects_private_files(client):
    h={'Authorization':'Bearer '+TOKEN}
    assert client.get('/site/assets/graphics/originals/01-noticias-editorial-01.png',headers=h).headers['content-type']=='image/png'
    assert client.get('/site/assets/graphics/unknown.png',headers=h).status_code==404
    assert client.get('/site/assets/graphics/%2e%2e/graphics.py',headers=h).status_code==404

def test_product_validation_cache_and_no_write_or_provider_calls(client,monkeypatch):
    calls=[]
    async def read(*scope):
        calls.append(scope)
        return {'data':{'contract_version':'environment-v1','backend_source':'postgresql','items':[]}}
    monkeypatch.setattr(graphics,'read_product',read)
    h={'Authorization':'Bearer '+TOKEN}
    for resource in ['unknown','https://outside.test','../secrets']:
        assert client.get('/site/api/graphics/product',params={'resource':resource},headers=h).status_code==422
    for _ in range(2):
        assert client.get('/site/api/graphics/product',params={'resource':'weather'},headers=h).status_code==200
    assert len(calls)==1
    assert client.get('/site/api/graphics/product?resource=weather&days=365',headers=h).status_code==422
    assert client.post('/site/api/graphics/product?resource=weather',headers=h).status_code==405
    assert not graphics._locks

@pytest.mark.asyncio
async def test_canonical_transport_is_bounded_and_preserves_contract(monkeypatch):
    def handler(request):
        assert request.url.path=='/api/regions/canarias/data/v1/environment/weather'
        assert request.url.params['limit']=='128' and request.url.params['point_id']=='la-laguna'
        return httpx.Response(200,json={'contract_version':'environment-v1','backend_source':'postgresql','items':[{'temperature':0}]})
    original=httpx.AsyncClient
    monkeypatch.setattr(graphics,'canonical_origin',lambda:'https://canonical.example')
    monkeypatch.setattr(graphics.httpx,'AsyncClient',lambda **kw:original(transport=httpx.MockTransport(handler),**kw))
    result=await graphics.read_product('weather','tenerife',7,'la-laguna','population')
    assert result['data']['items'][0]['temperature']==0

@pytest.mark.asyncio
@pytest.mark.parametrize('status,body',[(302,b''),(200,b'x'*512001),(200,b'{"items":[]}'),(200,b'bad JSON')])
async def test_canonical_failures_never_supply_fallback_values(monkeypatch,status,body):
    original=httpx.AsyncClient
    monkeypatch.setattr(graphics,'canonical_origin',lambda:'https://canonical.example')
    monkeypatch.setattr(graphics.httpx,'AsyncClient',lambda **kw:original(transport=httpx.MockTransport(lambda r:httpx.Response(status,content=body)),**kw))
    from fastapi import HTTPException
    with pytest.raises(HTTPException):await graphics.read_product('weather','tenerife',7,'','population')

@pytest.mark.parametrize('name', ['graphicsTemplatesV2.js','graphicsRendererV2.js'])
def test_v2_modules_are_available_through_authenticated_asset_router(client,name):
    from canarias_site.api.studio import router
    client.app.include_router(router)
    assert client.get('/site/assets/'+name,headers={'Authorization':'Bearer '+TOKEN}).status_code==200
