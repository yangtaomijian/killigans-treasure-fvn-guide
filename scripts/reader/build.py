"""Attach approved reader tools and stable section addresses to the assembled site."""
from pathlib import Path
from hashlib import sha256
import json
import re
import shutil
from routing import address
import reader_assets

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1] / '_site'
SITE = 'kt'
ASSETS = ROOT / 'assets' / 'reader'
ASSETS.mkdir(parents=True, exist_ok=True)

def publish(name):
    source = HERE / name
    data = source.read_bytes()
    dest = ASSETS / (source.stem + '.' + sha256(data).hexdigest()[:12] + source.suffix)
    dest.write_bytes(data)
    return '/' + dest.relative_to(ROOT).as_posix()

def script(name, defer=True):
    timing = ' defer' if defer else ''
    return f'<script{timing} src="{publish(name)}" data-guide="{SITE}"></script>'

def style(name):
    return f'<link rel="stylesheet" href="{publish(name)}">'

common = style('search.css') + script('search.js')
locate = script('locate.js')
# Retain prior asset URLs for cached pages. New templates use the edition bundles.
publish('library.css')
publish('library.js')
reader = reader_assets.install_assets(ASSETS)
mobile = reader_assets.mobile_assets(ROOT)
navigation = script('navigation.js')
registry = json.loads((HERE / 'sections.json').read_text(encoding='utf8'))[SITE]
for name in registry:
    if not (ROOT / name).is_file():
        raise ValueError(f'Missing registered page {name}')

reading_actions = style('reading-actions.css') + script('reading-actions.js')
# Core text and navigation styles are available before the reader is opened.
controls_css = style("controls.css")
controls_js, panel_css = publish("controls.js"), publish("controls-panel.css")
appearance_js = publish("appearance.js")
original_css = reader["library.css"]
reader["library.css"] = publish("controls-article.css")
for page in ROOT.rglob('*.html'):
    rel = page.relative_to(ROOT)
    if (page.name.startswith('google') or page.name in ('404.html', 'profiles.html', 'world.html', 'atlas.html') or
            set(rel.parts).intersection(('save-check','site_libs','assets','site-en'))):
        continue
    text = page.read_text(encoding='utf8')
    if '/assets/reader/' in text:
        raise ValueError(f'Render the whole site before packaging {rel}')
    routes = address(SITE, rel.as_posix())
    if routes:
        for anchor in registry[rel.as_posix()]:
            if f'id="{anchor}"' not in text and f"id='{anchor}'" not in text:
                raise ValueError(f'Check section links before renaming {rel}#{anchor}')
        text = text.replace('<head>', '<head>' + routes, 1)
    article = page.name not in ('discussions.html', 'updates.html')
    home = rel.as_posix() in ('index.html', 'en/index.html')
    bundle = 'library-home' if home else 'library'
    reading = f'<link rel="stylesheet" href="{reader[bundle + ".css"]}">'
    library = f'<script src="{reader[bundle + ".js"]}" data-guide="{SITE}"></script>'
    head = (reading if article else '') + common
    if article and not home:
        head += reading_actions
    head += controls_css
    if article:
        head += f'<script defer src="{controls_js}" data-panel="{panel_css}" data-fallback="{original_css}"></script>'
    else:
        head += f'<script defer src="{appearance_js}"></script>'
    tail = (navigation if routes else '') + (library if article else '') + locate
    text = text.replace('</head>', head + '</head>', 1).replace('</body>', tail + '</body>', 1)
    if head not in text or tail not in text or (routes and routes not in text):
        raise ValueError(f'Missing page structure in {rel}')
    if not article:
        text = text.replace('</head>', f'<link rel="stylesheet" href="{reader["access.css"]}"></head>', 1)
        text = text.replace('</body>', f'<script defer src="{reader["access.js"]}" data-guide="{SITE}"></script></body>', 1)
    elif not home:
        feedback = (f'<link rel="stylesheet" href="{reader["feedback13.css"]}">'
                    f'<script src="{reader["feedback13.js"]}"></script>')
        pos = text.index('if (window.__' + SITE + 'FeedbackDialog)')
        start = text.rindex('<script', 0, pos)
        end = text.index('</script>', pos)
        text = text[:start] + feedback + text[start:end] + text[end:]
    text = reader_assets.mobile_links(mobile, page, text)
    text = reader_assets.protect_return(text, home)
    page.write_text(text, encoding='utf8')

error = (HERE / 'not-found.html').read_text(encoding='utf8')
(ROOT / '404.html').write_text(error, encoding='utf8')

shutil.copytree(HERE / 'opencc-js', ROOT / 'assets/vendor/opencc-js', dirs_exist_ok=True)

import reader_upgrade
import community
reader_upgrade.apply(ROOT)
community.apply(ROOT)

import icon_fonts
icon_fonts.apply(ROOT)

import reading_peek
reading_peek.apply(ROOT, script("reading-peek.js"))

import folio_feedback
folio_feedback.install(ROOT)
