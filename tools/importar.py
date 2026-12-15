#!/usr/bin/env python3
"""Carga los respaldos (respaldo/db, respaldo/media, respaldo/fotos-nuevos-productos) en un proyecto Supabase NUEVO
a través de la función temporal `importador`. Uso: importar.py <ref-proyecto> <IMPORT_SECRET> [datos|fotos|nuevas|todo]"""
import base64, json, mimetypes, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
REF, SECRET = sys.argv[1], sys.argv[2]; MODO = sys.argv[3] if len(sys.argv) > 3 else 'todo'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'respaldo')
URL = f'https://{REF}.supabase.co/functions/v1/importador'
OLD = 'https://fvhxeatxfdkqszzapypx.supabase.co'; NEW = f'https://{REF}.supabase.co'

def post(o, tries=3):
    for i in range(tries):
        try:
            r = urllib.request.Request(URL, json.dumps(o).encode(), {'Content-Type': 'application/json', 'x-import-secret': SECRET})
            return json.loads(urllib.request.urlopen(r, timeout=120).read())
        except Exception as e:
            err = getattr(e, 'read', lambda: b'')().decode()[:300] or str(e)
            if i == tries - 1: raise SystemExit(f'ERROR {err}')
            time.sleep(2)
load = lambda n: json.load(open(f'{ROOT}/db/{n}.json'))
reescribe = lambda v: json.loads(json.dumps(v).replace(OLD, NEW))

def datos():
    cats = reescribe(load('categorias')); post({'action': 'rows', 'table': 'categorias', 'rows': [c for c in cats if not c['parent_id']]})
    post({'action': 'rows', 'table': 'categorias', 'rows': [c for c in cats if c['parent_id']]})
    prods = reescribe(load('productos'))
    for i in range(0, len(prods), 40): post({'action': 'rows', 'table': 'productos', 'rows': prods[i:i + 40], 'conflict': 'slug'})
    post({'action': 'rows', 'table': 'blog_categorias', 'rows': load('blog_categorias')})
    post({'action': 'rows', 'table': 'articulos', 'rows': reescribe(load('articulos'))})
    post({'action': 'rows', 'table': 'configuracion', 'rows': reescribe(load('configuracion')), 'conflict': 'clave'})
    print('datos:', len(cats), 'categorías,', len(prods), 'productos')

def subir(path, fs_path):
    b = open(fs_path, 'rb').read(); ct = mimetypes.guess_type(fs_path)[0] or 'image/webp'
    return post({'action': 'file', 'path': path, 'base64': base64.b64encode(b).decode(), 'contentType': ct})

def fotos():
    base = f'{ROOT}/media'; items = [(os.path.relpath(os.path.join(d, f), base), os.path.join(d, f)) for d, _, fs in os.walk(base) for f in fs]
    with ThreadPoolExecutor(6) as ex: list(ex.map(lambda x: subir(*x), items))
    print('fotos subidas:', len(items))

def nuevas():
    d = f'{ROOT}/fotos-nuevos-productos'; ts = int(time.time() * 1000); prods = {p['slug']: p for p in load('productos')}; filas = []
    for f in sorted(os.listdir(d)):
        slug = f[:-5]; path = f'productos/{slug}/{ts}-1.webp'; subir(path, f'{d}/{f}')
        p = prods[slug]; p['imagenes'] = [{'url': f'{NEW}/storage/v1/object/public/media/{path}', 'alt': p['nombre'], 'origen': 'Prisma 360', 'provisional': False}]; p['imagenes_autorizadas'] = True; filas.append(p)
    post({'action': 'rows', 'table': 'productos', 'rows': reescribe(filas), 'conflict': 'slug'}); print('fotos nuevas:', len(filas))

if MODO in ('datos', 'todo'): datos()
if MODO in ('fotos', 'todo'): fotos()
if MODO in ('nuevas', 'todo'): nuevas()
print(post({'action': 'verificar'}))
