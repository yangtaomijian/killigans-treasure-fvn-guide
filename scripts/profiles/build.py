"""Build the bilingual cast reader and its spoiler-free search destinations."""
from hashlib import sha256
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


def check(zh, en, ids, path=''):
    """Keep region gates, branch slots and character directions aligned."""
    assert type(zh) is type(en), path
    if isinstance(zh, dict):
        assert list(zh) == list(en), path
        for key in zh:
            check(zh[key], en[key], ids, path + '/' + key)
    elif isinstance(zh, list):
        assert len(zh) == len(en), path
        for i, (a, b) in enumerate(zip(zh, en)):
            check(a, b, ids, f'{path}/{i}')
    elif isinstance(zh, str):
        if zh in ids:
            assert zh == en, path
        for value in (zh, en):
            assert not re.search('[<>]', re.sub('</?(del|ins)>', '', value)), path
        assert not re.search('[一-鿿]', en), path
    else:
        assert zh == en, path


def records(lang, data):
    title, compare = ('人物志', '人物对读') if lang == 'zh' else ('Character Profiles', 'Compare Characters')
    labels = [('', title, '人物资料' if lang == 'zh' else 'Cast'), ('compare-0', compare, compare)]
    for key, p in data['people'].items():
        labels.append((key, p['name'], 'Dion' if key == 'dion' else p.get('full', p['name'])))
    return [dict(objectID='profile:' + (key or 'index'), href=PATH + ('#' + key if key else ''),
                 title=title, section=name, text=term, type='profile') for key, name, term in labels]


def asset(name, content, ext='js'):
    digest = sha256(content.encode()).hexdigest()[:12]
    path = ASSETS / f'{name}.{digest}.{ext}'
    path.write_text(content)
    return '/' + path.relative_to(OUTPUT).as_posix()


def symbols(ids):
    art = next((HERE.parent / 'reader/discussion').glob('characters.*.svg')).read_text()
    faces = []
    for key in ids:
        sprite = 'sir-dion' if key == 'dion' else key
        m = re.search('<svg id="' + sprite + '".*?viewBox="([^"]+)">(.*?)</svg>', art, re.S)
        faces.append(f'<symbol id="face-{key}" viewBox="{m[1]}">{m[2]}</symbol>')
    return (HERE / 'icons.svg').read_text().replace('</defs>', ''.join(faces) + '</defs>')


def main():
    zh, en = read('zh'), read('en')
    ids = zh['people'].keys()
    check(zh, en, ids)
    assert len(ids) == 10 and len(zh['topics']) == 27 and len(zh['journeys']) == 4
    assert len(zh['pairs']) == len(zh['headings']) == 32
    for (a, b, rows), headings in zip(zh['pairs'], zh['headings']):
        assert a in ids and b in ids and len(rows) == len(headings)
    ASSETS.mkdir(parents=True, exist_ok=True)
    css = asset('profiles', (HERE / 'profiles.css').read_text(), 'css')
    lookup = asset('lookup', '\n;\n'.join(p.read_text() for p in (
        HERE.parent / 'reader/search.js', ROOT / 'assets/kt-search-core.js', HERE / 'lookup.js')))
    js = asset('profiles', (HERE / 'profiles.js').read_text() + '\n' +
               (HERE / 'profile-search.js').read_text().replace('LOOKUP_URL', lookup))
    icons = symbols(ids)
    anchors = ''.join(f'<a hidden id="{key}"></a>' for key in [*ids, 'compare-0'])
    for lang, data, folder in [('zh', zh, OUTPUT), ('en', en, OUTPUT / 'en')]:
        payload = asset(lang, 'window.ktCast=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
        body = (HERE / f'{lang}.html').read_text().replace('ANCHORS', anchors)
        (folder / PATH).write_text(f'''<!DOCTYPE html>
<html lang="{'zh-CN' if lang == 'zh' else 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Killigan’s Treasure</title>
<link rel="stylesheet" href="{css}">
<script defer src="{payload}"></script>
<script defer src="{js}"></script>
</head>
<body>{icons}{body}</body>
</html>
''')


if __name__ == '__main__':
    main()
