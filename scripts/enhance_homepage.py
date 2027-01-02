#!/usr/bin/env python3
"""Attach the authored homepage scene and scoped assets to Quarto output."""
from pathlib import Path
import shutil
SITE=Path(__file__).resolve().parents[1];OUT=SITE/'_site'
CSS='experience codex leather worn approach tabs papertabs map-tones illustrated companion-outside light-join map-polish'.split()
for locale,prefix in [('zh',''),('en','en/')]:
 p=OUT/prefix/'index.html';t=p.read_text();depth='../'if prefix else''
 hero=(SITE/'_includes'/f'home-scene-{locale}.html').read_text()
 marker='<div id="quarto-content"'
 assert t.count(marker)==1
 t=t.replace(marker,hero+'\n'+marker,1)
 t=t.replace('<body ',f'<body data-home-locale="{locale}" ',1)
 # Load the map after first-screen assets; keep header and scene setup unblocked.
 for asset in ['vendor/mermaid.min.js', 'kt-story-map.js']:
  t=t.replace(f'<script src="{depth}assets/{asset}"></script>','')
 # Both the sky and the book backdrop use the camp image. Defer only on
 # entry at the top. Without JS the CSS fallback loads it normally.
 t=t.replace('</head>',f'<link id="kt-day-preload" rel="preload" as="image" href="{depth}assets/home/redroot-ai.webp" fetchpriority="high">\n'+'''<script>
(() => {
  if (location.hash || scrollY || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { if (localStorage.getItem('kt-v4-skip') === '1') return; } catch {}
  const style = document.documentElement.style;
  const day = new Image();
  function showCamp() {
    style.removeProperty('--kt-camp');
    removeEventListener('scroll', showCamp);
  }
  day.onload = day.onerror = showCamp;
  addEventListener('scroll', showCamp, {once: true, passive: true});
  style.setProperty('--kt-camp', 'none');
  day.src = document.getElementById('kt-day-preload').href;
})();
</script>
</head>''',1)
 t=t.replace('</head>','\n'.join(f'<link rel="stylesheet" href="{depth}assets/home/{x}.css">'for x in CSS)+'\n</head>',1)
 # A streamed response can paint the book before its last panel arrives.
 book='<section id="kt-reading" class="level2 v5-book">'
 assert t.count(book)==1
 t=t.replace(book,book+'<script>document.currentScript.parentElement.classList.add("v9-tabs")</script>',1)
 t=t.replace('</head>','''<style>
 #kt-reading.v9-tabs { --book-ready: 0; }
 #kt-reading.v9-tabs .kt-home-entry:not([role]) ~ .kt-home-entry { display: none; }
 </style></head>''',1)
 # Apply the saved tab as soon as the book is parsed, before scene scripts load.
 tabs='\n'.join((SITE/f'assets/home/{name}.js').read_text() for name in ('tabs','approach'))
 assert t.count('</main>')==1 and '</script' not in tabs.lower()
 t=t.replace('</main>','</main><script>'+tabs+'</script>',1)
 t=t.replace('</body>',''.join(f'<script src="{depth}assets/home/{x}.js"></script>'for x in ['experience','map-loader'])+'\n</body>',1)
 t=t.replace('</body>',f'<script defer src="{depth}assets/portrait-blink/blink.js"></script>\n</body>',1)
 assert '私人原型'not in t and 'Private prototype'not in t
 p.write_text(t)
shutil.copytree(SITE/'assets/home',OUT/'assets/home',dirs_exist_ok=True)
print('Homepage scenes and scoped assets:2 locales')
