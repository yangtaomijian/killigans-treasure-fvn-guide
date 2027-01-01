"""Build the bilingual character reader and its full-text search destinations."""
import base64
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUTPUT = ROOT / '_site'
ASSETS = OUTPUT / 'assets/profiles'
PATH = 'guide/profiles.html'


def read(lang):
    return json.loads((HERE / (lang + '.json')).read_text())


def check(zh, en):
    ids = list(zh['people'])
    assert len(ids) == 16 and ids == list(en['people'])
    assert zh['others'] == en['others'] and zh['legacy'] == en['legacy']
    assert len(zh['legacy']) == 42 and set(zh['legacy']) <= set(ids)
    assert not re.search('[一-鿿]', str(en))
    for data, section in ((zh, '人际关系'), (en, 'Relationships')):
        pairs = {}
        for key, p in data['people'].items():
            assert p['lead'] and p['src'] and p['facts'] and p['name']
            assert len(p['rows']) == len(zh['people'][key]['rows'])
            assert len(set(r['body'] for r in p['rows'])) == len(p['rows']), key
            for i, r in enumerate(p['rows']):
                assert r['sec'] and r['title'] and r['body'] and r['src'] and r['opt']
                assert (r['sec'] == section) == ('other' in r)
                for prop in ('other', 'indirect', 'pair'):
                    assert r.get(prop) == zh['people'][key]['rows'][i].get(prop)
                if 'other' in r:
                    assert key != r['other'] and (r['other'] in ids or r['other'] in data['others'])
                if r.get('pair'):
                    pairs.setdefault(r['pair'], []).append((key, r['other']))
            assert not re.search('[<>]', re.sub('</?(del|ins)>', '', str(p))), key
        assert len(pairs) > 61
        for pair, members in pairs.items():
            if pair == 'dock19':  # Only Taavi recalls this shipment.
                assert members == [('taavi', 'zhokhar')]
            else:
                assert len(members) == 2 and members[0] == members[1][::-1], pair


def fragment(key, i, row):
    return f'{key}/r{i}' + ('/' + row['other'] if row.get('other') else '')


def records(lang, data):
    title = '人物志' if lang == 'zh' else 'Character Profiles'
    result = []

    def append(target, section, content):
        text = ' '.join(re.sub('</?(del|ins)>', '', content).split())
        result.append(dict(objectID='profile:' + (target or 'index'),
                           href=PATH + ('#' + target if target else ''),
                           title=title, section=section, text=text, type='profile'))

    append('', title, '人物资料' if lang == 'zh' else 'Cast')
    append('killigan/notes', 'Killigan 的笔记' if lang == 'zh' else 'Killigan’s Notes',
           '图鉴笔记' if lang == 'zh' else 'Codex notes')
    for key, p in data['people'].items():
        append(key, p['name'], 'Dion' if key == 'dion' else p['full'])
    return result


def profile_index(lang, data):
    # Keep the guide index name-only. Full-text matches stay in their own
    # bilingual catalogue and reconstruct each paragraph across chunk edges.
    limit = 120 if lang == 'zh' else 220
    result = []

    def append(target, section, content):
        text = ' '.join(re.sub('</?(del|ins)>', '', content).split())
        result.append(dict(href=PATH + '#' + target, section=section,
                           parts=[text[i:i + limit] for i in range(0, len(text), limit)]))

    for key, p in data['people'].items():
        facts = ' · '.join(' '.join(fact) for fact in p['facts'])
        append(key + '/start', p['full'], ' · '.join((p['lead'], facts, p['src'])))
        for i, row in enumerate(p['rows']):
            labels = [p['name'], row['sec']]
            if 'other' in row:
                person = row['other']
                labels.append(data['people'][person]['name'] if person in data['people'] else data['others'][person])
            labels.append(row['title'])
            append(fragment(key, i, row), ' · '.join(labels),
                   ' · '.join((row['body'], row['opt'], row['src'])))
    return result


def asset(name, content, ext='js'):
    digest = sha256(content.encode()).hexdigest()[:12]
    path = ASSETS / f'{name}.{digest}.{ext}'
    path.write_text(content)
    return '/' + path.relative_to(OUTPUT).as_posix()


def portraits(ids):
    art = ''.join(p.read_text() for p in sorted((HERE.parent / 'reader/discussion').glob('characters*.svg')))
    faces = {}
    for key in ids:
        sprite = 'sir-dion' if key == 'dion' else key
        m = re.search('<svg id="' + sprite + '".*?viewBox="([^"]+)">(.*?)</svg>', art, re.S)
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{m[1]}">{m[2]}</svg>'
        faces[key] = 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()
    return faces


def directory(data, lang):
    title = '人物索引' if lang == 'zh' else 'Character index'
    items = []
    for key, person in data['people'].items():
        name = escape(person['full'])
        summary = escape(person['summary'])
        targets = (['killigan/notes'] if key == 'killigan' else []) + [key + '/start'] + [fragment(key, i, r) for i, r in enumerate(person['rows'])]
        anchors = ''.join(f'<span hidden id="{target}"></span>' for target in targets)
        items.append(f'<li id="{key}"><a href="#{key}">{name}</a><p>{summary}</p>{anchors}</li>')
    return (f'<details id="cast-index" open><summary>{title}</summary><ul>'
            + ''.join(items) + '</ul></details>')


def js(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def script(lang, data, faces):
    title = '人物志' if lang == 'zh' else 'Character Profiles'
    names, head, rows = {}, {}, {}
    for key, person in data['people'].items():
        names[key] = person['name']
        head[key] = [title, '', person['lead'], person['src'], person['facts'], person['full'], '']
        rows[key] = [dict(row, id=i) for i, row in enumerate(person['rows'])]
    names.update(data['others'])
    other = '../en/' + PATH if lang == 'zh' else '../../' + PATH
    return (f'const [DATA,NAMES,HEAD]={js([rows, names, head])};\n'
            f'const [SITE,VERSION,ART]={js(["Killigan’s Treasure", "Public v0.58c", faces])};\n'
            f'const FOLIO=ktReader({js(lang)},{js(other)},{js(data["legacy"])});\n')


def main():
    zh, en = read('zh'), read('en')
    check(zh, en)
    faces = portraits(zh['people'])
    ASSETS.mkdir(parents=True, exist_ok=True)
    css = asset('profiles', (HERE / 'font.css').read_text() + (HERE / 'profiles.css').read_text(), 'css')
    lookup = asset('lookup', (HERE / 'lookup.js').read_text() + (HERE / 'profile-search.js').read_text())
    reader = asset('profiles', (HERE / 'profiles.js').read_text())
    for lang, data, folder in [('zh', zh, OUTPUT), ('en', en, OUTPUT / 'en')]:
        (folder / 'kt-people.json').write_text(js(profile_index(lang, data)))
        world = HERE.parent / 'world'
        peers = json.loads((world / 'peers.json').read_text())
        entries = json.loads((world / (lang + '.json')).read_text())
        labels = {k: [p['title'], p['alias']] for k,p in entries.items()}
        payload = asset(lang, script(lang, data, faces) +
                        f'FOLIO.world={js(labels)};FOLIO.peers={js(peers)};\n')
        body = (HERE / 'layout.html').read_text().replace('<a class="brand">', '<a class="brand" href="../index.html">')
        body = body.replace('</defs>', (world / 'symbols.svg').read_text() + '</defs>')
        fallback = (HERE / f'{lang}.html').read_text() + directory(data, lang)
        body = body.replace('<div id="app"></div>',
                            f'<div id="app"><main id="quarto-document-content">{fallback}</main></div>')
        (folder / PATH).write_text(f'''<!DOCTYPE html>
<html lang="{'zh-CN' if lang == 'zh' else 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Killigan’s Treasure</title>
<link rel="icon" href="/assets/favicon.svg">
<link rel="stylesheet" href="{css}">
<script defer src="{lookup}"></script>
<script defer src="{payload}"></script>
<script defer src="{reader}"></script>
</head>
<body>{body}</body>
</html>
''')


if __name__ == '__main__':
    main()
