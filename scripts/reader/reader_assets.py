"""Install the reader bundles used by this edition, including lazy assets."""
from hashlib import sha256
from pathlib import Path
import json
import re


def bundles():
    folder = Path(__file__).resolve().parent / 'runtime'
    records = json.loads((folder / 'files.json').read_text(encoding='utf-8'))
    locations = sorted(name for name in records if name.startswith('locations.'))
    languages = ['zh'] if len(locations) == 1 else ['en', 'zh']
    version = sha256(b''.join((folder / n).read_bytes() for n in locations)).hexdigest()[:12]
    if locations != [f'locations.{version}.{lang}.json' for lang in languages]:
        raise ValueError('Reader locations do not match the edition')
    for filename, checksum in records.items():
        if not re.fullmatch(r'(?:(?:access|library(?:-home)?|shelf|feedback13|private13)\.[a-f0-9]{12}\.(?:js|css)|locations\.[a-f0-9]{12}\.(?:zh|en)\.json)', filename):
            raise ValueError(f'Invalid reader resource {filename}')
        data = (folder / filename).read_bytes()
        if sha256(data).hexdigest() != checksum or (
                not filename.startswith('locations.') and filename.split('.')[1] != checksum[:12]):
            raise ValueError(f'Rebuild reader resources for {filename}')
        yield filename, data


def install_assets(dest):
    urls = {}
    for filename, data in bundles():
        (dest / filename).write_bytes(data)
        stem, _, extension = filename.split('.', 2)
        urls[stem + '.' + extension] = '/assets/reader/' + filename
    for family in ('library', 'library-home'):
        if urls['shelf.js'] not in (dest / Path(urls[family + '.js']).name).read_text(encoding='utf-8'):
            raise ValueError('Missing bookmark manager reference')
    return urls


def mobile_assets(root):
    scripts = {}
    mobile = Path(__file__).resolve().parent / 'mobile'
    for source in mobile.rglob('*.js'):
        stem, digest, ext = source.name.split('.')
        content = source.read_bytes()
        if stem not in ('kt-mobile-header', 'kt-page-toc') or sha256(content).hexdigest()[:12] != digest:
            raise ValueError(f'Invalid mobile script {source.name}')
        target = root / source.relative_to(mobile)
        original = target.with_name(stem + '.js')
        if not original.is_file():
            raise FileNotFoundError(original)
        target.write_bytes(content)
        scripts[original] = target.name
    return scripts


def mobile_links(scripts, page, text):
    def update(match):
        url = match[1]
        target = scripts[(page.parent / url).resolve()]
        return 'src="' + url[:url.rfind('/') + 1] + target + '"'
    return re.sub(r'src="([^"]*kt-(?:mobile-header|page-toc)\.js)"', update, text)


def protect_return(text, is_home):
    marker="navigator.userAgent.indexOf('Safari') > 0 && navigator.userAgent.indexOf('Chrome') == -1"
    guard="document.readyState === 'complete' && window.scrollY === 0 && "
    if marker in text and guard not in text and 'window.scrollTo(0, 1);' in text:
        assert text.count(marker)==1
        text=text.replace(marker,guard+marker)
    if 'nav-fixed' in text and 'assets/reader/' in text:
        # Keep the browser's restored position during the first layout.
        text=text.replace('</head>', """<script>
if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward' &&
    !location.hash && matchMedia('(max-width: 991px)').matches) {
  const hold = document.createElement('style');
  hold.textContent = 'html {overflow-anchor:none}';
  document.head.append(hold);
  addEventListener('pageshow', () => requestAnimationFrame(() =>
    requestAnimationFrame(() => hold.remove())), {once:true});
}
</script>
</head>""")
    return text
