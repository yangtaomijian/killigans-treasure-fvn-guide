(() => {
  'use strict';

  // Classify the destination, never the translated label or the snippet.
  function classify(path) {
    if (/^(?:versions\/|(?:updates|gm-differences)\.html$)/.test(path)) return 'updates';
    if (/^(?:save-check(?:\/|$)|discussions\.html$)/.test(path)) return 'tools';
    if (/^(?:mechanics|reference|background)\//.test(path)) return 'reference';
    if (/^(?:collectibles\/|extras\/easter-eggs\.html$|(?:equipment|memories)\.html$)/.test(path)) return 'collection';
    return 'guide';
  }

  const broadTimeline = (site,query) => site === 'jd' && /^(?:[时時][间間][线線綫缐]|timeline)$/.test(
    String(query || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ''));
  window.rank16 = (site, query, rows) => {
    const q = String(query || '').normalize('NFKC').trim().toLowerCase();
    // Restrict the overview preference to a bare topic. Questions such as
    // “时间线在哪里” already have a more specific unlock target.
    const timeline = broadTimeline(site,q);
    const version = /版本|更新|[旧舊]版|改[动動]|[变變]化|[历歷]史|version|update|change|legacy|archive|patch|\d+\.\d+/.test(q);
    const gallery = /[画畫]廊|[图圖][库庫]|[场場]景|回[忆憶]|cg|gall?ery|memor(?:y|ies)|scene/.test(q);

    return rows.map((row, order) => {
      let path = '', anchor = '';
      try {
        const url = new URL(row.href, 'https://guide.invalid/');
        path = url.pathname.replace(/^\/(?:en\/)?/, '');
        anchor = url.hash;
      } catch { /* Keep unknown destinations in the original result set. */ }
      const category = classify(path);
      // The existing search knows names, aliases and individual section links.
      // Protect its top match except for a generic timeline or a stray changelog.
      const protect = order === 0 && !timeline && path !== 'updates.html';
      let priority = 0;
      if (timeline && !anchor && path === 'mechanics/timeline.html') priority = -2;
      else if (timeline && !anchor && path === 'collectibles/timeline-completion.html') priority = -1;
      else if (timeline && path === 'collectibles/achievements.html') priority = 1;
      else if (timeline && /^guide\/d\d+/.test(path)) {
        // Day routes share a relevance tier on a generic timeline request.
        const day = Number(path.match(/^guide\/d(\d+)/)[1]);
        priority = (day * 2 + Number(path.includes('-lunch'))) / 1000;
      }
      else if (q && !protect && !version && category === 'updates') priority = 2;
      else if (q && !protect && !gallery && /^(?:collectibles\/)?(?:gallery|memories|cg)\.html$/.test(path)) priority = 1;
      return { result: { ...row, category }, priority, order };
    }).sort((a, b) => a.priority - b.priority || a.order - b.order)
      .map(item => item.result);
  };
  window.rank16.broadTimeline = broadTimeline;
})();

(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const en = document.documentElement.lang.startsWith('en');
  const labels = en ? {all:'All',guide:'Guide',collection:'Collection',reference:'Reference',tools:'Tools',updates:'Versions & updates'}
    : {all:'全部',guide:'攻略',collection:'收集',reference:'资料',tools:'工具',updates:'版本与更新'};
  function name(item) {
    const label = item.section || item.title || '';
    // The KT equipment index also includes stats and region in its headings.
    return site === 'kt' ? label.match(/^Equipment · ([^·]+)/)?.[1]?.trim() || label : label;
  }
  const batch = 12;
  const nextLabel = remaining => en
    ? 'Show '+Math.min(batch,remaining)+' more ('+remaining+' left)'
    : '再显示 '+Math.min(batch,remaining)+' 处（剩余 '+remaining+' 处）';
  const pageLabel = remaining => en
    ? 'Show '+Math.min(batch,remaining)+(remaining===1?' more page (':' more pages (')+remaining+' left)'
    : '再显示 '+Math.min(batch,remaining)+' 个页面（剩余 '+remaining+' 页）';
  function index(items,query) {
    const pages = new Map(), targets = new Map();
    const rows = items.map(({href},index) => ({href,index}));
    for (const {href,index,category} of window.rank16(site,query,rows)) {
      const url = new URL(href,location.origin+'/');
      if (url.search) url.searchParams.delete('q');
      const key = url.pathname + url.search;
      const target = key + url.hash;
      const src = items[index], previous = targets.get(target);
      if (previous) {
        const extra = name(src);
        if (extra && name(previous) !== extra && !previous.mergedNames.includes(extra)) previous.mergedNames.push(extra);
        continue;
      }
      if (!pages.has(key)) pages.set(key,{key,title:src.title,category,items:[]});
      const item = {...src,mergedNames:[]};
      targets.set(target,item);
      pages.get(key).items.push(item);
    }
    const all = [...pages.values()];
    const sum = groups => groups.reduce((n,g)=>n+g.items.length,0);
    const total = targets.size;
    const tabs = Object.entries(labels).map(([key,label])=>({key,label,
      count:key==='all'?total:sum(all.filter(g=>g.category===key))})).filter(x=>x.count);
    return {all,tabs,total,sum};
  }
  function select({all,tabs,total,sum},filter) {
    if (!tabs.some(x=>x.key===filter)) filter='all';
    const groups = filter==='all'?all:all.filter(g=>g.category===filter);
    const count = sum(groups), n = groups.length;
    const summary = en ? n+' page'+(n===1?'':'s')+' · '+count+' match'+(count===1?'':'es')
      : n+' 个页面 · '+count+' 处匹配';
    return {groups,tabs,filter,summary,total,count,select:key=>select({all,tabs,total,sum},key)};
  }
  function plan(items,query,filter='all') {
    return select(index(items,query),filter);
  }
  function node(tag,cls,text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function render(results,status,query,items,makeLink,note='') {
    const summary = node('span','g16-summary');
    const tabs = node('span','g16-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label',en?'Filter results':'筛选搜索结果');
    function anchor(item) {
      const a = makeLink(item);
      if (item.mergedNames.length) a.append(node('span','g16-names',item.mergedNames.join(' · ')));
      return a;
    }
    function group({key,items}) {
      const pageName = site==='jd' && key==='/collectibles/gallery.html' ? '图库' : '同页';
      const wrap = node(results.matches('ul,ol')?'li':'div','g16-group');
      const primary = anchor(items[0]);
      const heading = primary.querySelector('strong');
      const mask = window.rank16.broadTimeline(site,query) &&
        key === '/collectibles/achievements.html' && primary.hash && heading;
      const title = mask && heading.textContent;
      if (mask) heading.textContent = '查看对应成就（含剧透）';
      wrap.append(primary);
      const n = items.length-1;
      if (n) {
        const toggle = node('button','g16-more');
        toggle.type = 'button';
        const other = node('div','g16-other');
        const next = node('button','g16-next');
        next.type = 'button';
        let shown = 0;
        function appendUntil(end) {
          const start = shown;
          shown = Math.min(n,end);
          other.append(...items.slice(start+1,shown+1).map(anchor));
          toggle.dataset.shown = String(shown);
          if (shown < n) {
            next.textContent = nextLabel(n-shown);
            if (!next.isConnected) wrap.append(next);
          } else next.remove();
          if (start) other.children[start]?.focus({preventScroll:true});
        }
        function set(open) {
          if (mask) heading.textContent = open ? title : '查看对应成就（含剧透）';
          toggle.setAttribute('aria-expanded',String(open));
          toggle.textContent = open ? (en?'Show less':'收起同页结果') : (en?n+' more on this page':pageName+'另 '+n+' 处');
          if (open) {
            wrap.append(other);
            const restore = Number(toggle.dataset.restore);
            delete toggle.dataset.restore;
            appendUntil(Number.isSafeInteger(restore) && restore>0 ? restore : batch);
          } else {
            shown = 0;
            other.replaceChildren();
            other.remove();
            next.remove();
          }
        }
        next.onclick = () => appendUntil(shown+batch);
        set(false);
        toggle.onclick = () => set(!other.isConnected);
        wrap.append(toggle);
      }
      return wrap;
    }
    function show(view) {
      summary.textContent = view.summary + note;
      for (const b of tabs.children) b.setAttribute('aria-pressed',String(b.dataset.g16Filter===view.filter));
      results.replaceChildren();
      let visible = 0;
      const more = node('button','g16-next g16-pages');
      more.type = 'button';
      const foot = node(results.matches('ul,ol')?'li':'div','g16-foot');
      foot.append(more);
      function appendPages() {
        const added = view.groups.slice(visible,visible+batch).map(group);
        foot.remove();
        results.append(...added);
        const initial = !visible;
        visible += added.length;
        if (visible < view.groups.length) {
          more.textContent = pageLabel(view.groups.length-visible);
          results.append(foot);
        }
        if (!initial) added[0]?.querySelector('a')?.focus({preventScroll:true});
      }
      more.onclick = appendPages;
      appendPages();
      results.scrollTop = 0;
    }
    const view = plan(items,query);
    status.replaceChildren(summary);
    if (view.tabs.length>2) {
      for (const {key,label,count} of view.tabs) {
        const b = node('button','g16-tab',label);
        b.type='button';
        b.dataset.g16Filter=key;
        b.append(node('span','g16-n',String(count)));
        b.onclick = () => { if (b.getAttribute('aria-pressed')!=='true') show(view.select(key)); };
        tabs.append(b);
      }
      status.append(tabs);
    }
    show(view);
  }
  window.guide16 = {plan,render,batch,nextLabel,pageLabel};
})();
