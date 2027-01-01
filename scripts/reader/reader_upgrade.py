"""Attach grouped guide search and the device manager to the rendered guide."""
import hashlib
import json
from pathlib import Path
import re

SITE = 'kt'
HERE = Path(__file__).resolve().parent
EDITION = HERE / 'edition'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def bundles():
    manifest = json.loads((EDITION / 'files.json').read_text(encoding='utf-8'))
    for name, checksum in manifest.items():
        if not re.fullmatch(r'(?:guide16|locate16|privacy|library(?:-home)?|shelf)\.[a-f0-9]{12}\.(?:js|css)', name):
            raise ValueError(f'Unexpected reader module: {name}')
        data = (EDITION / name).read_bytes()
        if digest(data) != checksum or name.split('.')[1] != checksum[:12]:
            raise ValueError(f'Corrupt reader module: {name}')
        yield name, data


def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError(f'Expected a unique reader hook: {old[:62]!r}')
    return s.replace(old, new)


def version(path, text):
    content = text.encode()
    target = path.with_name(path.stem + '.' + digest(content)[:12] + path.suffix)
    target.write_bytes(content)
    return target.name


def adapt_kt(s):
    s=once(s,'window.KTSearchCore.searchGuide(prepared, term, profiles, world)','window.KTSearchCore.searchGuide(prepared, term, profiles, world, window.guide16 ? Infinity : 24)')
    start=s.index('    for (const record of found) {')
    end=s.index('    status.textContent = results.childElementCount ?', start)
    body=s[start:end]
    make=body[body.index('      const link ='):body.index('      results.append(link);')]
    return s[:start]+'''    function resultLink(record, href) {
'''+make+'''      return link;
    }
    if (found.length && window.guide16) {
      const rows = found.filter(record=>resultUrl(record.href,term));
      if (rows.length) {
        const note = query.trim().toLowerCase() === term.toLowerCase() ? "" :
          locale === "en" ? " · Searching for “" + term + "”" : " · 按「" + term + "」查找";
        window.guide16.render(results,status,query,rows,r=>resultLink(r,resultUrl(r.href,term)),note);
        return;
      }
    }
    for (const record of found) {
      const href = resultUrl(record.href,term);
      if (href) results.append(resultLink(record,href));
    }
'''+s[end:]

PREFERENCES = 'window.__guideDisplay=(()=>{const e=new Map;return{getItem(t){if(e.has(t))return e.get(t);try{return localStorage.getItem(t)}catch{return null}},setItem(t,r){try{localStorage.setItem(t,r),e.delete(t)}catch{e.set(t,String(r))}},removeItem(t){try{localStorage.removeItem(t),e.delete(t)}catch{e.set(t,null)}}}})();\n'


def protect_display(root):
    # Use memory only for the three display settings when storage is disabled.
    # Leave the original vendor files untouched for previously opened pages.
    for vendor in root.glob('**/site_libs/quarto-html'):
        tab = vendor / 'tabsets/tabsets.js'
        tabs = tab.read_text(encoding='utf-8')
        if tabs.count('localStorage.') != 3:
            raise ValueError('Check tabset preferences after a Quarto change')
        tabname = version(tab, tabs.replace('localStorage.', 'window.__guideDisplay.'))
        quarto = vendor / 'quarto.js'
        module = quarto.read_text(encoding='utf-8')
        if module.count('window.localStorage.') != 2 or './tabsets/tabsets.js' not in module:
            raise ValueError('Check display preferences after a Quarto change')
        module = (module.replace('window.localStorage.', 'window.__guideDisplay.')
                  .replace('./tabsets/tabsets.js', './tabsets/' + tabname))
        version(quarto, module)  # Keep the previous URL for cached pages.
        # Avoid forcing another WebKit layout during ResizeObserver delivery
        # when a discussion changes height. Quarto observes only the body here.
        width_check = ('throttle(() => {\n        layoutMarginEls();\n        if (\n'
                       '          window.document.body.getBoundingClientRect().width < 990')
        observed_width = ('throttle(([entry]) => {\n        layoutMarginEls();\n        if (\n'
                          '          (entry.borderBoxSize?.[0]?.inlineSize ?? window.document.body.getBoundingClientRect().width) < 990')
        qname = version(quarto, once(module, width_check, observed_width))
        for page in vendor.parent.parent.rglob('*.html'):
            text = page.read_text(encoding='utf-8')
            match = re.search(r'src="([^"]*site_libs/quarto-html/)quarto.js"', text)
            if not match:
                continue
            src = match[1]
            owner = root / src.lstrip('/') if src.startswith('/') else page.parent / src
            if owner.resolve() != vendor.resolve():
                continue
            # A manual choice may have masked a system theme change.
            text = once(text, 'return storageValue != null ? storageValue : localAlternateSentinel;',
                        "return storageValue ?? (queryPrefersDark.matches ? 'alternate' : 'default');")
            text, n = re.subn(r'window\.localStorage\.(?=(?:getItem|setItem)\("quarto-color-scheme")',
                              'window.__guideDisplay.', text)
            if n != 3:
                raise ValueError(f'Check color preferences for {page.name}')
            text = once(text, 'site_libs/quarto-html/quarto.js', 'site_libs/quarto-html/' + qname)
            text = once(text, 'site_libs/quarto-html/tabsets/tabsets.js', 'site_libs/quarto-html/tabsets/' + tabname)
            page.write_text(once(text, '<head>', '<head><script>' + PREFERENCES + '</script>'), encoding='utf-8')


def apply(root):
    root = Path(root).resolve()
    assets = root / 'assets/reader'
    if digest((assets / 'locate.ac1ded150fd3.js').read_bytes()) != 'ac1ded150fd3f2724daa0158a014acb8300e2e9541a5c33a98b127abe3040e3b':
        raise ValueError('Rebuild the search return module for this edition')
    if sorted(p.name for p in assets.glob('locations.*.json')) != ['locations.747b1af17105.en.json', 'locations.747b1af17105.zh.json']:
        raise ValueError('Update device manager destinations for this edition')
    urls = {}
    for name, data in bundles():
        (assets / name).write_bytes(data)
        if name in ('guide16.1e5718107b6d.css', 'guide16.bbbf40ad8937.js'):
            continue
        urls[name.split('.')[0] + Path(name).suffix] = '/assets/reader/' + name
    tags = (f'<link rel="stylesheet" href="{urls["guide16.css"]}">'
            f'<script defer src="{urls["guide16.js"]}" data-guide="{SITE}"></script>')

    count = 0
    for page in root.rglob('*.html'):
        if 'save-check' in page.parts:
            continue
        text = page.read_text(encoding='utf-8')
        if '/assets/reader/locate.' not in text:
            continue
        text = once(text, '/assets/reader/locate.ac1ded150fd3.js', urls['locate16.js'])
        text = once(text, '</head>', tags + '</head>')
        for family in ('library', 'library-home'):
            text, changes = re.subn(r'/assets/reader/' + family + r'\.[a-f0-9]{12}\.js', urls[family + '.js'], text)
            if changes > 1:
                raise ValueError(f'Duplicate reader module in {page.name}')
        text = adapt_kt(text)
        page.write_text(text, encoding='utf-8')
        count += 1
    if not count:
        raise ValueError('No reader pages found')
    protect_display(root)
