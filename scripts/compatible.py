"""Keep static assets used by tabs opened before a release change."""
import hashlib
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parent / '_site'
COMPAT = HERE / 'compatible'


def checked(root, name):
    vendor = re.fullmatch(r'(?:en/)?site_libs/(?:quarto-html/(?:tabsets/tabsets|quarto)|quarto-search/quarto-search)\.[a-f0-9]{12}\.js', name)
    icons = re.fullmatch(r'(?:en/)?site_libs/bootstrap/bootstrap-icons\.[a-f0-9]{12}\.(?:css|woff)', name)
    if not (vendor or icons) and not re.fullmatch(r'(?:en/)?assets/(?:[\w-]+/)*(?:[\w.-]+\.(?:js|css|json|woff2?|txt|md)|LICENSE)', name):
        raise ValueError(f'Unexpected static asset path: {name}')
    path = root / name
    if path.resolve() != path:
        raise ValueError(f'Unexpected link: {name}')
    return path


def verify(path, expected):
    if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'Missing or changed compatibility asset: {path.name}')


def main():
    if not (OUTPUT / 'index.html').is_file() or OUTPUT.is_symlink():
        raise ValueError('Build the website before checking compatibility assets')
    manifest = json.loads((HERE / 'compatible.json').read_text(encoding='utf-8'))
    pending = []
    required, retained = manifest['required'], manifest['retained']
    if not required or required.keys() & retained.keys():
        raise ValueError('Invalid asset lists')
    for name, digest in required.items():
        verify(checked(OUTPUT, name), digest)
    for name, digest in retained.items():
        src = checked(COMPAT, name)
        dst = checked(OUTPUT, name)
        verify(src, digest)
        if dst.exists():
            verify(dst, digest)
        else:
            pending.append((src, dst, digest))
    for src, dst, digest in pending:
        dst.parent.mkdir(parents=True, exist_ok=True)
        with dst.open('xb') as out:
            out.write(src.read_bytes())
        verify(dst, digest)
    print(f'Compatibility assets: {len(required)} required, {len(retained)} retained')


if __name__ == '__main__':
    main()
