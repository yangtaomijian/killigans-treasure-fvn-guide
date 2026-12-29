/* Adapt location only. The native tabs, spoilers and discussion links retain ownership. */
(() => {
  'use strict';
  if (!document.documentElement.lang.startsWith('en')) {
    // The search and section links are created by the theme after parsing.
    const localize = () => {
      const labels = {breadcrumb:'页面路径', 'Toggle callout':'展开或收起提示', Anchor:'本节链接', Search:'搜索'};
      for (const attr of ['aria-label','title']) {
        const selector = Object.keys(labels).map(value => '['+attr+'="'+value+'"]').join(',');
        for (const el of document.querySelectorAll(selector)) el.setAttribute(attr,labels[el.getAttribute(attr)]);
      }
    };
    if (document.readyState==='complete') localize();
    else window.addEventListener('load',localize,{once:true});
  }
  const map=window.guideAddress9;
  if(!map) return;
  const {site,destination,to,aliases}=map;
  const en=location.pathname.startsWith('/en/');
  const t=(a,b)=>en?b:a;
  const main=document.querySelector('main');
  const selector='.pw-language-switch,.kt-language-utility,.dw-language-switch';
  const idNow=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}};
  const special=id=>/^(?:pw|kt|jd|et|dw|etheria)-(?:public-discussion|comment-|discussion-|feedback)|^(?:gallery-(?:memories|trauma)-r|medal-|tabset-|discussion-search=|jd-search=)/i.test(id);
  const langHome=en?'/en/':'/';
  const pageTop=()=>Math.max(0,document.querySelector('#quarto-header')?.getBoundingClientRect().bottom||0);
  function openSearch(text){
    const launch=document.querySelector(['pw','dw'].includes(site)?'.'+site+'-search-launcher':'#kt-search-launcher');
    if(!launch)return false;
    launch.click();
    let tries=0;
    function fill(){
      const f=document.querySelector('#kt-search-dialog[open] #kt-search-input,.aa-DetachedContainer .aa-Input');
      if(!f){if(++tries<40)setTimeout(fill,50);return}
      f.focus({preventScroll:true});
      if(text){
        f.value=text;
        f.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }
    requestAnimationFrame(fill);
    return true;
  }
  function notice(message){
    document.querySelector('.position9')?.remove();
    const box=document.createElement('div');
    box.className='position9';
    box.setAttribute('role','status');
    const label=document.createElement('span');
    label.textContent=message;
    const search=document.createElement('button');
    search.type='button';
    search.textContent=t('搜攻略','Search guide');
    search.onclick=()=>{box.remove();openSearch('')};
    const close=document.createElement('button');
    close.type='button';
    close.textContent='×';
    close.setAttribute('aria-label',t('关闭','Close'));
    close.onclick=()=>box.remove();
    box.append(label,search,close);
    document.body.append(box);
  }
  const heading=el=>el.querySelector(':scope > :is(h1,h2,h3,h4,h5,h6)')||el;
  // For manual scrolling, infer a location only inside a visible article section.
  function current(){
    let raw=idNow();
    if(raw && special(raw))return null;
    if(raw && !Object.hasOwn(to,raw)){
      const target=document.getElementById(raw);
      // A paragraph in the other language may cover different material.
      // Use its enclosing section only when that section has a verified match.
      if(!target?.matches('p,.gr-local-target') || !target.querySelector('.gr-bookmark[data-kind="paragraph"]'))return null;
      const section=target.closest('section[id]');
      if(!section || !Object.hasOwn(to,section.id))return null;
      raw=section.id;
    }
    if(!main || scrollY<6 || location.pathname.endsWith('/discussions.html'))return raw;
    const top=pageTop(),line=top+Math.min(128,innerHeight*.2);
    const chosen=raw && document.getElementById(raw);
    if(chosen){
      const rect=heading(chosen).getBoundingClientRect();
      if((rect.height && rect.top>=top-80 && rect.top<innerHeight*.75) ||
         (chosen.getBoundingClientRect().bottom>top && chosen.getBoundingClientRect().top>=-100 && chosen.getBoundingClientRect().top<innerHeight*.65))return raw;
    }
    const discussion=document.querySelector('[id$="-public-discussion"]');
    if(discussion && discussion.getBoundingClientRect().top<=line && discussion.getClientRects().length)return null;
    let section;
    for(const el of main.querySelectorAll('section[id]')){
      if(!Object.hasOwn(to,el.id)||el.closest('[data-tier],[data-spoiler],details:not([open]),[hidden],.tab-pane:not(.active)'))continue;
      const r=el.getBoundingClientRect();
      if(r.width && heading(el).getBoundingClientRect().top<=line && r.bottom>line)section=el.id;
    }
    return section||raw;
  }
  function fallback(id){
    for(let el=document.getElementById(id)?.parentElement;el && el!==main;el=el.parentElement){
      if(el.id && Object.hasOwn(to,el.id) && to[el.id])return to[el.id];
    }
    return '';
  }
  function update(link){
    if(!link || site==='jd')return;
    const id=current();
    if(id===null && site!=='et')return;
    const missing=!destination || !!(id && !to[id]);
    const url=new URL(destination || (en?'/':'/en/'),location.origin);
    if(site!=='et')url.search=location.search;
    if(id)url.hash=encodeURIComponent(to[id]||fallback(id));
    link.href=url.href;
    link.toggleAttribute('data-nearby9',missing);
    return missing;
  }
  function choose(link){
    const box=document.createElement('dialog');
    box.className='nearby9';
    box.setAttribute('aria-labelledby','nearby9-title');
    const title=document.createElement('h2');
    title.id='nearby9-title';
    title.textContent=site==='et'?t('两版内容有差异','These editions differ'):t('另一种语言没有对应小节','No matching section');
    const p=document.createElement('p');
    p.textContent=site==='et'?t('英文攻略对应 Official FINAL，这一部分没有直接对应的内容。','This part of the guide is different in the Chinese edition.'):
      t('可以留在这里，或前往另一语言的上级章节。','You can stay here or go to the corresponding chapter in the other language.');
    const stay=document.createElement('button');
    stay.type='button';stay.textContent=t('留在这里','Stay here');stay.onclick=()=>box.close();
    const go=document.createElement('a');
    go.href=link.href;
    go.textContent=link.hash?t('前往上级章节','Go to chapter'):destination?t('打开对应页面','Open page'):t('前往英文版首页','Go to the Chinese homepage');
    go.onclick=()=>box.close();
    box.addEventListener('close',()=>box.remove(),{once:true});
    box.append(title,p,stay,go);document.body.append(box);box.showModal();
  }
  // The reader creates the shelf after parsing. Move the same button so
  // keyboard order follows the desktop layout and the mobile gear stays intact.
  function alignShelf(){
    const theme=document.getElementById('kt-theme-controls');
    const tools=document.querySelector('#quarto-header .quarto-navbar-tools');
    if(!theme || !tools || !document.querySelector('script[src*="/reader/library"]'))return;
    const narrow=matchMedia('(max-width: 991px)');
    const ready=()=>{
      const shelf=tools.querySelector('.gr-launch');
      if(!shelf)return;
      observer.disconnect();
      const place=()=>narrow.matches ? tools.prepend(shelf) : theme.before(shelf);
      narrow.addEventListener('change',place);
      place();
    };
    const observer=new MutationObserver(ready);
    observer.observe(tools,{childList:true});
    ready();
  }
  function init(){
    alignShelf();
    // Etheria covers different game editions. Do not link them as translations.
    if(site!=='jd' && site!=='et'){
      const sync=()=>document.querySelectorAll(selector).forEach(update);
      // Run after the native link updater, including keyboard and new-tab paths.
      for(const type of ['focusin','pointerdown','contextmenu','auxclick','click']){
        document.addEventListener(type,e=>{
          const a=e.target.closest?.(selector);
          if(a && update(a) && type==='click' && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey){
            e.preventDefault();choose(a);
          }
        });
      }
      for(const type of ['hashchange','pageshow','popstate','load'])window.addEventListener(type,sync);
      sync();
    }
    window.addEventListener('hashchange',()=>{
      const id=idNow();
      document.querySelector('.position9')?.remove();
      if(Object.hasOwn(aliases,id)){
        map.converted=aliases[id];
        location.replace('#'+encodeURIComponent(aliases[id]));
      }
    });
    // Correct a covered heading after native tab/stage layout, never after
    // the reader has begun to scroll or when the browser restores history.
    let touched=false;
    for(const ev of ['wheel','touchstart','pointerdown','keydown','pagehide','hashchange']){
      addEventListener(ev,()=>{touched=true},{capture:true,once:true,passive:true});
    }
    const start=()=>{
      if(map.find!==undefined){openSearch(map.find);return}
      const id=idNow();
      if(!id || special(id) || location.pathname.endsWith('discussions.html'))return;
      const dest=document.getElementById(id);
      if(dest && main?.contains(dest) && (map.converted || Object.hasOwn(to,id)) &&
         performance.getEntriesByType('navigation')[0]?.type==='navigate'){
        const align=()=>{
          if(touched||idNow()!==id||!dest.isConnected)return;
          const title=heading(dest);
          if(!title.matches('h1,h2,h3,h4,h5,h6')||!title.getClientRects().length || title.closest('details:not([open]),[data-tier],[data-spoiler]'))return;
          const header=document.querySelector('#quarto-header');
          const safe=Math.max(pageTop(),header?.getBoundingClientRect().height||0);
          const y=title.getBoundingClientRect().top;
          if(y<safe-2 || y>innerHeight*.72)scrollBy({top:y-safe-16,behavior:'instant'});
        };
        requestAnimationFrame(()=>requestAnimationFrame(align));
        setTimeout(align,350);
      }
      if(!dest && /^[\p{L}\d_-]{2,100}$/u.test(id) && !document.getElementsByName(id).length){
        notice(t('原来的位置找不到了，已打开这篇攻略。','This section is no longer available. You’re on the guide page.'));
      }
    };
    if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
