<!doctype html>
<html lang="@lang">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>@title · Killigan’s Treasure</title>
<meta name="description" content="@desc">
<link rel="icon" href="/assets/favicon.svg">
<link rel="stylesheet" href="@css">
<script defer src="@script"></script>
</head>
<body>
<header>
 <a class="brand" href="../index.html" aria-label="@home"><img src="/assets/favicon.svg" alt="">Killigan’s Treasure</a>
 <i></i><h1>@title</h1>
 <a class="back" href="world.html#canavar">@guide <span aria-hidden="true">↗</span></a>
</header>
<main id="quarto-document-content">
 <section class="atlas" aria-label="@title">
  <div class="bar"><nav aria-label="@layers">
   <button data-tab="places">@places</button><button data-tab="stones">@stones</button><button data-tab="path">@trail</button>
  </nav>
  <button id="menu" aria-label="@find" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/></svg><span>@find</span></button></div>
  <div id="window" role="region" aria-label="@map" tabindex="0"><div id="chart"><img id="base" src="/assets/world/atlas/base.png" alt="@map" fetchpriority="high"><img id="layer" alt="" hidden><div id="points"></div></div></div>
  <div id="strip"><div id="legend"></div><div class="zoom"><button id="minus" aria-label="@out">−</button><button id="fit" aria-label="@reset">@fit</button><button id="plus" aria-label="@in">＋</button></div></div>
 </section>
 <aside><div id="info"><noscript><a href="world.html#canavar">@guide</a></noscript></div></aside>
</main>
<dialog id="search" aria-labelledby="search-title">
 <form method="dialog"><label id="search-title" for="q">@find</label><button aria-label="@close">×</button></form>
 <input type="search" id="q" placeholder="@query" autocomplete="off"><div id="list"></div>
</dialog>
</body>
</html>
