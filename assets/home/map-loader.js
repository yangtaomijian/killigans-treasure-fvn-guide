/* Keep the noncritical map dependency out of first-paint and header setup. */
(() => {
  const source = document.currentScript.src;
  const assets = new URL('../', source);
  const load = name => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(name, assets).href;
    script.onload = resolve;
    script.onerror = reject;
    document.body.append(script);
  });
  const map = document.querySelector('.kt-story-map');
  if (!map) return;
  let started = false, near;
  const start = async () => {
    if (started) return;
    started = true;
    near?.disconnect();
    map.removeEventListener('focusin', start);
    map.removeEventListener('pointerdown', start);
    try {
      await load('vendor/mermaid.min.js');
      await load('kt-story-map.js');
    } catch (error) {
      map.querySelector('.kt-map-text-links')?.setAttribute('open', '');
      console.error('KT map dependency unavailable', error);
    }
  };
  if ('IntersectionObserver' in window) {
    near = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) start();
    }, {rootMargin:'200px 0px'});
    near.observe(map);
    map.addEventListener('focusin', start);
    map.addEventListener('pointerdown', start);
  } else start();
})();
