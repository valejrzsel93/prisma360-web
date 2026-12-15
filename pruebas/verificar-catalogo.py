#!/usr/bin/env python3
"""Compara listados del catálogo (orden, tarjetas, filtros y conteos) entre la web original y la reconstrucción."""
import re,html,urllib.request,urllib.parse
O='https://prisma360-soluciones.netlify.app'; N='http://localhost:3100'
def get(base,path):
    req=urllib.request.Request(base+path,headers={'User-Agent':'Mozilla/5.0'})
    return urllib.request.urlopen(req,timeout=60).read().decode().replace('<!-- -->','')
def cards(t): 
    out=[]
    for a in re.findall(r'<article.*?</article>',t,re.S):
        out.append((re.search(r'href="/catalogo/([^"]+)"',a).group(1), html.unescape(re.sub('<[^>]+>','',re.search(r'<span class="absolute left-3[^>]*>(.*?)</span>',a).group(1))) if 'absolute left-3' in a else '', html.unescape(re.sub('<[^>]+>','',re.search(r'<p class="eyebrow[^>]*>(.*?)</p>',a).group(1)))))
    return out
def side(t):
    a=re.search(r'<div class="hidden space-y-6 lg:block">(.*?)</aside>',t,re.S).group(1)
    return [(n,[re.sub(r'\s+',' ',re.sub('<[^>]+>','',x)).strip() for x in re.findall(r'<li>.*?</li>',b,re.S)]) for n,b in re.findall(r'<nav aria-label="([^"]*)">(.*?)</nav>',a,re.S)]
def head(t): return re.search(r'<p class="mt-2 text-grafito/70">(.*?)</p>',t).group(1)
paths=['/catalogo']+[f'/catalogo?page={i}' for i in range(2,9)]+['/catalogo?categoria=proteccion-manos','/catalogo?categoria=guantes-seguridad-industrial','/catalogo?categoria=ropa-trabajo','/catalogo?categoria=seguridad-vial','/catalogo?categoria=accesorios-seguridad','/catalogo?categoria=productos-desechables','/catalogo?categoria=calzado-seguridad','/catalogo?categoria=calzado-seguridad&page=3','/catalogo?marca=NORSEG','/catalogo?marca=MACME&linea=Proflex','/catalogo?marca=TitanSafety','/catalogo?linea=Tempest','/catalogo?q=nitrilo','/catalogo?q=bota','/catalogo?q=proflex+110','/catalogo?q=zzzz']
bad=0
for p in paths:
    a=get(O,p); b=get(N,p)
    # la reconstrucción incluye además los 12 productos nuevos (sin categoría); se ignoran en la comparación de conteos globales
    errs=[]
    if cards(a)!=cards(b): errs.append('tarjetas')
    if side(a)!=side(b): errs.append('facetas')
    if head(a)!=head(b): errs.append('encabezado %s != %s'%(head(a),head(b)))
    print(('OK  ' if not errs else 'DIF ')+p, errs)
    bad+=bool(errs)
print('rutas con diferencias:',bad,'de',len(paths))
