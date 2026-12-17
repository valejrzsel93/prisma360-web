#!/usr/bin/env python3
"""Compara las 95 fichas originales publicadas con la reconstrucción local (tabla de características, título, descripción)."""
import json,re,html,urllib.request,sys,os
O=json.load(open('/tmp/claude-0/s/882256532303/scratchpad/orig_fichas.json'))
bad=0
for slug,r in O.items():
    for _i in range(4):
        try: t=urllib.request.urlopen(os.environ.get('BASE','http://localhost:3100')+f'/catalogo/{slug}').read().decode(); break
        except Exception:
            if _i==3: raise
            __import__('time').sleep(1.5)
    t=t.replace('<!-- -->','')
    h1=html.unescape(re.search(r'<h1[^>]*>(.*?)</h1>',t,re.S).group(1))
    tb=re.search(r'<table.*?</table>',t,re.S)
    kv=[(html.unescape(re.sub('<[^>]+>','',k)),html.unescape(re.sub('<[^>]+>','',v))) for k,v in re.findall(r'<tr[^>]*><th[^>]*>(.*?)</th><td>(.*?)</td></tr>',tb.group(0),re.S)]
    d=re.search(r'<h1.*?</p><p class="mt-5[^>]*>(.*?)</p>',t,re.S); d=html.unescape(re.sub('<[^>]+>','',d.group(1))) if d else None
    sub=re.search(r'Marca: .*?</p>',t,re.S); sub=html.unescape(re.sub('<[^>]+>','',sub.group(0))) if sub else None
    errs=[]
    if h1!=r['h1']: errs.append(('h1',r['h1'],h1))
    if kv!=[tuple(x) for x in r['kv']]: errs.append(('tabla',r['kv'],kv))
    if (d or None)!=(r['desc'] or None): errs.append(('desc',r['desc'],d))
    if (sub or None)!=(r['sub'] or None): errs.append(('sub',r['sub'],sub))
    if errs:
        bad+=1
        if bad<=6: print(slug,errs[:2])
print(f'{len(O)-bad}/{len(O)} fichas idénticas a la original; {bad} con diferencias')
