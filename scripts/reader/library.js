/* The site's normal fragment handler owns tab switching and stage selection. */
window.guideTrack = function guideTrack({main, save, restore, sectionTitle}) {
  const heading = 'section[id] > :is(h2,h3,h4,h5,h6)';
  const ignore = 'nav:not(.journey-stage-picker),aside,dialog,form,footer,.footnotes,[hidden],[aria-hidden="true"],[inert],.tab-pane:not(.active),[data-tier],[data-spoiler],#gallery-trigger-index,[id$="-public-discussion"]';
  const unsafeFold = 'details:not(.kt-read-more):not(.journey-stage-group)';
  const header = document.getElementById('quarto-header');
  const headerBottom = () => Math.max(0, header?.getBoundingClientRect().bottom || 0);
  const readable = el => el && main.contains(el) && !el.closest(ignore) &&
    el.getClientRects().length && getComputedStyle(el).visibility === 'visible';

  // Restore a chosen entry only. Never unfold hint answers, or fight a new
  // navigation, the back button, or input from a reader who has taken over.
  const initialURL = location.href;
  let touched = false;
  for (const type of ['wheel','touchstart','pointerdown','keydown']) {
    window.addEventListener(type, () => { touched = true; }, {passive:true, once:true});
  }
  if (restore?.id) {
    const target = document.getElementById(restore.id);
    if (target && main.contains(target) && !target.closest(unsafeFold + ',[data-tier],[data-spoiler]')) {
      const place = () => {
        if (touched || initialURL !== location.href || !main.contains(target)) return;
        for (let fold = target.parentElement.closest('details'); fold; fold = fold.parentElement.closest('details')) {
          if (!fold.open) fold.open = true;
        }
        if (!readable(target)) return;
        const top = scrollY + target.getBoundingClientRect().top;
        const offset = Math.max(headerBottom(), header?.offsetHeight || 0) + 14;
        window.scrollTo({top:Math.max(0, top - offset), behavior:'instant'});
      };
      requestAnimationFrame(() => requestAnimationFrame(place));
    }
  }

  let timer, previous;
  const fragment = () => {
    try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; }
  };
  const params = new URLSearchParams(location.search);
  const linkedDiscussion = params.has('discussionVersion') || params.has('discussionScope');
  function sample() {
    if (document.hidden || !main.isConnected || document.querySelector('dialog[open],.aa-DetachedContainer')) return;
    const hash = fragment();
    if (!touched && (linkedDiscussion || /^(pw|kt|dw|jd|etheria)-(public-discussion|comment-|discussion-|feedback)/.test(hash))) return;
    const bounds = main.getBoundingClientRect();
    const visibleTop = headerBottom();
    const line = visibleTop + Math.min(145, (innerHeight - visibleTop) * 0.24);
    if (bounds.bottom <= line || bounds.top >= innerHeight) return;
    const discussion = document.querySelector('[id$="-public-discussion"]');
    if (discussion?.getClientRects().length && discussion.getBoundingClientRect().top <= line) return;

    // Inspect only after scrolling settles. Of the headings above the reading
    // line, prefer the deepest one whose section still contains that line.
    let current, nextVisible, best = -Infinity;
    for (const h of main.querySelectorAll(heading)) {
      const section = h.parentElement;
      if (!section.id || !h.getClientRects().length || h.closest(unsafeFold + ',' + ignore)) continue;
      const top = h.getBoundingClientRect().top;
      // In the introduction the first visible section may still be below
      // the reading line, particularly after using its bookmark control.
      if (!nextVisible && scrollY>4 && top>line && top<=innerHeight*.60 && readable(h)) nextVisible=h;
      const linked = !touched && section.id === (restore?.id || hash);
      if (linked && top >= visibleTop - 4 && top < innerHeight) {
        current = h;
        break;
      }
      if (scrollY > 4 && top <= line && top > best && section.getBoundingClientRect().bottom > line) {
        best = top;
        current = h;
      }
    }
    current ||= nextVisible;
    if (current && !readable(current)) return;
    const id = current?.parentElement.id || '';
    // Blank space between sections must not erase a useful checkpoint.
    if (!id && scrollY > 4 && main.querySelector(heading)) return;
    if (id === previous) return;
    const title = current ? sectionTitle(current).trim().replace(/\s+/g, ' ').slice(0, 96) : '';
    if (save({id, title}) !== false) previous = id;
  }

  let started = performance.now();
  function schedule() {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(sample, Math.max(900, 1800 - (performance.now() - started)));
  }
  for (const type of ['scroll','resize','hashchange']) window.addEventListener(type, schedule, {passive:true});
  main.addEventListener('toggle', schedule, true);
  document.querySelector('#gr-panel')?.addEventListener('close',schedule);
  document.addEventListener('visibilitychange', () => { started = performance.now(); schedule(); });
  window.addEventListener('pagehide', () => clearTimeout(timer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) { previous = undefined; started = performance.now(); schedule(); }
  });
  schedule();
};

;
/* Keep existing links intact, including the guide's own share targets. */
window.guideBookmarks = function ({main, toggle, has, sectionTitle, en}) {
  const buttons = new Map();
  const labels = en
    ? {page:'this page', section:'this section', paragraph:'this paragraph'}
    : {page:'本页', section:'本节', paragraph:'本段'};
  const headingSelector = 'h2,h3,h4,h5,h6';
  const pageSelector = '.pw-share-page,.kt-share-page,.jd-share-page,.dw-share-page,.et-share-page';
  const actionSelector = '.pw-share-section,.pw-share-paragraph,.kt-share-anchor,.jd-share-anchor,.dw-share-anchor,.et-share-section,.et-share-paragraph';
  function update(button) {
    const {id, kind} = button.dataset;
    const saved = !!has(id);
    const label = en ? (saved ? 'Remove bookmark for ' : 'Bookmark ') + labels[kind]
                     : (saved ? '取消收藏' : '收藏') + labels[kind];
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(saved));
  }
  function add(share, id, kind, title, host) {
    if ((!share && !host) || buttons.has(id) || (id && !main.contains(document.getElementById(id)))) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gr-control gr-bookmark';
    b.dataset.id = id;
    b.dataset.kind = kind;
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"><path d="M6 3.5h12a1 1 0 0 1 1 1v16.8l-7-4.7-7 4.7V4.5a1 1 0 0 1 1-1z"/></svg>';
    b.addEventListener('click', e => {
      e.stopPropagation();
      toggle({id, title, kind});
      update(b);
    });
    buttons.set(id, b);
    if (share) share.after(b);
    else { host.classList.add('gr-local-target'); host.append(b); }
  }
  add(main.querySelector(pageSelector) || document.querySelector('.kt-publication-footer-links .kt-share-page'), '', 'page', '', main.querySelector('#title-block-header .quarto-title,.kt-page-breadcrumb,.etheria-hub-breadcrumb,h1'));

  // Killigan can address a paragraph via a standalone marker in the previous block.
  const markers = new Map();
  if (main.querySelector('.kt-share-anchor')) {
    let last;
    for (const el of main.querySelectorAll('p,h2,h3,h4,h5,h6,ul,ol,table,figure,pre,blockquote')) {
      if (el.closest('nav,header,aside,form,dialog,footer,.footnotes,.kt-story-map,#kt-discussion-hub,summary')) continue;
      const a = el.matches('p') && el.querySelector(':scope > a[id]:not([href]):last-of-type');
      if (a && !el.textContent.trim()) { last = a.id; continue; }
      if (el.matches('p')) markers.set(el, el.id || a?.id || last);
      last = undefined;
    }
  }
  // Older pages do not have stable share targets for every paragraph.
  // A changed paragraph should fail closed rather than open unrelated prose.
  function localId(p, section) {
    const text = p.textContent.replace(/\s+/g,'');
    let hash = 2166136261;
    for (const ch of window.guideAddress9.seed(section?.id || '') + '/' + text) hash = Math.imul(hash ^ ch.codePointAt(0),16777619);
    const base = 'gr-p-' + (hash >>> 0).toString(36);
    let id = base, n = 1;
    while (document.getElementById(id)) id = base + '-' + ++n;
    p.id = id;
    return id;
  }
  const counts = new Map();
  const exclude = 'nav:not(.journey-stage-picker),aside,header,footer,dialog,form,details:not(.kt-read-more,.journey-stage-group),.tab-pane,.footnotes,[hidden]:not(.journey-stage-panel),[aria-hidden=true],[inert],[id$="-public-discussion"],[id$="-discussion-hub"],[data-spoiler],.spoiler,[data-tier],#gallery-trigger-index,.kt-story-map,.dw-entry,.etheria-inline-links';
  for (const host of main.querySelectorAll('section[id] > :is(h2,h3,h4,h5,h6,p),:scope > p,section > div[id]:not([class]) > p:only-child,section.kt-ordinary-page > p')) {
    if (host.closest(exclude)) continue;
    const share = host.querySelector(':scope > :is(' + actionSelector + ')');
    const section = host.closest('section[id]');
    if (host.matches(headingSelector)) {
      if (section) add(share, section.id, 'section', sectionTitle(host), host);
      continue;
    }
    if (!host.textContent.trim() || host.querySelector('img,video,iframe,form,button:not([class*="-share"]),input,select,details,[hidden],.spoiler')) continue;
    const id = host.id || markers.get(host) || host.querySelector(':scope > span[id^="mem-"]')?.id ||
      (host.matches('section > div[id]:not([class]) > p:only-child') && host.parentElement.id) ||
      localId(host, section);
    // Store a heading and paragraph number, never an extract of the paragraph.
    const number = (counts.get(section) || 0) + 1;
    counts.set(section, number);
    const h = section?.querySelector(':scope > :is(h2,h3,h4,h5,h6)');
    const title = [h && sectionTitle(h), en ? 'Paragraph ' + number : '第 ' + number + ' 段'].filter(Boolean).join(' · ');
    add(share, id, 'paragraph', title, host);
  }
  function refresh() { buttons.forEach(update); }
  refresh();
  return refresh;
};

;
(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const en = location.pathname.startsWith('/en/');
  const prefix = en ? '/en/' : '/';
  const lang = en ? 'en' : 'zh';
  const path = location.pathname === prefix + 'guide/' ? prefix + 'guide/index.html' : location.pathname;
  const home = path === prefix || path === prefix + 'index.html';
  const isGuide = p => typeof p === 'string' && p.startsWith(prefix) &&
    /^(?:(?:guide|mechanics|collectibles|background|extras|versions|reference)\/[a-z0-9_-]+|equipment|exploration|gm-differences|journey|memories|quests|help)\.html$/i.test(p.slice(prefix.length));
  if (!['pw','kt','dw','et','jd'].includes(site) || !(home || isGuide(path))) return;
  const t = (zh,english) => en ? english : zh;
  const key = 'carambi.read.v1.' + site + '.' + lang;
  const pick = key + '.target';
  const pause = 'carambi.read.v1.' + site + '.paused';
  const same = (a,b) => a.path === b.path && a.id === b.id;
  const valid = r => r && isGuide(r.path) && typeof r.id === 'string' && r.id.length < 500 &&
    typeof r.page === 'string' && typeof r.title === 'string' && ['page','section','paragraph'].includes(r.kind) &&
    Number.isFinite(r.time) && Math.abs(r.time)<8e15;
  // Read the latest value on each change, including after a browser Back navigation.
  const memory = new Map();
  function get(k) {
    if (memory.has(k)) return memory.get(k);
    try { return localStorage.getItem(k); } catch { return null; }
  }
  function put(k,v) {
    try { localStorage.setItem(k,v); memory.delete(k); }
    catch { memory.set(k,v); }
  }
  // Resolve registered renames in memory. Do not rewrite storage on page load.
  function resolveRow(row) {
    if(row.kind!=='section')return row;
    const changes=window.guideAddress9?.moves[row.path];
    if(!changes || !Object.hasOwn(changes,row.id))return row;
    return {...row,id:changes[row.id]};
  }
  function items(type) {
    try {
      const list = JSON.parse(get(key+'.'+type));
      if (Array.isArray(list)){
        const seen=new Set();
        return list.filter(valid).map(resolveRow).filter(r=>{
          const k=r.path+'#'+r.id;
          if(seen.has(k))return false;
          seen.add(k);return true;
        });
      }
    } catch {}
    return [];
  }
  const paused = () => get(pause) === 'yes';
  function sectionTitle(heading) {
    if (!heading) return '';
    const copy = heading.cloneNode(true);
    copy.querySelectorAll('button,script,style,svg,[aria-hidden=true],.visually-hidden,.gr-control,.anchorjs-link,.header-anchor,[hidden],.anchor-section,details').forEach(n=>n.remove());
    return copy.textContent.replace(/\s+/g,' ').trim().slice(0,110);
  }
  function el(tag,cls,label) {
    const n = document.createElement(tag);
    n.className = cls;
    if (label != null) n.textContent = label;
    return n;
  }
  const glyph = {
    download:'M12 3v12m-5-5 5 5 5-5 M4 16v4h16v-4',
    upload:'M12 15V3M7 8l5-5 5 5 M4 16v4h16v-4',
    shelf:'M4 4.5a1 1 0 0 1 1-1h4v17H5a1 1 0 0 1-1-1z M9 6h4v14.5H9 M14 5l4-1 3.5 15.5-4 1z M4 8h5',
    clock:'M3 11a9 9 0 1 1 2 7M3 5v6h5 M12 7v5l3.5 2',
    mark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z',
    open:'M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
    arrow:'M4 12h16m-6-6 6 6-6 6', close:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6'
  };
  function icon(name) {
    const n = document.createElementNS('http://www.w3.org/2000/svg','svg');
    n.setAttribute('viewBox','0 0 24 24'); n.setAttribute('aria-hidden','true');
    const p = document.createElementNS(n.namespaceURI,'path');
    p.setAttribute('d',glyph[name]); n.append(p); return n;
  }
  function button(cls,label,handler) {
    const b = el('button',cls); b.type='button'; b.setAttribute('aria-label',label); b.title=label;
    b.addEventListener('click',handler); return b;
  }
  function when(time) {
    const now=new Date(), date=new Date(time), stamp=date.toTimeString().slice(0,5);
    const yesterday=new Date(now); yesterday.setDate(now.getDate()-1);
    if (now-time<60000 && now>=time) return t('刚刚','Just now');
    if (now.toDateString()===date.toDateString()) return t('今天 ','Today ')+stamp;
    if (yesterday.toDateString()===date.toDateString()) return t('昨天 ','Yesterday ')+stamp;
    return date.toLocaleDateString(en?'en-US':'zh-CN',{month:'short',day:'numeric',...(date.getFullYear()!==now.getFullYear()?{year:'numeric'}:{})});
  }
  function init() {
    const main = document.querySelector('main#quarto-document-content');
    if (!main || document.querySelector('.gr-launch')) return;
    document.body.dataset.grSite=site;
    const page=sectionTitle(main.querySelector('h1.title') || main.querySelector('h1')) || document.title.split(' – ')[0];
    const label=t('阅读与收藏','Reading & bookmarks');
    const historyLabel=t('最近阅读','Recent');
    const savedLabel=t('我的收藏','Bookmarks');
    const resumeLabel=t('继续阅读','Continue reading');
    let holdPosition=false;
    const resumeTracking=()=>{holdPosition=false;};
    addEventListener('wheel',e=>{if(!drawer.open && e.deltaY)resumeTracking();},{passive:true});
    addEventListener('touchmove',()=>{if(!drawer.open)resumeTracking();},{passive:true});
    addEventListener('keydown',e=>{if(!drawer.open&&['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))resumeTracking();});
    addEventListener('hashchange',resumeTracking);
    let refresh=()=>{}, mode='recent', timer, resume;
    const drawer=el('dialog','gr-panel'); drawer.id='gr-panel'; drawer.setAttribute('aria-labelledby','gr-name');
    const top=el('div','gr-top'), title=el('div','gr-name',label);
    title.id='gr-name'; title.setAttribute('role','heading'); title.setAttribute('aria-level','2');
    const close=button('gr-icon',t('关闭','Close'),()=>drawer.close()); close.append(icon('close'));
    top.append(icon('shelf'),title,close);
    const tabs=el('div','gr-tabs'), list=el('div','gr-list'), foot=el('div','gr-foot');
    const tabMap={};
    for (const [tab,name] of [['recent',historyLabel],['saved',savedLabel]]) {
      const b=button('gr-tab',name,()=>{ mode=tab; render(); list.scrollTop=0; });
      b.append(icon(tab==='recent'?'clock':'mark'),el('span','',name),el('span','gr-count'));
      tabMap[tab]=b; tabs.append(b);
    }
    const note=el('span','gr-note'), auto=el('input','gr-auto'); auto.type='checkbox';
    const autoLabel=el('label','gr-switch'); autoLabel.append(auto,document.createTextNode(t('记录阅读位置','Remember position')));
    auto.addEventListener('change',()=>{put(pause,auto.checked?'no':'yes'); sync();});
    const message=el('div','gr-feedback'); message.setAttribute('role','status');
    foot.append(note,autoLabel); drawer.append(top,tabs,list,message,foot);
    const toast=el('div','gr-toast');toast.setAttribute('role','status');
    const launch=button('gr-launch gr-control',label,()=>{
      mode=items('recent').length || !items('saved').length?'recent':'saved';
      sync(); render(); list.scrollTop=0; message.textContent='';
      drawer.showModal();
    });
    launch.append(icon('shelf'),el('span','gr-caption',t('阅读与收藏','Library')));
    launch.setAttribute('aria-haspopup','dialog');launch.setAttribute('aria-controls',drawer.id);
    const tools=document.querySelector('#quarto-header .quarto-navbar-tools, .navbar .quarto-navbar-tools');
    if (tools) tools.prepend(launch);
    else { launch.classList.add('gr-alt'); main.prepend(launch); }
    document.body.append(drawer,toast);
    drawer.addEventListener('click',e=>{
      if (e.target!==drawer) return;
      const r=drawer.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close();
    });
    function notice(text) {
      clearTimeout(timer);
      const node=drawer.open?message:toast;
      toast.replaceChildren(); message.replaceChildren();
      node.append(icon('check'),document.createTextNode(text));
      timer=setTimeout(()=>node.replaceChildren(),2200);
    }
    function store(type,rows) {
      put(key+'.'+type,JSON.stringify(rows));
      sync();
    }
    function save({id='',title=''}) {
      if (holdPosition || home || paused() || drawer.open || document.hidden) return false;
      const row={page,path,id,title,kind:id?'section':'page',time:Date.now()};
      if (!valid(row)) return;
      const current=items('recent');
      if(current[0] && same(current[0],row) && row.time-current[0].time<25000) return;
      store('recent',[row,...current.filter(r=>!same(r,row))].slice(0,12));
    }
    const savedIds=()=>new Set(items('saved').filter(r=>r.path===path).map(r=>r.id));
    let ids=savedIds();
    const has=id=>ids.has(id);
    function toggle({id,title,kind}) {
      const row={page,path,id,title,kind,time:Date.now()};
      if(!valid(row))return;
      const all=items('saved'), added=!all.some(r=>same(r,row));
      store('saved',added?[row,...all]:all.filter(r=>!same(r,row)));
      notice(memory.size?t('无法保存到浏览器，仅本页有效','Storage unavailable · this page only'):added?t('已加入收藏','Bookmark added'):t('已取消收藏','Bookmark removed'));
    }
    function link(r,cls) {
      const a=el('a',cls); a.href=r.path+(r.id?'#'+encodeURIComponent(r.id):'');
      a.addEventListener('click',e=>{
        if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
        if (drawer.open)drawer.close();
        if(path===r.path){
          if (!r.id){e.preventDefault(); history.pushState(null,'',location.pathname); window.scrollTo(0,0);}
          else {
            const target=document.getElementById(r.id);
            if(!target){ e.preventDefault(); notice(t('原位置已变更，请从本页目录查找','Location changed. Check the contents.')); }
            else requestAnimationFrame(()=>{
              if(target.getClientRects().length)target.scrollIntoView({block:'start'});
              if(decodeURIComponent(location.hash.slice(1))===r.id)window.guideLand9?.();
            });
          }
        } else {
          try{sessionStorage.setItem(pick,JSON.stringify({...r,time:Date.now()}));}catch{}
        }
      });
      return a;
    }
    // Only transfer this guide and language. Keep reader preferences and all
    // other browser data (including game progress and drafts) out of the file.
    function installManager() {
      const [name,edition]={
        pw:['Password','b0.85'], kt:['Killigan’s Treasure','Public v0.58c'],
        dw:['Demons Within','Public 15.0'], jd:['兽劳动','1.3.1'],
        et:['Etheria',en?'Official FINAL':'全汉化版']
      }[site];
      const scope=name+' · '+edition+' · '+t('中文','English');
      const format='carambi-guide-reading', version=1, maxSize=4*1024*1024;
      const names={recent:historyLabel,saved:savedLabel};
      const fields=['recent','saved'];
      const dataKey=f=>key+'.'+f;
      const snapshot=()=>({recent:items('recent'),saved:items('saved')});
      const identity=r=>r.path+'#'+r.id;
      const clean=r=>({page:r.page,path:r.path,id:r.id,title:r.title,kind:r.kind,time:r.time});
      const compact=(rows,f)=>{
        const seen=new Set(), result=[];
        for(const r of [...rows].sort((a,b)=>b.time-a.time)){
          if(seen.has(identity(r)))continue;
          seen.add(identity(r));result.push(clean(r));
          if(f==='recent' && result.length===12)break;
        }
        return result;
      };
      const allowed={"pw": ["collectibles/compendium", "collectibles/gallery", "collectibles/medals", "extras/easter-eggs", "guide/faq", "guide/password-hints", "guide/path-system", "guide/route-overview", "mechanics/affection-differences", "mechanics/affection", "mechanics/medal-persistence", "mechanics/password-checks", "versions/b085-changes", "versions/legacy-mechanics", "versions/legacy-passwords", "versions/legacy-routes"], "kt": ["collectibles/codex", "collectibles/dressing-room", "collectibles/equipment", "collectibles/memories", "guide/aris", "guide/blueleaf-grove", "guide/crystal-plains-shieldfall", "guide/redroot", "guide/spiceport", "help", "reference/combat", "reference/personality", "reference/relationships"], "dw": ["collectibles/cg", "collectibles/memorium", "guide/choices", "guide/faq", "reference/interventions"], "et": ["equipment", "exploration", "gm-differences", "journey", "memories", "quests"], "jd": ["background/characters", "background/construction", "collectibles/achievements", "collectibles/gallery", "collectibles/timeline-completion", "guide/d1", "guide/d10-lunch", "guide/d10", "guide/d11-lunch", "guide/d11", "guide/d12-lunch", "guide/d12", "guide/d13-lunch", "guide/d13", "guide/d14", "guide/d15-lunch", "guide/d15", "guide/d16-lunch", "guide/d16", "guide/d17", "guide/d18", "guide/d19", "guide/d2-lunch", "guide/d2", "guide/d20-lunch", "guide/d20", "guide/d21", "guide/d22", "guide/d23", "guide/d24-lunch", "guide/d24", "guide/d25", "guide/d26-lunch", "guide/d26", "guide/d27-lunch", "guide/d27", "guide/d28", "guide/d29-lunch", "guide/d29", "guide/d3-lunch", "guide/d3", "guide/d30-lunch", "guide/d30", "guide/d31", "guide/d32-lunch", "guide/d32", "guide/d33", "guide/d34", "guide/d35", "guide/d4-lunch", "guide/d4", "guide/d5-lunch", "guide/d5", "guide/d6", "guide/d7", "guide/d8-lunch", "guide/d8", "guide/d9-lunch", "guide/d9", "guide/endings", "guide/index", "guide/lunch-calendar", "guide/minigame", "guide/side-stories", "mechanics/gp", "mechanics/timeline"]}[site];
      function supported(r,f) {
        return valid(r) && allowed.includes(r.path.slice(prefix.length,-5)) &&
          !(site==='et' && en && r.path.endsWith('/gm-differences.html')) &&
          (r.kind==='page')===(r.id==='') && (f==='saved'||r.kind!=='paragraph') &&
          r.page.length>0 && r.page.length<=200 && r.title.length<=200 &&
          Number.isSafeInteger(r.time) && r.time>0 &&
          !/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(r.page+r.title+r.id) &&
          !/^(?:discussion-search=|(?:pw|kt|dw|jd|et|etheria)-(?:comment-|public-discussion|feedback|discussion-))/i.test(r.id);
      }
      const wrong=t('请选择这里导出的阅读备份（.json）。游戏存档和补收清单不能导入。','Choose a reading backup (.json) exported here. Game saves and checklists are not supported.');
      const invalid=t('备份内容不完整或包含无效位置，未更改本机记录。','This backup is incomplete or contains invalid locations. No changes made.');
      const changed=t('记录已在其他页面更新，请重新检查。','Records changed on another page. Please review them again.');
      const storageError=t('浏览器无法保存，请检查可用空间或存储权限。','Could not save. Check storage permissions and available space.');
      const sizeError=t('备份不能超过 4 MB。','Backups must be 4 MB or smaller.');
      function parseBackup(data) {
        if(data?.format!==format)throw Error(wrong);
        if(data.version!==version)throw Error(t('暂不支持这种备份格式版本。','Unsupported backup format version.'));
        if(data.site!==site || data.lang!==lang || data.edition!==edition)
          throw Error(t('站点、版本或语言不一致。这里只能导入','Different site, edition or language. Only accepts ')+scope+t(' 的备份。',' backups.'));
        if(!Array.isArray(data.saved) || !Number.isFinite(Date.parse(data.exportedAt)))throw Error(invalid);
        const result={};
        for(const f of fields) {
          if(f==='recent' && !Object.hasOwn(data,f))continue;
          const rows=data[f];
          if(!Array.isArray(rows)||rows.some(r=>!supported(r,f)))throw Error(invalid);
          result[f]=compact(rows.map(resolveRow),f);
        }
        if(!result.saved.length && !result.recent?.length)throw Error(t('备份中没有阅读记录或收藏。','This backup is empty.'));
        return result;
      }
      const manageLabel=t('管理','Manage'), backLabel=t('返回','Back');
      const pane=el('section','gr-manager'); pane.hidden=true;
      const undoBox=el('div','gr-report');
      const status=el('div','gr-report'); status.setAttribute('role','status');
      const body=el('div','gr-options');
      const manage=button('gr-manage',manageLabel,()=>setMode(pane.hidden));
      const input=el('input','gr-file');input.type='file';input.accept='.json,application/json';input.hidden=true;
      manage.textContent=manageLabel;
      top.insertBefore(manage,close);
      pane.append(el('div','gr-scope',scope),status,undoBox,body,input);
      drawer.append(pane);
      let revision=0, undo=null, onlySaved=false;
      function setMode(show) {
        ++revision;
        drawer.classList.toggle('gr-managing',show);
        message.replaceChildren(); undoBox.replaceChildren(); status.replaceChildren();body.replaceChildren();
        pane.hidden=!show;
        title.textContent=show?t('管理记录','Manage data'):label;
        manage.title=manage.textContent=show?backLabel:manageLabel;
        manage.setAttribute('aria-label',manage.title);
        if(show)overview();else {undo=null;sync();}
      }
      drawer.addEventListener('close',()=>{if(!pane.hidden)setMode(false);});
      window.addEventListener('storage',event=>{
        if(!pane.hidden&&(!event.key||fields.some(f=>event.key===dataKey(f)))) {
          undo=null;overview();report(changed,true);
        }
      });
      function report(text,error=false) {
        status.classList.toggle('gr-problem',error);
        status.replaceChildren(document.createTextNode(text));
        pane.scrollTop=0;
      }
      function action(cls,text,onClick,glyphName) {
        const b=button('gr-action '+cls,text,onClick);
        if(glyphName)b.append(icon(glyphName));
        b.append(document.createTextNode(text));return b;
      }
      function start() {
        ++revision;
        body.replaceChildren();undoBox.replaceChildren();status.replaceChildren();pane.scrollTop=0;
      }
      function controls(accept,caption,warn=false) {
        const row=el('div','gr-actions');
        const cancel=action('gr-cancel',t('取消','Cancel'),()=>{overview();manage.focus();});
        const ok=action('gr-apply '+(warn?'gr-danger':'gr-primary'),caption,accept);
        row.append(cancel,ok);body.append(row);cancel.focus({preventScroll:true});
        return ok;
      }
      function exportFile() {
        const data=snapshot();
        if(onlySaved)delete data.recent;
        const backup={format,version,site,lang,edition,exportedAt:new Date().toISOString()};
        for(const f of Object.keys(data))backup[f]=data[f].map(clean);
        try {parseBackup(backup);}catch(err){report(err.message,true);return;}
        const blob=new Blob([JSON.stringify(backup)],{type:'application/json'});
        if(blob.size>maxSize){report(sizeError,true);return;}
        const link=el('a',''); link.href=URL.createObjectURL(blob);
        link.download='carambi-'+site+'-'+lang+'-'+(onlySaved?'bookmarks':'reading')+'-'+backup.exportedAt.slice(0,10)+'.json';
        link.hidden=true;pane.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        report(t('已请求下载，请在浏览器下载列表中查看。','Download requested. Check your browser’s downloads.'));
      }
      function overview() {
        start();
        const before=snapshot();
        const counts=el('div','gr-totals');
        for(const f of fields) {
          const cell=el('div','gr-total');
          cell.append(icon(f==='recent'?'clock':'mark'),el('span','',names[f]),el('strong','',before[f].length));counts.append(cell);
        }
        const transfer=el('div','gr-actions');
        const out=action('gr-export gr-primary',t('导出备份','Export backup'),exportFile,'download');
        const incoming=action('gr-import',t('导入备份','Import backup'),()=>{input.value='';input.click();},'upload');
        transfer.append(out,incoming);
        const option=el('label','gr-choice'), check=el('input','gr-only');check.type='checkbox';
        onlySaved=onlySaved && !!before.saved.length;
        check.checked=onlySaved;
        check.disabled=!before.saved.length;
        out.disabled=!before.saved.length&& !before.recent.length;
        check.onchange=()=>{onlySaved=check.checked;};
        option.append(check,document.createTextNode(t('只导出收藏，不含阅读历史','Export bookmarks only')));
        body.append(counts,transfer,option,el('p','gr-info',t('换设备时，在同一攻略的相同语言版导入 JSON 备份。文件只在本机读取。','To switch devices, import the JSON backup in the same guide and language. Files stay on this device.')));
        const clearGroup=el('div','gr-clear-group');
        for(const f of [...fields,'both']) {
          const all=f==='both';
          const caption={recent:t('清空最近阅读','Clear recent history'),saved:t('清空收藏','Clear bookmarks'),both:t('清空两项','Clear both')}[f];
          const clear=action('gr-clear gr-clear-'+f,caption,()=>{
            start();
            const next=all?{recent:[],saved:[]}:{[f]:[]};
            const count=Object.keys(next).reduce((n,type)=>n+before[type].length,0);
            body.append(el('strong','gr-question',caption+t('？','?')),
              el('p','gr-info',t('将从此浏览器移除 '+count+' 条记录。','This removes '+count+' entries from this browser. ')+
                (all?t('仅影响上方版本的阅读历史和收藏。','Only this edition’s reading history and bookmarks are affected.'):
                 f==='recent'?t('收藏会保留。','Bookmarks will stay.'):t('最近阅读会保留。','Recent history will stay.'))));
            controls(()=>apply(before,next,t('已清空所选记录','Selected entries cleared')),t('确认清空','Confirm clear'),true);
          });
          clear.disabled=all?!before.saved.length||!before.recent.length:!before[f].length;
          if(!all||!clear.disabled)clearGroup.append(clear);
        }
        body.append(clearGroup);
        if(undo) {
          const box=el('div','gr-revert');
          box.append(el('span','',undo.text),action('gr-undo',t('撤销','Undo'),()=>apply(undo.after,undo.before,t('已撤销','Undone'),true)));
          undoBox.replaceChildren(box,el('small','',t('离开管理或再次修改前可撤销。','Undo before leaving or making another change.')));
        }
      }
      // Check the preview snapshot immediately before writing. If a later key
      // hits the quota, restore earlier keys using the exact original strings.
      function apply(before,patch,text,revert=false) {
        const targets=Object.keys(patch);
        const original={}, written=[];
        let problem=storageError;
        try {
          for(const f of targets) {
            const k=dataKey(f);
            if(memory.has(k))throw Error();
            original[k]=localStorage.getItem(k);
            const raw=JSON.parse(original[k]??'[]');
            if(!Array.isArray(raw)||raw.some(r=>!valid(r))){problem=invalid;throw Error();}
            if(JSON.stringify(raw)!==JSON.stringify(before[f])){problem=changed;throw Error();}
          }
          const changes=targets.map(f=>[dataKey(f),JSON.stringify(patch[f])]);
          changes.sort(([a,x],[b,y])=>(x.length-(original[a]?.length||0))-(y.length-(original[b]?.length||0)));
          for(const [k,value] of changes) {
            if(value===original[k])continue;
            localStorage.setItem(k,value);written.push(k);
          }
        } catch {
          try {
            for(const k of written.reverse()){
              if(original[k]===null)localStorage.removeItem(k);
              else localStorage.setItem(k,original[k]);
            }
          }catch{problem=t('部分更改未能回退，请重新核对本机记录。','Could not roll back all changes. Check local records.');}
          overview();report(problem,true);return;
        }
        if(Object.hasOwn(patch,'recent'))holdPosition=true;
        undo=revert?null:{text,after:patch,before:Object.fromEntries(targets.map(f=>[f,before[f]]))};
        sync();overview();
        if(revert)report(text);
        (undoBox.querySelector('button')||manage).focus({preventScroll:true});
      }
      function preview(data) {
        start();
        const before=snapshot();
        const summary=el('div','gr-preview');
        const select=el('label','gr-choice'), replace=el('input','gr-replace'); replace.type='checkbox';
        select.append(replace,document.createTextNode(data.recent?t('用备份替换这两项','Replace both lists'):t('用备份替换收藏','Replace bookmarks')));
        const hint=el('p','gr-info');
        body.append(el('strong','gr-question',t('确认导入内容','Review import')),summary,select,hint);
        let patch;
        const ok=controls(()=>apply(before,patch,t('备份已导入','Backup imported')),t('合并导入','Merge'));
        const update=()=>{
          summary.replaceChildren();patch={};
          for(const f of Object.keys(data)){
            const next=replace.checked?data[f]:compact([...before[f],...data[f]],f);
            const counts=el('div','gr-preview-line');
            counts.append(el('span','',names[f]),el('strong','',before[f].length+' → '+next.length));
            const keys=new Set(next.map(identity));
            const removed=before[f].filter(r=>!keys.has(identity(r))).length;
            if(removed)counts.append(el('small','',t('移除 '+removed+' 条',removed+' removed')));
            summary.append(counts);patch[f]=next;
          }
          const identical=Object.keys(patch).every(f=>JSON.stringify(before[f].map(clean))===JSON.stringify(patch[f]));
          ok.disabled=identical;
          ok.classList.toggle('gr-danger',replace.checked);
          ok.textContent=ok.title=identical?t('无变化','No changes'):replace.checked?t('确认替换','Replace'):t('合并导入','Merge');
          ok.setAttribute('aria-label',ok.title);
          hint.textContent=(replace.checked?t('本机未出现在备份中的记录将被移除。','Entries missing from the backup will be removed. '):t('按位置去重，保留较新的记录。','Duplicates keep the newer entry. '))+
            (data.recent?t('最近阅读保留最新 12 条。','Only the 12 latest locations are kept.'):t('此备份只含收藏，最近阅读不变。','Bookmarks only. Recent history stays unchanged.'));
        };
        replace.onchange=update;update();
      }
      input.addEventListener('change',async()=>{
        const file=input.files?.[0];input.value='';
        if(!file)return;
        const token=++revision;
        if(!/\.json$/i.test(file.name))return report(wrong,true);
        if(file.size>maxSize)return report(sizeError,true);
        let data;
        try{data=JSON.parse(await file.text());}catch{if(token===revision)report(wrong,true);return;}
        if(token!==revision||!drawer.open||pane.hidden)return;
        try{preview(parseBackup(data));}catch(err){report(err.message,true);}
      });
    }
    installManager();
    function render() {
      for(const [tab,b] of Object.entries(tabMap)){
        b.setAttribute('aria-pressed',String(tab===mode));
        b.lastChild.textContent=items(tab).length;
      }
      const rows=items(mode);
      list.replaceChildren();
      if(!rows.length){
        const blank=el('div','gr-blank');
        blank.append(icon(mode==='saved'?'mark':'open'),el('strong','',mode==='saved'?t('还没有收藏','No bookmarks yet'):paused()?t('已暂停记录','Reading history paused'):t('还没有阅读记录','No recent pages')),
          el('span','',mode==='saved'?t('点攻略标题或段落旁的书签，就能在这里找到它。','Use the bookmark next to a title or paragraph to save it here.'):paused()?t('开启后，下次可以从上次读到的小节继续。','Turn it on to pick up where you left off.'):t('在攻略里停留片刻，这里会记住最近读过的 12 个位置。','Read a guide for a moment to save up to 12 recent locations.')));
        list.append(blank);
      }
      rows.forEach((r,i)=>{
        const row=el('div','gr-row'), a=link(r,'gr-go'), meta=el('span','gr-meta');
        const kind={page:t('整页','Page'),section:t('小节','Section'),paragraph:t('段落','Paragraph')}[r.kind];
        if(mode==='saved'||!i)meta.append(el('span','gr-kicker',mode==='saved'?kind:resumeLabel));
        meta.append(el('span','gr-when',when(r.time)));
        a.append(meta,el('strong','gr-row-title',r.page));
        if(r.title && r.title!==r.page)a.append(el('span','gr-sub',r.title));
        const action=mode==='saved'?t('取消收藏','Remove bookmark'):t('移除记录','Remove from recent');
        const del=button('gr-icon gr-remove',action+' · '+r.page+' '+r.title,()=>{
          const next=items(mode).filter(other=>!same(other,r));
          if(mode==='recent')holdPosition=true;
          store(mode,next);
          const left=list.querySelectorAll('.gr-remove');
          (left[Math.min(i,left.length-1)]||tabMap[mode]).focus({preventScroll:true});
          notice(mode==='saved'?t('已取消收藏','Bookmark removed'):t('已移除记录','Removed from history'));
        });
        del.append(icon(mode==='saved'?'mark':'close'));
        row.append(a,del);list.append(row);
      });
      auto.checked=!paused();
      note.textContent=memory.size?t('无法保存在本机，仅本页有效','Storage unavailable · this page only'):t('仅保存在此浏览器','Saved in this browser only');
    }
    function homeCard(){
      const r=items('recent')[0];
      resume?.remove(); resume=null;
      if (!r||paused())return;
      const target=main.querySelector({pw:'.journey-intro h2',kt:'.kt-home-page > h1',dw:'#title-block-header',jd:'.hero-actions',et:'.section-menu'}[site]);
      resume=link(r,'gr-resume gr-control');
      const text=el('span','gr-copy'), head=el('span','gr-label');
      head.append(icon('open'),document.createTextNode(resumeLabel),el('span','gr-date',when(r.time)));
      text.append(head,el('strong','gr-place',[r.page,r.title!==r.page?r.title:''].filter(Boolean).join(' · ')));
      resume.append(text,icon('arrow'));
      if(!target) main.prepend(resume);
      else if(site==='et')target.before(resume);
      else target.after(resume);
    }
    function sync() {
      if(home)homeCard();
      if(drawer.open)render();
      ids=savedIds();
      refresh();
    }
    addEventListener('pageshow',sync);
    addEventListener('storage',e=>{if(!e.key||e.key.startsWith(key)||e.key===pause)sync();});
    if(home){homeCard();return;}
    refresh=window.guideBookmarks?.({main,toggle,has,sectionTitle,en}) || refresh;
    let restore=null;
    try{
      const pending=JSON.parse(sessionStorage.getItem(pick));
      sessionStorage.removeItem(pick);
      if(valid(pending) && pending.path===path && Date.now()-pending.time<60000 && decodeURIComponent(location.hash.slice(1))===resolveRow(pending).id)restore=resolveRow(pending);
    }catch{}
    if(restore?.id && !document.getElementById(restore.id))notice(t('原位置已变更，已打开对应攻略','Location changed. Opened the guide instead.'));
    if(restore?.id)window.guideLand9?.();
    window.guideTrack?.({main,save,restore,sectionTitle});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0),{once:true});
  else setTimeout(init,0);
})();
