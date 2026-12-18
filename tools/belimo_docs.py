#!/usr/bin/env python3
"""
Índice de documentos de Belimo para el buscador de /catalogos.

No se sube ningún PDF: solo se guarda una lista ligera (título + ruta) en
assets/data/belimo-docs.json. Los enlaces abren el PDF original en belimo.com.

Uso
---
1) Rastrear el Centro de descargas de Belimo (córrelo desde tu computadora;
   Belimo bloquea servidores en la nube):

     python3 tools/belimo_docs.py crawl

   Recorre todas las páginas de resultados (inglés EE. UU. + español México)
   y escribe el JSON. Puedes cambiar los idiomas con --query.

2) Construir desde una lista que ya tengas (una línea por documento):

     python3 tools/belimo_docs.py build lista.txt

   Cada línea puede ser una URL de PDF de belimo.com, o "Título|URL".

Formato de salida (compacto, ~100 bytes por documento):
  {"base": "https://www.belimo.com/mam/", "n": 1234,
   "d": [[titulo, ruta_relativa, tipo, idioma], ...]}
"""
import argparse
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'data', 'belimo-docs.json')
BASE = 'https://www.belimo.com/mam/'
DC = 'https://www.belimo.com/us/shop/en_US/downloadcenter/search'
DEFAULT_Q = ':relevance:languagelevel0:en-us:languagelevel0:es-mx'

# Tipo de documento a partir de la ruta (se muestra en español en la web)
TYPES = [
    ('datasheets-assembly', 'ensamble'),
    ('datasheets', 'ficha'),
    ('submittal', 'submittal'),
    ('installation-instructions', 'instalacion'),
    ('installation_instructions', 'instalacion'),
    ('manual', 'manual'),
    ('wiring', 'diagrama'),
    ('guide-spec', 'especificacion'),
    ('product-range', 'catalogo'),
    ('brochure', 'folleto'),
    ('certificat', 'certificado'),
    ('declaration', 'certificado'),
    ('oem_documentation', 'oem'),
    ('tech%20docs', 'documentacion'),
    ('tech docs', 'documentacion'),
    ('technical-documentation', 'documentacion'),
    ('support%20material', 'apoyo'),
    ('support material', 'apoyo'),
]
LANG_RE = re.compile(r'(?:^|[_/.-])([a-z]{2}-[a-z]{2})(?=[_/.]|$)', re.I)
SKIP = ('corporate-communications/',)  # documentos corporativos/proveedores


def doc_type(path):
    p = path.lower()
    for k, v in TYPES:
        if k in p:
            return v
    return 'documento'


def doc_lang(path):
    m = LANG_RE.findall(path.lower())
    return m[-1] if m else ''


def title_from_path(path):
    name = urllib.parse.unquote(path.rsplit('/', 1)[-1])
    name = re.sub(r'\.pdf$', '', name, flags=re.I)
    name = re.sub(r'^belimo_', '', name, flags=re.I)
    name = re.sub(r'_(datasheet|assembly|installation-instructions|submittal)', '', name, flags=re.I)
    name = re.sub(r'_[a-z]{2}-[a-z]{2}$', '', name, flags=re.I)
    return name.replace('_', ' ').strip()


def to_rel(url):
    url = html.unescape(url.strip())
    if url.startswith('//'):
        url = 'https:' + url
    if url.startswith('/mam/'):
        url = 'https://www.belimo.com' + url
    if not re.match(r'https?://(www\.)?belimo\.[a-z.]+/mam/', url, re.I):
        return None
    rel = re.sub(r'^https?://[^/]+/mam/', '', url)
    rel = rel.split('#')[0].split('?')[0]
    if any(rel.startswith(s) for s in SKIP):
        return None
    return rel


def add(docs, seen, title, url):
    rel = to_rel(url)
    if not rel or rel.lower() in seen:
        return
    seen.add(rel.lower())
    title = re.sub(r'\s+', ' ', html.unescape(title or '')).strip() or title_from_path(rel)
    docs.append([title, rel, doc_type(rel), doc_lang(rel)])


def write(docs):
    docs.sort(key=lambda d: d[0].lower())
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump({'base': BASE, 'n': len(docs), 'd': docs}, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(docs)} documentos -> {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) // 1024} KB)')


def cmd_build(args):
    docs, seen = [], set()
    if args.merge and os.path.exists(OUT):
        for d in json.load(open(OUT, encoding='utf-8'))['d']:
            add(docs, seen, d[0], BASE + d[1])
    for line in open(args.file, encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        title, _, url = line.rpartition('|')
        if not url.lower().startswith(('http', '/', 'general-documents', 'americas')):
            continue
        if not url.lower().startswith(('http', '/')):
            url = BASE + url
        add(docs, seen, title, url)
    write(docs)


# Enlaces a PDF dentro de los resultados: <a ... href="...mam/....pdf" ...>texto</a>
A_RE = re.compile(r'<a\b[^>]*href="([^"]*?/mam/[^"]+?\.pdf[^"]*)"[^>]*>(.*?)</a>', re.I | re.S)
TAG_RE = re.compile(r'<[^>]+>')


def fetch(url):
    req = urllib.request.Request(url, headers={'Accept': 'text/html', 'Accept-Language': 'en-US,es-MX'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8', 'replace')


def cmd_crawl(args):
    docs, seen = [], set()
    page, empty = 0, 0
    while page < args.max_pages:
        qs = urllib.parse.urlencode({'q': args.query, 'text': '', 'tabs': 'false', 'exact': 'false',
                                     'page': page, 'pageSize': args.page_size})
        try:
            body = fetch(f'{DC}?{qs}')
        except Exception as e:  # noqa: BLE001
            print(f'página {page}: {e}', file=sys.stderr)
            if page == 0:
                sys.exit('No se pudo abrir el Centro de descargas. Ábrelo en tu navegador y '
                         'revisa que funcione; luego vuelve a intentar.')
            break
        before = len(docs)
        for href, text in A_RE.findall(body):
            add(docs, seen, TAG_RE.sub(' ', text), href)
        got = len(docs) - before
        print(f'página {page}: +{got} (total {len(docs)})')
        empty = empty + 1 if got == 0 else 0
        if empty >= 2:
            break
        page += 1
        time.sleep(args.delay)
    if not docs:
        sys.exit('No se encontraron PDFs. Es posible que Belimo haya cambiado su página; '
                 'usa el modo "build" con una lista de URLs.')
    write(docs)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    b = sub.add_parser('build', help='construir desde una lista de URLs')
    b.add_argument('file')
    b.add_argument('--merge', action='store_true', help='conservar lo que ya hay en el JSON')
    b.set_defaults(fn=cmd_build)
    c = sub.add_parser('crawl', help='rastrear el Centro de descargas de Belimo')
    c.add_argument('--query', default=DEFAULT_Q)
    c.add_argument('--page-size', type=int, default=100)
    c.add_argument('--max-pages', type=int, default=1000)
    c.add_argument('--delay', type=float, default=1.0, help='segundos entre páginas')
    c.set_defaults(fn=cmd_crawl)
    args = ap.parse_args()
    args.fn(args)


if __name__ == '__main__':
    main()
