"""Approved local artwork and bounded reads of existing canonical products.

No database, provider imports, scheduled jobs or data ingestion in this adapter.
"""
import asyncio
from collections import OrderedDict
import json
from pathlib import Path
import time
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse
import httpx

from src.core.auth import require_editor

ROOT = Path(__file__).resolve().parents[1] / 'studio' / 'graphics'
BASE = '/api/regions/canarias/data/v1'
STATISTICS = ('population', 'energy_mix', 'energy_demand', 'fire_total', 'fire_islands', 'water_capture', 'water_cycle', 'recent_energy', 'reservoirs')
ENVIRONMENT = ('weather', 'air-quality', 'seismic')
ISLANDS = ('canarias', 'tenerife', 'gran-canaria', 'fuerteventura', 'lanzarote', 'la-palma', 'la-gomera', 'el-hierro', 'la-graciosa')
_cache = OrderedDict()
_locks = {}

async def authenticated(request: Request):
    require_editor(request)

router = APIRouter(dependencies=[Depends(authenticated)], tags=['studio-graphics'])

def catalog():
    return json.loads((ROOT / 'catalog.json').read_text())

@router.get('/site/api/graphics/catalog', include_in_schema=False)
async def artwork_catalog():
    return catalog()

@router.get('/site/assets/graphics/{name:path}', include_in_schema=False)
async def artwork(name: str):
    c = catalog()
    allowed = {r['file'] for r in c['assets'] + c['originals'] + c.get('render_assets', [])}
    if name not in allowed:
        raise HTTPException(404)
    return FileResponse(ROOT / name, headers={'X-Content-Type-Options': 'nosniff'})

def canonical_origin():
    from src.core.config import settings
    origin = settings.canarias_api_url.rstrip('/')
    u = urlsplit(origin)
    local = u.hostname in ('localhost', '127.0.0.1', '::1')
    if not u.hostname or u.scheme not in ('http', 'https') or u.scheme == 'http' and not local or u.username or u.password or u.path not in ('', '/') or u.query or u.fragment:
        raise HTTPException(503, 'Configura CANARIAS_API_URL con el origen de la API canónica.')
    return origin

async def read_product(resource, island, days, point_id, statistic):
    origin = canonical_origin()
    if resource == 'observatorio':
        path = f'{BASE}/statistics/{statistic}'
        params = {'view': 'observatorio', 'limit': 128}
    else:
        path = f'{BASE}/environment/{resource}'
        params = {'island': island, 'days': days, 'view': 'history' if resource == 'seismic' else 'live',
                  'limit': 128, 'projection': 'chart', 'resolution': 'daily'}
        if point_id:
            params['point_id'] = point_id
    # Streaming bounds both compressed and decompressed payloads; redirects are not followed.
    try:
        async with httpx.AsyncClient(timeout=12, follow_redirects=False) as client:
            async with client.stream('GET', origin + path, params=params) as response:
                if response.status_code != 200:
                    raise HTTPException(503, 'El producto canónico no está disponible. No se han completado valores.')
                body = bytearray()
                async for chunk in response.aiter_bytes():
                    body.extend(chunk)
                    if len(body) > 512_000:
                        raise HTTPException(422, 'Acota el punto o el periodo; el producto supera el límite de lectura.')
        data = json.loads(body)
    except (httpx.HTTPError, ValueError, UnicodeError) as exc:
        raise HTTPException(503, 'No se pudo leer el producto canónico. Reintenta o edita manualmente.') from exc
    if not isinstance(data, dict) or data.get('backend_source') != 'postgresql' or data.get('contract_version') not in ('environment-v1', 'statistics-v1'):
        raise HTTPException(503, 'La API todavía no ofrece el contrato canónico requerido.')
    return {'resource': resource, 'scope': {'island': island, 'days': days, 'point_id': point_id}, 'data': data}

@router.get('/site/api/graphics/product', include_in_schema=False)
async def product(resource: str, island: str = 'tenerife', days: int = Query(7, ge=1, le=31),
                  point_id: str = Query('', max_length=200), statistic: str = 'population'):
    if resource not in (*ENVIRONMENT, 'observatorio') or island not in ISLANDS or statistic not in STATISTICS:
        raise HTTPException(422, 'Producto o ámbito no válido.')
    key = (canonical_origin(), resource, island, days, point_id, statistic)
    async def cached_read():
        hit = _cache.get(key)
        if hit and hit[0] > time.monotonic():
            _cache.move_to_end(key)
            return hit[1]
        result = await read_product(resource, island, days, point_id, statistic)
        _cache[key] = (time.monotonic() + 300, result)
        _cache.move_to_end(key)
        while len(_cache) > 32:
            _cache.popitem(last=False)
        return result
    # One lock per bounded in-flight scope, removed after its last waiter.
    lock, users = _locks.get(key, (asyncio.Lock(), 0))
    _locks[key] = (lock, users + 1)
    try:
        async with lock:
            return await cached_read()
    finally:
        lock, users = _locks[key]
        if users == 1:
            del _locks[key]
        else:
            _locks[key] = (lock, users - 1)
