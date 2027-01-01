"""Build the two World Guide readers, index their paragraphs and render the atlas."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
from shutil import copytree
from profiles import build as profiles
from . import atlas

HERE = Path(__file__).resolve().parent
OUTPUT = profiles.OUTPUT
ASSETS = OUTPUT / 'assets/world'
PAGE = 'guide/world.html'
MAP = 'guide/atlas.html'


def read(lang):
    return json.loads((HERE / (lang + '.json')).read_text())


def records(lang):
    title = '世界志' if lang == 'zh' else 'World Guide'
    label = '大陆地图' if lang == 'zh' else 'World Map'
    def entry(key, path, name, text):
        return dict(type='world', objectID='world:' + key, href=path,
                    title=title, section=name, text=text)
    index = [entry('index', PAGE, title, 'Canavar · Geography, history and magic' if lang == 'en' else 'Canavar · 地理、历史与魔法'),
             entry('atlas', MAP, label, 'Canavar · Interactive map' if lang == 'en' else 'Canavar 交互地图')]
    for key, item in read(lang).items():
        index.append(entry(key, PAGE + '#' + key, item['title'], item['alias'] or item['category']))
    return index


def world_index(lang):
    limit = 120 if lang == 'zh' else 220
    result = []
    def put(fragment, section, fields):
        body = ' · '.join(filter(None, fields))
        result.append(dict(href=PAGE+'#'+fragment, section=section,
                           parts=[body[i:i+limit] for i in range(0, len(body), limit)]))
    for key, p in read(lang).items():
        facts = [' '.join(pair) for pair in p['facts']]
        put(key+'/start', p['title'], [p['alias'], p['lead'], *facts, p['src']])
        for i, (sec, title, body, source, branch) in enumerate(p['rows']):
            put(f'{key}/r{i}', ' · '.join([p['title'], sec, title]), [branch, body, source])
    return result


def check(zh, en, peers, faces):
    assert len(zh) == 40 and zh.keys() == en.keys() == peers.keys()
    assert not re.search('[一-鿿]', str(en))
    assert set(faces) == {p for names in peers.values() for p in names}
    assert not re.search('[<>]', str(zh) + str(en))
    for key, a in zh.items():
        b = en[key]
        assert len(a['facts']) == len(b['facts']) and len(a['rows']) == len(b['rows']), key
        for i, (x, y) in enumerate(zip(a['rows'], b['rows'])):
            assert len(x) == len(y) == 5 and all(x[:4]) and all(y[:4]), (key, i)
            assert bool(x[4]) == bool(y[4]), (key, i)
            for n in (1, 2):
                assert (x[:n] == a['rows'][i-1][:n]) == (y[:n] == b['rows'][i-1][:n]), (key,i,n)
    assert sum(len(p['rows']) for p in zh.values()) == 701


def asset(name, content, ext='js'):
    path = ASSETS / f'{name}.{sha256(content.encode()).hexdigest()[:12]}.{ext}'
    path.write_text(content)
    return '/' + path.relative_to(OUTPUT).as_posix()


def payload(lang, book, cast, faces):
    names = {k: p['name'] for k,p in cast.items()}
    head, rows = {}, {}
    title = '世界志' if lang == 'zh' else 'World Guide'
    for k, p in book.items():
        names[k] = p['title']
        head[k] = [title+' · '+p['category'], p['alias'], p['lead'], p['src'], p['facts'], p['title'], '']
        rows[k] = [dict(id=i,sec=s,title=t,body=b,src=r,opt=c)
                   for i,(s,t,b,r,c) in enumerate(p['rows'])]
    other = ('../../' if lang == 'en' else '../en/') + PAGE
    return (f'const [DATA,NAMES,HEAD]={profiles.js([rows,names,head])};\n'
            f'const [SITE,VERSION,ART]={profiles.js(["Killigan’s Treasure","Public v0.58c",faces])};\n'
            f'const WORLD=HEAD;\nconst FOLIO=ktReader("{lang}","{other}",[]);\n')


def layout(book, lang, title):
    en = lang == 'en'
    static = ['<main id="quarto-document-content">', f'<h1>{title}</h1>',
              '<noscript>'+('Enable JavaScript to read the full entries.' if en else '启用 JavaScript 后可阅读完整条目。')+'</noscript>',
              '<a href="atlas.html">'+('World Map' if en else '大陆地图')+'</a>',
              '<a href="profiles.html">'+('Character Profiles' if en else '人物志')+'</a>',
              '<ul id="world-index">']
    for key, p in book.items():
        ids = ['start'] + [f'r{i}' for i in range(len(p['rows']))]
        anchors = ''.join(f'<span hidden id="{key}/{i}"></span>' for i in ids)
        static.append(f'<li id="{key}"><a href="#{key}">{escape(p["title"])}</a>'
                      f'<p>{escape(p["lead"])}</p>{anchors}</li>')
    static.append('</ul></main>')
    html = (profiles.HERE/'layout.html').read_text()
    html = html.replace('<a class="brand">','<a class="brand" href="../index.html">')
    html = html.replace('</defs>', (HERE/'symbols.svg').read_text()+'</defs>')
    plates = (HERE/'plates.html').read_text()
    plates = re.sub(r'alt="([^"]*)" data-en="([^"]*)"', lambda m:'alt="'+m[2 if en else 1]+'"',plates)
    return html.replace('<div id="app"></div>', '<div id="app">'+''.join(static)+'</div>') + plates


def main():
    zh,en = read('zh'),read('en')
    faces = profiles.portraits(profiles.read('zh')['people'])
    peers = json.loads((HERE/'peers.json').read_text())
    check(zh, en, peers, faces)
    copytree(HERE/'images', ASSETS, dirs_exist_ok=True)
    css = asset('world', ''.join((profiles.HERE/f).read_text() for f in ['font.css','profiles.css']) +
                (HERE/'world.css').read_text(),'css')
    lookup = profiles.asset('lookup', (profiles.HERE/'lookup.js').read_text() + (profiles.HERE/'profile-search.js').read_text())
    source = (profiles.HERE/'profiles.js').read_text()
    assert source.count('/* WORLD_READER */') == 1
    reader = asset('world',source.replace('/* WORLD_READER */',(HERE/'world.js').read_text()))
    for lang,book,folder in [('zh',zh,OUTPUT),('en',en,OUTPUT/'en')]:
        (folder/'kt-world.json').write_text(profiles.js(world_index(lang)))
        atlas.build(lang,folder,faces)
        script = asset(lang, payload(lang,book,profiles.read(lang)['people'],faces) +
                       f'FOLIO.peers={profiles.js(peers)};\n')
        title = '世界志' if lang=='zh' else 'World Guide'
        (folder/PAGE).write_text(f'''<!DOCTYPE html>
<html lang="{'zh-CN' if lang=='zh' else 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · Killigan’s Treasure</title>
<link rel="icon" href="/assets/favicon.svg">
<link rel="stylesheet" href="{css}">
<script defer src="{lookup}"></script>
<script defer src="{script}"></script>
<script defer src="{reader}"></script>
</head><body>{layout(book,lang,title)}</body></html>
''')


if __name__ == '__main__':
    main()
