"""Apply the audited Bootstrap Icons subset only when it covers the whole guide."""
import hashlib
from pathlib import Path
import re

ASSETS = Path(__file__).resolve().parent / 'icons'
STYLE = 'bootstrap-icons.fa27b7d55327.css'
FONT = 'bootstrap-icons.79d26bb2b299.woff'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def apply(root):
    root = Path(root)
    folders = [root / prefix / 'site_libs/bootstrap' for prefix in ('', 'en')]
    css, font = ASSETS / STYLE, ASSETS / FONT
    if digest(css) != 'fa27b7d553272aa5de675eb66e5f5ab8df40ae9fac5c2e917ccd44b07b332a57' or digest(font) != '79d26bb2b299221c229f2c56f97bf96aea0481dfc5f8e86658bf2e019e1c185f':
        raise ValueError('Check the Bootstrap Icons subset')
    rules = {line.split('::')[0][1:]: line for line in css.read_text().splitlines()
             if line.startswith('.bi-')}
    # Quarto search also builds the document icon class dynamically.
    icons = {'bi-file-richtext'}
    pages = []
    for file in root.rglob('*'):
        if file.suffix not in ('.html', '.css', '.js') or file.name == 'bootstrap-icons.css':
            continue
        text = file.read_text(encoding='utf-8')
        icons.update(re.findall(r'(?<![\w-])bi-[a-z0-9-]+\b', text))
        if 'bi-${icon}' in text:
            icons.update('bi-' + name for name in re.findall(
                r'createDocumentCard\(\s*createElement,\s*"(.*?)"', text))
        if file.suffix == '.html' and 'site_libs/bootstrap/bootstrap-icons.css' in text:
            pages.append(file)
    # Keep cached pages working even if new pages need the full font.
    for folder in folders:
        for source in (css, font):
            (folder / source.name).write_bytes(source.read_bytes())
    if icons - rules.keys():
        print('Keeping the complete Bootstrap Icons set for', sorted(icons - rules.keys()))
        return
    for folder in folders:
        upstream = (folder / 'bootstrap-icons.css').read_text().splitlines()
        if (digest(folder / 'bootstrap-icons.woff') != 'f55513b7b591cb84a3b87ff0e34ea24d4831d6fedc22e54b911ca64b5b544a15'
                or not set(rules.values()).issubset(upstream)):
            print('Keeping the complete Bootstrap Icons set after a font update')
            return
    # Some home pages already use a smaller font. Use the same tested
    # character set for document search on those pages as on the guide.
    for folder in folders:
        home = folder.parents[1] / 'index.html'
        if home not in pages:
            text = home.read_text(encoding='utf-8')
            text = re.sub(r'(?<=href=")(?:\.\./)?assets/home-fast/icons\.[a-f0-9]{12}\.css"',
                          'site_libs/bootstrap/' + STYLE + '"', text)
            home.write_text(text, encoding='utf-8')
    for file in pages:
        text = file.read_text(encoding='utf-8')
        file.write_text(text.replace('site_libs/bootstrap/bootstrap-icons.css',
                                     'site_libs/bootstrap/' + STYLE), encoding='utf-8')
