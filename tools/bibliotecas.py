#!/usr/bin/env python3
"""
Bibliotecas técnicas por marca para /catalogos.

No se sube ningún PDF: por cada marca se guarda una lista ligera
(título + enlace al PDF en el sitio del fabricante) en
assets/data/docs/<marca>.json, y un índice en assets/data/docs/index.json.

Uso
---
  # 1) Importar la lista que entregó Muse (CSV) para una marca:
  python3 tools/bibliotecas.py importar belimo belimo.csv

  #    Para sumar a lo que ya hay en vez de reemplazarlo:
  python3 tools/bibliotecas.py importar belimo belimo-parte2.csv --sumar

  # 2) Ver qué marcas tienen biblioteca y cuántos documentos:
  python3 tools/bibliotecas.py estado

  # 3) (Opcional) Comprobar que los enlaces abren (muestra los rotos):
  python3 tools/bibliotecas.py revisar belimo --muestra 200

  # 4) Belimo: rastrear su Centro de descargas desde tu computadora
  python3 tools/bibliotecas.py rastrear-belimo

Formato CSV (UTF-8, con encabezado; lo que entrega Muse):
  marca,titulo,url,tipo,idioma,modelo
  - tipo: ficha | ensamble | submittal | instalacion | manual | diagrama |
          especificacion | catalogo | folleto | certificado | software |
          guia | apoyo | documento
  - idioma: es | en | es-mx | en-us | fr | ... (vacío si no se sabe)
  - modelo: códigos de modelo separados por espacio (opcional, ayuda al buscador)
También acepta un .txt con "Título|URL" por línea.
"""
import argparse
import csv
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'assets', 'data', 'docs')

# id → (nombre, logo en assets/logos, sitio del fabricante)
MARCAS = {
    'air-monitor': ('Air Monitor', 'air-monitor.png', 'airmonitor.com'),
    'badger-meter': ('Badger Meter', 'badger-meter.png', 'badgermeter.com'),
    'belimo': ('Belimo', 'belimo.png', 'belimo.com'),
    'bry-air': ('Bry-Air', 'bry-air.png', 'bryair.com'),
    'contemporary-controls': ('Contemporary Controls', 'contemporary-controls.png', 'ccontrols.com'),
    'control-techniques': ('Control Techniques', 'control-techniques.png', 'controltechniques.com'),
    'cool-automation': ('CoolAutomation', 'cool-automation.png', 'coolautomation.com'),
    'delta': ('Delta Electronics', 'delta-electronics.png', 'deltaww.com'),
    'dwyer-omega': ('Dwyer Omega', 'dwyer-omega.png', 'dwyeromega.com'),
    'flowcon': ('FlowCon International', 'flowcon.png', 'flowcon.com'),
    'gpi': ('GPI', 'gpi.png', 'gpi.net'),
    'greystone': ('Greystone Energy', 'greystone.png', 'greystoneenergy.com'),
    'intesis': ('Intesis', 'intesis.png', 'intesis.com'),
    'johnson-controls': ('Johnson Controls', 'johnson-controls.png', 'johnsoncontrols.com'),
    'loytec': ('LOYTEC', 'loytec.png', 'loytec.com'),
    'meitav-tec': ('Meitav-Tec', 'meitav-tec.png', 'meitavtec.com'),
    'neptronic': ('Neptronic', 'neptronic.png', 'neptronic.com'),
    'onicon': ('ONICON', 'onicon.png', 'onicon.com'),
    'particles-plus': ('Particles Plus', 'particles-plus.png', 'particlesplus.com'),
    'senva': ('Senva', 'senva.png', 'senvainc.com'),
    'vaisala': ('Vaisala', 'vaisala.png', 'vaisala.com'),
}

TIPOS = {'ficha', 'ensamble', 'submittal', 'instalacion', 'manual', 'diagrama', 'especificacion', 'catalogo',
         'folleto', 'certificado', 'software', 'guia', 'apoyo', 'oem', 'documentacion', 'documento'}
# Si no viene el tipo, se deduce de la ruta o del título
PISTAS = [
    ('datasheets-assembly', 'ensamble'), ('assembly', 'ensamble'), ('datasheet', 'ficha'), ('data-sheet', 'ficha'),
    ('data sheet', 'ficha'), ('ficha', 'ficha'), ('submittal', 'submittal'), ('installation', 'instalacion'),
    ('instalacion', 'instalacion'), ('iom', 'manual'), ('manual', 'manual'), ('wiring', 'diagrama'),
    ('diagram', 'diagrama'), ('guide-spec', 'especificacion'), ('specification', 'especificacion'),
    ('catalog', 'catalogo'), ('product-range', 'catalogo'), ('brochure', 'folleto'), ('folleto', 'folleto'),
    ('certificat', 'certificado'), ('declaration', 'certificado'), ('software', 'software'), ('firmware', 'software'),
    ('guide', 'guia'), ('guia', 'guia'), ('oem', 'oem'), ('technical-documentation', 'documentacion'),
    ('tech%20docs', 'documentacion'), ('support', 'apoyo'),
]
LANG_RE = re.compile(r'(?:^|[_/.\-])((?:es|en|fr|de|pt|it)(?:-[a-z]{2})?)(?=[_/.\-]|$)', re.I)


def tipo(t, url, titulo):
    t = (t or '').strip().lower()
    t = {'instalación': 'instalacion', 'especificación': 'especificacion', 'catálogo': 'catalogo',
         'guía': 'guia', 'documentación': 'documentacion'}.get(t, t)
    if t in TIPOS:
        return t
    s = (url + ' ' + titulo).lower()
    for k, v in PISTAS:
        if k in s:
            return v
    return 'documento'


def idioma(i, url):
    i = (i or '').strip().lower().replace('_', '-')
    if re.fullmatch(r'[a-z]{2}(-[a-z]{2})?', i):
        return i
    m = LANG_RE.findall(url.lower())
    return m[-1] if m else ''


def titulo_desde_url(url):
    name = urllib.parse.unquote(url.split('?')[0].rstrip('/').rsplit('/', 1)[-1])
    name = re.sub(r'\.pdf$', '', name, flags=re.I)
    return re.sub(r'[_]+', ' ', name).strip()


def limpiar_url(url):
    url = html.unescape((url or '').strip())
    if url.startswith('//'):
        url = 'https:' + url
    return url.split('#')[0] if re.match(r'https?://', url, re.I) else None


def leer(archivo):
    """Devuelve filas dict(titulo, url, tipo, idioma, modelo)."""
    filas = []
    with open(archivo, encoding='utf-8-sig') as f:
        if archivo.lower().endswith('.txt'):
            for line in f:
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                t, _, u = line.rpartition('|')
                filas.append({'titulo': t, 'url': u})
        else:
            for r in csv.DictReader(f):
                filas.append({(k or '').strip().lower(): (v or '').strip() for k, v in r.items()})
    return filas


def base_comun(urls):
    if not urls:
        return ''
    p = os.path.commonprefix(urls)
    return p[:p.rfind('/') + 1]


def ruta(marca):
    return os.path.join(DIR, marca + '.json')


def cargar(marca):
    if not os.path.exists(ruta(marca)):
        return []
    j = json.load(open(ruta(marca), encoding='utf-8'))
    return [{'titulo': d[0], 'url': j['base'] + d[1], 'tipo': d[2], 'idioma': d[3], 'modelo': d[4] if len(d) > 4 else ''}
            for d in j['d']]


def guardar(marca, filas):
    vistos, docs = set(), []
    for r in filas:
        url = limpiar_url(r.get('url'))
        if not url or url.lower() in vistos:
            continue
        vistos.add(url.lower())
        titulo = re.sub(r'\s+', ' ', html.unescape(r.get('titulo') or '')).strip() or titulo_desde_url(url)
        modelo = re.sub(r'\s+', ' ', r.get('modelo') or '').strip()
        docs.append([titulo, url, tipo(r.get('tipo'), url, titulo), idioma(r.get('idioma'), url), modelo])
    docs.sort(key=lambda d: d[0].lower())
    base = base_comun([d[1] for d in docs])
    for d in docs:
        d[1] = d[1][len(base):]
        if not d[4]:
            d.pop()
    os.makedirs(DIR, exist_ok=True)
    with open(ruta(marca), 'w', encoding='utf-8') as f:
        json.dump({'id': marca, 'base': base, 'n': len(docs), 'd': docs}, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{marca}: {len(docs)} documentos -> {os.path.relpath(ruta(marca), ROOT)} ({os.path.getsize(ruta(marca)) // 1024} KB)')
    indice()


def indice():
    marcas = []
    for f in sorted(os.listdir(DIR)):
        if not f.endswith('.json') or f == 'index.json':
            continue
        mid = f[:-5]
        j = json.load(open(os.path.join(DIR, f), encoding='utf-8'))
        nombre, logo, sitio = MARCAS.get(mid, (mid.replace('-', ' ').title(), '', ''))
        marcas.append({'id': mid, 'nombre': nombre, 'logo': logo, 'sitio': sitio, 'n': j['n']})
    marcas.sort(key=lambda m: -m['n'])
    with open(os.path.join(DIR, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump({'marcas': marcas, 'total': sum(m['n'] for m in marcas)}, f, ensure_ascii=False, separators=(',', ':'))


def cmd_importar(a):
    if a.marca not in MARCAS:
        print(f'Aviso: "{a.marca}" no está en la lista de marcas conocidas; se usará tal cual.', file=sys.stderr)
    filas = cargar(a.marca) if a.sumar else []
    nuevas = leer(a.archivo)
    otras = {(r.get('marca') or '').strip().lower() for r in nuevas} - {'', a.marca, MARCAS.get(a.marca, ('',))[0].lower()}
    if otras:
        print(f'Aviso: el archivo trae filas de otras marcas: {", ".join(sorted(otras))}', file=sys.stderr)
    guardar(a.marca, filas + nuevas)


def cmd_estado(a):
    indice()
    j = json.load(open(os.path.join(DIR, 'index.json'), encoding='utf-8'))
    for m in j['marcas']:
        print(f"{m['nombre']:<24} {m['n']:>7}")
    print(f"{'TOTAL':<24} {j['total']:>7}")
    faltan = sorted(set(MARCAS) - {m['id'] for m in j['marcas']})
    if faltan:
        print('Sin biblioteca todavía:', ', '.join(faltan))


def cmd_revisar(a):
    import random
    docs = cargar(a.marca)
    muestra = docs if a.muestra <= 0 else random.sample(docs, min(a.muestra, len(docs)))
    rotos = 0
    for d in muestra:
        try:
            req = urllib.request.Request(d['url'], method='HEAD')
            with urllib.request.urlopen(req, timeout=30) as r:
                ok = r.status < 400
        except Exception:  # noqa: BLE001
            ok = False
        if not ok:
            rotos += 1
            print('ROTO', d['url'])
    print(f'{len(muestra) - rotos}/{len(muestra)} enlaces responden')


# ── Belimo: Centro de descargas (solo funciona desde una red que Belimo no bloquee) ──
DC = 'https://www.belimo.com/us/shop/en_US/downloadcenter/search'
A_RE = re.compile(r'<a\b[^>]*href="([^"]*?/mam/[^"]+?\.pdf[^"]*)"[^>]*>(.*?)</a>', re.I | re.S)


def cmd_rastrear_belimo(a):
    filas, page, vacias = [], 0, 0
    while page < a.max_paginas:
        qs = urllib.parse.urlencode({'q': a.query, 'text': '', 'tabs': 'false', 'exact': 'false',
                                     'page': page, 'pageSize': 100})
        try:
            req = urllib.request.Request(f'{DC}?{qs}', headers={'Accept': 'text/html'})
            body = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'replace')
        except Exception as e:  # noqa: BLE001
            if page == 0:
                sys.exit(f'No se pudo abrir el Centro de descargas de Belimo ({e}).')
            break
        antes = len(filas)
        for href, text in A_RE.findall(body):
            url = href if href.startswith('http') else 'https://www.belimo.com' + href
            filas.append({'titulo': re.sub(r'<[^>]+>', ' ', text), 'url': url})
        print(f'página {page}: +{len(filas) - antes}')
        vacias = vacias + 1 if len(filas) == antes else 0
        if vacias >= 2:
            break
        page += 1
        time.sleep(1)
    if not filas:
        sys.exit('No se encontraron PDFs; usa la lista de Muse con "importar".')
    guardar('belimo', (cargar('belimo') if a.sumar else []) + filas)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('importar', help='importar CSV/TXT de una marca')
    p.add_argument('marca', help='id de la marca, p. ej. belimo, vaisala, dwyer-omega')
    p.add_argument('archivo')
    p.add_argument('--sumar', action='store_true', help='sumar a lo que ya hay')
    p.set_defaults(fn=cmd_importar)
    p = sub.add_parser('estado', help='resumen de bibliotecas')
    p.set_defaults(fn=cmd_estado)
    p = sub.add_parser('revisar', help='comprobar enlaces')
    p.add_argument('marca')
    p.add_argument('--muestra', type=int, default=100, help='0 = todos')
    p.set_defaults(fn=cmd_revisar)
    p = sub.add_parser('rastrear-belimo', help='rastrear el Centro de descargas de Belimo')
    p.add_argument('--query', default=':relevance:languagelevel0:en-us:languagelevel0:es-mx')
    p.add_argument('--max-paginas', type=int, default=1000)
    p.add_argument('--sumar', action='store_true')
    p.set_defaults(fn=cmd_rastrear_belimo)
    a = ap.parse_args()
    a.fn(a)


if __name__ == '__main__':
    main()
