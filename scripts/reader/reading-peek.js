(()=>{
  'use strict';
  const main=document.querySelector('main');
  if (!main || document.getElementById('reading-peek')) return;
  const tip=document.createElement('aside');
  tip.id='reading-peek';
  tip.setAttribute('role','tooltip');
  tip.hidden=true;
  const [context,title,body,again]=['small','strong','div','small'].map(tag=>document.createElement(tag));
  again.textContent=document.documentElement.lang.startsWith('en')?'Tap the link again for details':'再点一次原链接查看详情';
  tip.append(context,title,body,again);
  document.body.append(tip);
  let showing,enter,leave,frame,pressed;
  const head=document.querySelector('#quarto-header');
  function close(){
    clearTimeout(enter);clearTimeout(leave);cancelAnimationFrame(frame);frame=0;
    if(!showing)return;
    const {link,old}=showing;
    if(old===null) link.removeAttribute('aria-describedby');
    else link.setAttribute('aria-describedby',old);
    tip.hidden=true;
    showing=null;
  }
  function position(){
    frame=0;
    if(!showing)return;
    const {link}=showing;
    const r=link.getBoundingClientRect(),top=Math.max(12,(head?.getBoundingClientRect().bottom||0)+6);
    const below=innerHeight-r.bottom-18,above=r.top-top-6;
    if(!r.width||r.bottom<=top||r.top>=innerHeight||r.right<0||r.left>innerWidth||Math.max(above,below)<60)return close();
    tip.style.maxHeight=Math.max(above,below)+'px';
    const {width,height}=tip.getBoundingClientRect();
    tip.style.left=Math.max(12,Math.min(r.left,innerWidth-width-12))+'px';
    tip.style.top=(height<=below||below>=above?r.bottom+6:r.top-height-6)+'px';
  }
  function show(link,kind){
    close();
    const old=link.getAttribute('aria-describedby');
    showing={link,old,kind};
    const data=JSON.parse(link.dataset.readingPeek);
    context.textContent=data[0];title.textContent=data[1];body.textContent=data[2];
    again.hidden=kind!=='touch';
    const colors=getComputedStyle(document.body);
    let paper=colors.backgroundColor;
    if(!paper || paper==='rgba(0, 0, 0, 0)')paper=getComputedStyle(document.documentElement).backgroundColor;
    tip.style.setProperty('--paper',paper);
    tip.style.setProperty('--ink',getComputedStyle(link.closest('main')).color);
    tip.style.setProperty('--link',getComputedStyle(link).color);
    link.setAttribute('aria-describedby',[old,tip.id].filter(Boolean).join(' '));
    tip.hidden=false;tip.scrollTop=0;position();
  }
  function away(){
    clearTimeout(enter);clearTimeout(leave);
    leave=setTimeout(()=>{if(showing?.kind==='mouse'&&!tip.matches(':hover')&&!showing.link.matches(':hover'))close()},210);
  }
  // Filtered rows can be replaced after page load. Resolve the current link per event.
  const linked=e=>e.target.closest?.('a[data-reading-peek]');
  main.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||e.buttons)return;
    const link=linked(e);
    if(!link||link.contains(e.relatedTarget)||(showing?.link===link&&showing.kind==='keyboard'))return;
    clearTimeout(enter);clearTimeout(leave);
    enter=setTimeout(()=>{if(link.isConnected&&link.matches(':hover'))show(link,'mouse')},140);
  });
  main.addEventListener('pointerout',e=>{
    const link=linked(e);
    if(link&&!link.contains(e.relatedTarget))away();
  });
  main.addEventListener('focusin',e=>{
    const link=linked(e);
    if(!pressed&&link?.matches(':focus-visible'))show(link,'keyboard');
  });
  main.addEventListener('focusout',e=>{
    if(showing?.kind==='keyboard'&&showing.link===linked(e))close();
  });
  main.addEventListener('click',e=>{
    const link=linked(e);
    if(!link)return;
    const type=pressed?.target===link?pressed.type:e.pointerType;
    pressed=null;
    if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
    if(e.detail&&(type==='touch'||type==='pen')&&(showing?.link!==link||showing.kind!=='touch')){
      show(link,'touch');if(showing?.link===link){e.preventDefault();e.stopPropagation();}
    }else close();
  },true);
  tip.addEventListener('pointerenter',()=>clearTimeout(leave));
  tip.addEventListener('pointerleave',away);
  document.addEventListener('pointerdown',e=>{
    const target=e.target.closest?.('a[data-reading-peek]');
    pressed=target?{target,type:e.pointerType}:null;
    if(!tip.contains(e.target)&&target!==showing?.link)close();
    clearTimeout(enter);
  },true);
  document.addEventListener('pointercancel',()=>{pressed=null});
  document.addEventListener('keydown',e=>{pressed=null;if(e.key==='Escape'||e.key==='Tab')close()},true);
  for(const event of ['pagehide','hashchange','resize','blur'])window.addEventListener(event,close);
  window.addEventListener('scroll',e=>{
    if(!showing||tip.contains(e.target))return;
    if(!frame)frame=requestAnimationFrame(position);
  },{capture:true,passive:true});
})();
