"""Attach share labels and private discussion tools to reader pages."""
import hashlib
from html import escape
import json
from pathlib import Path
import re
if __package__:
    from .share_cards import transform
else:
    from share_cards import transform

HERE = Path(__file__).resolve().parent
DATA = HERE / 'discussion'
SITE = 'kt'
LABELS = ['Killigan’s Treasure v0.58c', 'Killigan’s Treasure v0.58c']
SECTIONS = {'sec-codex-finder': ['条目查找', 'Codex lookup'],
 'sec-equipment-finder': ['装备筛选', 'Equipment filter'],
 'sec-redroot-heading': ['红根镇', 'Redroot'],
 'sec-redroot-wilds-heading': ['红根镇荒野', 'Redroot Wilds']}


def bundles():
    # Reuse the standalone fixture template and publish its exact script once.
    fragment = (HERE.parents[1] / 'assets' / f'{SITE}-discussion-ui.html').read_text()
    article, = re.findall(r'<script>(.*?)</script>', fragment, re.S)
    payload = article.encode()
    yield 'discussion-article.' + hashlib.sha256(payload).hexdigest()[:12] + '.js', payload
    sprite, = DATA.glob('characters.*.svg')
    yield sprite.name, sprite.read_bytes()
    extra, = DATA.glob('characters-extra.*.svg')
    yield extra.name, extra.read_bytes()
    css = (DATA / 'badges.css').read_bytes()
    yield 'badges.' + hashlib.sha256(css).hexdigest()[:12] + '.css', css
    for ext in ('css', 'js'):
        data = (DATA / ('visits.' + ext)).read_bytes()
        digest = hashlib.sha256(data).hexdigest()[:12]
        yield f'visits.{digest}.{ext}', data
        for part in ('thread', 'hub'):
            payload = data + b'\n;' + (DATA / (part + '.' + ext)).read_bytes() if ext == 'js' else data + b'\n' + (DATA / (part + '.' + ext)).read_bytes()
            key = hashlib.sha256(payload).hexdigest()[:12]
            yield f'visits-{part}.{key}.{ext}', payload


def config(rel, index, text):
    en = rel.startswith('en/')
    page = rel.removeprefix('en/')
    defaults = {'index.html': ['中文攻略', 'Guide'], 'discussions.html': ['全站讨论', 'Discussions'],
                'updates.html': ['更新记录', 'Updates']}
    title = defaults[page][en] if page in defaults else index['/' + rel]
    if SITE == 'jd' and (match := re.fullmatch(r'guide/d([0-9]+)(-lunch)?\.html', page)):
        title = 'D' + match[1] + (' 午休' if match[2] else ' 攻略')
    if rel == 'en/guide/crystal-plains-shieldfall.html':
        title = 'Crystal Plains and Shieldfall Vale'
    sections = {anchor: labels[en] for anchor, labels in SECTIONS.items() if '"' + anchor + '"' in text}
    return json.dumps(dict(site=SITE, game=LABELS[en], page=title, sections=sections, en=en),
                      ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def apply(root):
    if not __debug__:
        raise RuntimeError('Enable publication checks')
    assets = root / 'assets/reader'
    index = {page['path']: page['page'] for file in assets.glob('locations.*.json')
             for page in json.loads(file.read_text())['pages']}
    if set(index) != set(json.loads((DATA / 'pages.json').read_text())):
        raise ValueError('Check discussion links against the current guide catalogue')
    head = '<style>' + (DATA / 'share.css').read_text() + '</style>'
    lazy = head
    urls = {}
    head += '<script>' + (DATA / 'bridge.js').read_text() + '</script>'
    for name, data in bundles():
        (assets / name).write_bytes(data)
        url = '/assets/reader/' + name
        if name.startswith('discussion-article.'):
            inline = '<script>' + data.decode() + '</script>'
            loader = (f'<script data-article="{url}">' +
                      (DATA / 'article-loader.js').read_text() + '</script>')
        if name.startswith('badges.'):
            badges = '<script>' + (DATA / 'badges.js').read_text().replace('__BADGE_CSS__', name) + '</script>'
        if name.startswith('visits-thread.'):
            urls[name.rsplit('.', 1)[1]] = url
        if not name.startswith('visits-hub.'):
            continue
        head += (f'<link rel="stylesheet" href="{url}">' if name.endswith('.css') else
                 f'<script defer data-site="{SITE}" src="{url}"></script>')
    lazy += (f'<script data-site="{SITE}" data-source="{urls["js"]}" data-style="{urls["css"]}">'
             + (DATA / 'loader.js').read_text() + '</script>')
    count = 0
    for file in root.rglob('*.html'):
        rel = file.relative_to(root).as_posix()
        if file.name.startswith('google') or file.name == '404.html' or 'save-check' in file.relative_to(root).parts:
            continue
        text = file.read_text()
        if '/assets/reader/' not in text:
            continue
        if text.count(inline) != 1:
            raise ValueError('Missing or changed discussion UI on ' + rel)
        text = text.replace(inline, loader)
        text = transform(SITE, rel, text)
        labels = config(rel, index, text)
        n = text.count("__CONFIG18__")
        text = text.replace("__CONFIG18__", labels)
        if n != 1 or text.count('</head>') != 1:
            raise ValueError('Missing or duplicate share integration on ' + rel)
        # Hubs have immediately visible threads. Other pages use the on-demand entry.
        entry = head if file.name == 'discussions.html' else lazy
        if '-public-discussion' in text or file.name == 'discussions.html':
            entry += badges
        file.write_text(text.replace('</head>', entry + '</head>'))
        count += 1
    if count != 32:
        raise ValueError(f'Check discussion coverage ({count} pages)')
