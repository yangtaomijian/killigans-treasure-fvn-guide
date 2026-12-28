/* Restore only guide result clicks on the originating browser history entry. */
(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const native = site === 'kt' || site === 'jd';
  const opener = site === 'pw' || site === 'dw' ? '.' + site + '-search-launcher' : '#kt-search-launcher';
  const input = native ? '#kt-search-dialog[open] #kt-search-input' : '.aa-DetachedContainer .aa-Input';
  const result = native ? '#kt-search-results a[href]' : '.aa-DetachedContainer a.search-result-link[href]';
  const key = '__guideReturn7';
  const field = () => document.querySelector(input);
  const groups = () => [...document.querySelectorAll('#kt-search-results .g16-more')];
  const collapsed = el => el.getAttribute('aria-expanded') === 'false';
  const plain = e => !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
  const scroller = link => {
    for (let node = link.parentElement; node && node !== document.body; node = node.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
    }
    return link.closest('#kt-search-results,.aa-Panel');
  };

  // Keep the page URL, its fragment and other tools' history fields unchanged.
  // No search text or result excerpts go into reading records, localStorage or shared links.
  function remember(link) {
    const query = field()?.value;
    if (!query?.trim() || query.length > 512 || link.origin !== location.origin ||
        link.href === location.href || link.target === '_blank' || link.hasAttribute('download') ||
        /\/(discussions\.html|save-check\/)/.test(link.pathname)) return;
    try {
      const prior = history.state;
      if (prior !== null && Object.getPrototypeOf(prior) !== Object.prototype) return;
      const record = {
        site, from: location.href, at: Date.now(), query, to: link.href,
        scroll: scroller(link)?.scrollTop || 0,
        pages: document.querySelectorAll('#kt-search-results .g16-group,.aa-DetachedContainer .search-result-doc').length,
        shown: groups().map(el=>Number(el.dataset.shown)||0),
        filter: document.querySelector('.g16-tab[aria-pressed="true"]')?.dataset.g16Filter,
        expanded: groups().flatMap((el, i) => collapsed(el) ? [] : [i])
      };
      history.replaceState({ ...prior, [key]: record }, '');
    } catch { /* Navigation still works if history is unavailable. */ }
  }

  function restore(back) {
    const prior = history.state;
    const saved = prior?.[key];
    if (!saved) return;
    try {
      const rest = { ...prior };
      delete rest[key];
      history.replaceState(Object.keys(rest).length ? rest : null, '');
    } catch { return; }
    if (!back || saved.site !== site || saved.from !== location.href ||
        Date.now() - saved.at > 3600000 || typeof saved.query !== 'string' ||
        !Array.isArray(saved.expanded)) return;

    if (!field()) document.querySelector(opener)?.click();
    const box = field();
    if (!box) return;
    if (box.value !== saved.query || !document.querySelector(result)) {
      box.value = saved.query;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Wait for the site's own lazy index, including any collapsed Quarto groups.
    // Never reopen after dismissal or overwrite subsequent input.
    const end = performance.now() + 9000;
    const toggled = new Set();
    function select() {
      if (field() !== box || box.value !== saved.query || performance.now() > end) return;
      // The saved expansion indices refer to the filtered list.
      if (saved.filter && saved.filter !== 'all') {
        const tab = [...document.querySelectorAll('.g16-tab')].find(el => el.dataset.g16Filter === saved.filter);
        if (tab && tab.getAttribute('aria-pressed') !== 'true' && !toggled.has('filter')) {
          toggled.add('filter');
          tab.click();
          return setTimeout(select, 60);
        }
      }
      const visible = document.querySelectorAll('#kt-search-results .g16-group,.aa-DetachedContainer .search-result-doc').length;
      const next = document.querySelector('.g16-pages');
      if (next && visible < saved.pages) {
        if (!toggled.has('pages'+visible)) {
          toggled.add('pages'+visible);
          next.click();
        }
        return setTimeout(select,60);
      }
      const more = groups();
      for (const i of saved.expanded) {
        if (more[i] && collapsed(more[i])) {
          if (!toggled.has(i)) {
            toggled.add(i);
            if (saved.shown?.[i]) more[i].dataset.restore = saved.shown[i];
            more[i].click();
          }
          return setTimeout(select, 60);
        }
      }
      const link = [...document.querySelectorAll(result)].find(el => el.href === saved.to);
      if (!link) return setTimeout(select, 60);
      const item = link.closest('.aa-Item') || link;
      if (native) link.focus({ preventScroll: true });
      else item.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
      const panel = scroller(link);
      if (panel) {
        panel.scrollTop = saved.scroll;
        const frame = panel.getBoundingClientRect();
        const rect = link.getBoundingClientRect();
        if (rect.bottom < frame.top || rect.top > frame.bottom) panel.scrollTop += rect.top - frame.top;
      }
      item.dataset.guideReturned = '';
      const clear = () => {
        delete item.dataset.guideReturned;
        for (const type of events) document.removeEventListener(type, clear, true);
      };
      const events = ['pointerdown', 'input', 'keydown'];
      for (const type of events) document.addEventListener(type, clear, true);
    }
    requestAnimationFrame(select);
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.querySelector(opener)) return;
    const style = document.createElement('style');
    style.textContent = '[data-guide-returned]{outline:2px solid currentColor;outline-offset:-2px;border-radius:.25rem}';
    document.head.append(style);
    document.addEventListener('click', e => {
      if (!plain(e) || e.button !== 0) return;
      const link = e.target.closest?.(result);
      if (link) remember(link);
    }, true);
    if (!native) document.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || !plain(e) || e.target !== field()) return;
      const item = document.getElementById(e.target.getAttribute('aria-activedescendant'));
      const link = item?.querySelector(result);
      if (link) remember(link);
    }, true);
    addEventListener('pageshow', e => restore(e.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward'));
    addEventListener('popstate', () => restore(true));
  }, { once: true });
})();

;
/* Mark the chosen search destination, leaving the site's own reveal logic in charge. */
(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const results = '#kt-search-results a[href],.aa-DetachedContainer a.search-result-link[href]';
  const key = 'carambi.guide.lookup-target.' + site;
  const identity = url => url.pathname + url.hash;
  const registered = () => {
    try {
      const id=decodeURIComponent(location.hash.slice(1));
      if(!id)return false;
      if(window.guideAddress9?.converted===id || /^(?:pw|jd|et|gr)-p-[a-z0-9-]+$/.test(id))return true;
      const node=document.getElementById(id);
      return !!node?.matches('p[id]:has(> .dw-share-anchor),div[id]:has(> p:only-child > .dw-share-anchor),.kt-share-marker');
    }catch{return false}
  };
  const forbidden = 'nav:not(.journey-stage-picker),aside,form,dialog,footer,[id$="-public-discussion"],[id$="-discussion-hub"],[data-spoiler],.spoiler,[data-tier]';
  const main = document.querySelector('main.content');
  const navigation = performance.getEntriesByType('navigation')[0];
  let stop;
  function take() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (!saved) return false;
      sessionStorage.removeItem(key);
      return saved.at <= Date.now() && Date.now() - saved.at < 60000 && (saved.id === identity(location) ||
        (navigation?.name && saved.id===identity(new URL(navigation.name)) && registered()));
    } catch { return false; }
  }
  function remember(link) {
    if (!link || link.origin !== location.origin || link.target === '_blank' || link.hasAttribute('download')
        || /\/(?:save-check\/|discussions\.html)/.test(link.pathname)) return;
    // Keep only a single, short-lived guide destination. Never keep the query or excerpts.
    try { sessionStorage.setItem(key, JSON.stringify({id:identity(link),at:Date.now()})); } catch {}
    if (link.pathname === location.pathname && link.search === location.search && link.hash === location.hash) {
      requestAnimationFrame(() => { if (link.hash === location.hash && take()) land(); });
    }
  }
  const plain = e => !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
  document.addEventListener('click',e => {
    if (plain(e) && e.button === 0) remember(e.target.closest?.(results+',#gr-panel .gr-go,.gr-resume'));
  },true);
  document.addEventListener('keydown',e => {
    if (e.key !== 'Enter' || e.isComposing || !plain(e) || !e.target.matches?.('.aa-DetachedContainer .aa-Input')) return;
    remember(document.getElementById(e.target.getAttribute('aria-activedescendant'))?.querySelector(results));
  },true);

  function visibleLabel(target) {
    // Some stable KT anchors are empty markers at the end of the previous paragraph.
    if (target.matches('span[id^="mem-"]:empty')) return target.parentElement;
    if (target.matches('a:empty:not([href])')) {
      const p = target.closest('p');
      if(p) {
        target=p;
        if(!p.textContent.trim()){
          // A marker can terminate both a subsection and its enclosing chapter.
          let cursor=p;
          while(!cursor.nextElementSibling && cursor.parentElement?.matches('section'))cursor=cursor.parentElement;
          const next=cursor.nextElementSibling;
          if(next && main.contains(next))target=next;
        }
      }
    }
    if (target.matches('.tab-pane')) return document.getElementById(target.getAttribute('aria-labelledby'));
    if (target.matches('details')) return target.querySelector(':scope > summary');
    if (target.matches('tr')) return target.querySelector(':scope > :is(th,td)') || target;
    if (target.matches('div:empty') && target.nextElementSibling?.matches('table')) return target.nextElementSibling.querySelector('th');
    return target.querySelector(':scope > :is(h1,h2,h3,h4,h5,h6)') || target;
  }

  window.addEventListener('hashchange',() => { if (take() || registered()) land(); });

  function land() {
    stop?.();
    if (!main) return;
    const hash = location.hash;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const cancel = new AbortController();
    let active, timer, remove;
    stop = () => {
      cancel.abort();
      clearTimeout(timer);
      clearTimeout(remove);
      active?.removeAttribute('data-guide-found');
    };
    for (const type of ['wheel','pointerdown','touchstart','keydown','pagehide']) {
      window.addEventListener(type,stop,{capture:true,passive:true,signal:cancel.signal});
    }
    // A queued hashchange for the location we just selected is not a new navigation.
    window.addEventListener('hashchange',()=>{if(location.hash!==hash)stop();},{capture:true,signal:cancel.signal});
    let start;
    function paint() {
      if (cancel.signal.aborted || location.hash !== hash) return;
      const target = id ? document.getElementById(id) : main.querySelector('h1');
      if (target && main.contains(target) && !target.closest(forbidden)) {
        // Never expand arbitrary disclosures. Tiers and spoiler answers stay untouched.
        for (let el = target; el && el !== main; el = el.parentElement) {
          if (el.matches('details.kt-read-more:not([open]),details.journey-stage-group:not([open])')) el.open = true;
        }
        const label = visibleLabel(target);
        if (label && main.contains(label) && !label.closest(forbidden)) {
          const rect = label.getBoundingClientRect();
          if (rect.height > 0 && rect.width > 0 && getComputedStyle(label).visibility === 'visible') {
            if (active !== label) {
              active?.removeAttribute('data-guide-found');
              active = label;
              active.setAttribute('data-guide-found','');
            }
            // Correct only a clipped landing after native fragments, tabs and responsive tables settle.
            const bar = document.getElementById('quarto-header')?.getBoundingClientRect();
            const top = Math.max(0,bar?.bottom || 0) + 8;
            if (id && (rect.top < top - 3 || rect.top > innerHeight * .76)) {
              scrollTo({top:Math.max(0,scrollY + rect.top - Math.max(top, (bar?.height || 0) + 12)),behavior:'instant'});
            }
          }
        }
      }
      const age = performance.now() - start;
      if (age < (active ? 850 : 3800)) timer = setTimeout(paint, active ? 240 : 120);
    }
    const begin = () => {
      start = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(paint));
      remove = setTimeout(stop,5600);
    };
    if (document.readyState === 'complete') begin();
    else window.addEventListener('load',begin,{once:true,signal:cancel.signal});
  }
  window.guideLand9=land;
  const chosen = take();
  // Quarto can consume q before DOMContentLoaded; read it only as a fallback flag.
  const fromQuery = navigation?.name && new URL(navigation.name).searchParams.has('q');
  if (navigation?.type === 'navigate' && (chosen || fromQuery || registered())) land();
})();
