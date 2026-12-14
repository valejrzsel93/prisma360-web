#!/usr/bin/env python3
"""Convierte un fragmento HTML (de la web publicada) a JSX. Uso: html2jsx.py archivo.html"""
import sys, re, html, json
from html.parser import HTMLParser

ATTR = {'class':'className','for':'htmlFor','tabindex':'tabIndex','maxlength':'maxLength','minlength':'minLength',
 'autocomplete':'autoComplete','fetchpriority':'fetchPriority','viewbox':'viewBox','stroke-width':'strokeWidth',
 'stroke-linecap':'strokeLinecap','stroke-linejoin':'strokeLinejoin','fill-rule':'fillRule','clip-rule':'clipRule',
 'clip-path':'clipPath','stroke-miterlimit':'strokeMiterlimit','colspan':'colSpan','rowspan':'rowSpan','datetime':'dateTime',
 'crossorigin':'crossOrigin','srcset':'srcSet','readonly':'readOnly','novalidate':'noValidate','stop-color':'stopColor',
 'stop-opacity':'stopOpacity','fill-opacity':'fillOpacity','stroke-opacity':'strokeOpacity','preserveaspectratio':'preserveAspectRatio',
 'xlink:href':'xlinkHref','gradientunits':'gradientUnits','gradienttransform':'gradientTransform','patternunits':'patternUnits',
 'patterntransform':'patternTransform','referrerpolicy':'referrerPolicy','enterkeyhint':'enterKeyHint','inputmode':'inputMode',
 'itemprop':'itemProp','itemscope':'itemScope','itemtype':'itemType','spellcheck':'spellCheck','contenteditable':'contentEditable'}
TAGS = {'lineargradient':'linearGradient','radialgradient':'radialGradient','clippath':'clipPath','textpath':'textPath',
        'foreignobject':'foreignObject','fegaussianblur':'feGaussianBlur','femerge':'feMerge','femergenode':'feMergeNode'}
VOID = {'img','input','br','hr','meta','link','source','area','col','embed','track','wbr'}
NUM = {'minLength','maxLength','tabIndex','rows','cols','min','max','width','height','colSpan','rowSpan','size'}
BOOL = {'required','checked','disabled','multiple','selected','hidden','open','autofocus','readonly','novalidate'}

def esc_text(t):
    t = html.unescape(t)
    return t.replace('{', "{'{'}").replace('}', "{'}'}").replace('<', "{'<'}").replace('>', "{'>'}")

def style_obj(s):
    items = []
    for part in s.split(';'):
        if ':' not in part: continue
        k, v = part.split(':', 1); k = k.strip(); v = v.strip()
        if k.startswith('--'): items.append(f'{json.dumps(k)}: {json.dumps(v)}')
        else:
            k = re.sub(r'-([a-z])', lambda m: m.group(1).upper(), k)
            items.append(f'{k}: {json.dumps(v)}')
    return '{{' + ', '.join(items) + '}}'

class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=False); s.out = []; s.stack = []
    def handle_starttag(s, tag, attrs, selfclose=False):
        t = TAGS.get(tag, tag); parts = [t]
        for k, v in attrs:
            n = ATTR.get(k, k)
            if k == 'style' and v: parts.append(f'style={style_obj(v)}'); continue
            if v is None or (v == '' and k in BOOL): parts.append(n); continue
            v = html.unescape(v)
            if k in ('value',) and tag in ('input','textarea'): n = 'defaultValue'
            if n in NUM and re.fullmatch(r'\d+', v): parts.append(f'{n}={{{v}}}'); continue
            if '"' in v or '{' in v or '\n' in v: parts.append(f'{n}={{{json.dumps(v, ensure_ascii=False)}}}')
            else: parts.append(f'{n}="{v}"')
        if tag in VOID or selfclose: s.out.append('<' + ' '.join(parts) + ' />')
        else: s.out.append('<' + ' '.join(parts) + '>'); s.stack.append(t)
    def handle_startendtag(s, tag, attrs): s.handle_starttag(tag, attrs, True)
    def handle_endtag(s, tag):
        t = TAGS.get(tag, tag)
        if tag in VOID: return
        s.out.append(f'</{t}>');
        if s.stack: s.stack.pop()
    def handle_data(s, d):
        if d.strip() == '' and '\n' in d: return
        s.out.append(esc_text(d))
    def handle_entityref(s, n): s.out.append(esc_text(f'&{n};'))
    def handle_charref(s, n): s.out.append(esc_text(f'&#{n};'))
    def handle_comment(s, d): pass

def convert(src):
    src = re.sub(r'<script.*?</script>', '', src, flags=re.S).replace('<!-- -->', '')
    p = P(); p.feed(src); return ''.join(p.out)

if __name__ == '__main__':
    print(convert(open(sys.argv[1], encoding='utf8').read()))
