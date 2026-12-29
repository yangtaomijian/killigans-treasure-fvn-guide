"""Attach the reviewed hints to matching links in the rendered article only."""
import html
import json
import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit

HERE = Path(__file__).resolve().parent
# Quarto emits section ids before each group of links, including nested sections.
TOKENS = re.compile(
    r'<(?:section|h[234]) [^>]*?id="([^"]+)"[^>]*>'
    r'|<a\b[^>]*?\shref="([^"]+)"[^>]*>(.*?)</a>', re.S)


def apply(root, script):
    hints = json.loads((HERE / 'reading-peek.json').read_text(encoding='utf8'))
    css = (HERE / 'reading-peek.css').read_text(encoding='utf8')
    for name, links in hints['pages'].items():
        page = root / name
        source = page.read_text(encoding='utf8')
        before, main, after = re.split(r'(<main\b.*?</main>)', source, flags=re.S)
        expected = {}
        for section, label, key in links:
            target, *content = hints['cards'][key]
            file, _, fragment = target.partition('#')
            if (name.startswith('en/') != file.startswith('en/') or
                    not (root / file).is_file() or len(content) != 3 or
                    (fragment and f'id="{fragment}"' not in (root / file).read_text(encoding='utf8'))):
                raise ValueError(f'Invalid preview destination in {name}: {target}')
            expected[section, label, target] = content

        section = ''

        def attach(match):
            nonlocal section
            if match[1] is not None:
                section = match[1]
                return match[0]
            href = html.unescape(match[2])
            if urlsplit(href).netloc or urlsplit(href).scheme:
                return match[0]
            label = html.unescape(re.sub(r'<[^>]*>', '', match[3])).strip()
            target = urljoin('/' + name, href).lstrip('/')
            content = expected.pop((section, label, target), None)
            if not content:
                return match[0]
            data = html.escape(json.dumps(content, ensure_ascii=False, separators=(',', ':')))
            return f'<a data-reading-peek="{data}"' + match[0][2:]

        main = TOKENS.sub(attach, main)
        if expected or main.count('data-reading-peek=') != len(links):
            raise ValueError(f'Review changed preview links in {name}: {list(expected)}')
        # Inline the small stylesheet to avoid another render-blocking request.
        before = before.replace('</head>', f'<style>{css}</style>{script}</head>', 1)
        page.write_text(before + main + after, encoding='utf8')
