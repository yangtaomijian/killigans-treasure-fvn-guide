;(() => {
'use strict';
const en=FOLIO.lang==='en', tr=(zh,eng)=>en?eng:zh
const worldPage=typeof WORLD!=='undefined'
const places=worldPage?HEAD:FOLIO.world
const directoryLabel=worldPage?tr('全部条目','All entries'):tr('人物一览','Characters'),tocLabel=tr('本页目录','Contents'),settingsLabel=tr('阅读设置','Reading settings'),searchLabel=tr('站内搜索','Search')
const relationLabel=tr('人际关系','Relationships')

const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),root=document.documentElement,modal=$('dialog')
const icon=k=>'<svg class="icon" aria-hidden="true"><use href="#'+k+'"/></svg>', art=k=>places[k]?icon('em-'+k):'<img class="face" alt="" src="'+ART[k]+'">'
const text=HEAD,people=Object.keys(DATA)
root.dataset.site=FOLIO.site
$('.brand').href=FOLIO.home
$('.wordmark').textContent=SITE
$('.home').textContent=tr('首页','Home')
$('footer span').textContent=SITE+' · '+VERSION
$('#directory').textContent=$('#people span').textContent=directoryLabel
$('#people').title=directoryLabel
for(const [id,label] of Object.entries({cast:tr('切换人物','Select a character'),earlier:tr('向左浏览','Previous characters'),later:tr('向右浏览','Next characters'),people:directoryLabel,close:tr('关闭','Close')})){
 document.getElementById(id).setAttribute('aria-label',label)
}

const linkNames=new Map(people.flatMap(k=>[NAMES[k],text[k][1],text[k][5]].filter(Boolean).map(n=>[n,k])))
const aliases={'Scrolls':'scrolls','scrolls':'scrolls','runes':'scrolls','卷轴':'scrolls','符文':'scrolls','藏宝图':'treasure','treasure map':'treasure','历法':'calendar','节庆':'calendar','Plumerian':'birds','Plumerians':'birds','Maira':'maira','Beasts':'beasts','鼠族':'beasts','Insi':'beasts','Bovolian':'beasts','Canid':'beasts','Ursali':'beasts','Shieldfall':'vale','Spiceport':'spice','Marchanide':'merchants','SCALD':'signals','S.C.A.L.D.':'signals','传讯器':'signals','海盗团':'pirates','海盗船':'pirates','Kagu':'kagu','魔法学派':'magic','Echo':'echoes','Echoes':'echoes','Abomination':'echoes','Abominations':'echoes','Dreadstone':'stones','Daemon':'daemons','Echohunters':'guild','防疫手环':'plague','西部巨石':'stones','红根镇荒野':'wilds','ouros':'ouros','物价':'ouros','构装体':'constructs','治疗法术':'healing','阿瑞斯魔法学院':'academy','Athlima 竞技会':'summit',"Va'Taur 盟约":'covenant','Arcane Academy':'academy','Iron Steppes':'canavar'}
if(worldPage)for(const k of Object.keys(ART))linkNames.set(NAMES[k],k)
else for(const [k,labels] of Object.entries(places))for(const name of labels)if(name)linkNames.set(name,k)
for(const [name,k] of Object.entries(aliases))linkNames.set(name,k)
function target(k){
 return (worldPage===!!places[k]?'':worldPage?'profiles.html':'world.html')+'#'+k
}
const namePattern=new RegExp([...linkNames.keys()].sort((a,b)=>b.length-a.length).map(n=>{
 const literal=n.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
 return /^[A-Za-z]/.test(n)?'\\b'+literal+'(?![a-zA-Z])':literal
}).join('|'),'g')
const displayKey='carambi.display.v1.'+(FOLIO.site==='eth'?'et':FOLIO.site)
const themeKey='quarto-color-scheme'
function display(){
 try{return JSON.parse(localStorage.getItem(displayKey))||{}}catch{return {}}
}
function preferences(){
 const d=display()
 let theme
 try{theme=localStorage.getItem(themeKey)}catch{}
 return {theme:theme==='alternate'?'dark':theme==='default'?'light':'auto',
  size:d.size==='larger'?21:d.size==='large'?19:17,lh:d.spacing==='loose'?2.1:1.88,bar:d.progress!==false}
}
let state=preferences()
function save(k){
 try{
  if(k==='theme'){
   if(state.theme==='auto')localStorage.removeItem(themeKey)
   else localStorage.setItem(themeKey,state.theme==='dark'?'alternate':'default')
  }else{
   const d=display()
   if(k==='size')d.size=state.size===21?'larger':state.size===19?'large':'default'
   if(k==='lh')d.spacing=state.lh===2.1?'loose':'default'
   if(k==='bar')d.progress=state.bar
   localStorage.setItem(displayKey,JSON.stringify(d))
  }
 }catch{}
}
addEventListener('storage',e=>{
 if(!e.key||e.key===displayKey||e.key===themeKey){state=preferences();style();progress()}
})
const media=matchMedia('(prefers-color-scheme:dark)')
function style(){root.classList.toggle('dark',state.theme==='dark'||state.theme==='auto'&&media.matches);root.style.setProperty('--text',state.size+'px');root.style.setProperty('--lh',state.lh);$('#progress').hidden=!state.bar}
media.addEventListener('change',style);style()
let key,refs,links,selected,contents,sections
const meta=k=>text[k][0]
const uniq=a=>Array.from(new Set(a))
const rail=$('#roster'),cast=$('#cast')
if(!worldPage)rail.innerHTML=people.map(k=>'<a href="#'+k+'">'+art(k)+NAMES[k]+'</a>').join('')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
function railEdges(){
 const left=rail.scrollLeft, max=rail.scrollWidth-rail.clientWidth
 $('#earlier').disabled=left<1
 $('#later').disabled=left>=max-1
 cast.classList.toggle('before',left>1)
 cast.classList.toggle('after',left<max-1)
}
function revealPerson(current,smooth){
 const outer=rail.getBoundingClientRect(),item=current.getBoundingClientRect()
 const edge=innerWidth>800?8:19
 if(item.left<outer.left+edge||item.right>outer.right-edge){
  const left=rail.scrollLeft+item.left-outer.left+(item.width-outer.width)/2
  rail.scrollTo({left,behavior:smooth&&!reduce.matches?'smooth':'instant'})
 }
 railEdges()
}
function selectPerson(){
 if(worldPage)return guide.useGroups()
 const old=rail.querySelector('[aria-current]')
 const current=rail.querySelector('a[href="#'+key+'"]')
 if(current===old)return
 old?.removeAttribute('aria-current')
 current.setAttribute('aria-current','page')
 revealPerson(current,!!old)
}
function sizeRail(){
 if(cast.hidden)return
 const span=()=>rail.lastElementChild.getBoundingClientRect().right-rail.firstElementChild.getBoundingClientRect().left
 cast.classList.remove('compact')
 if(span()>cast.clientWidth)cast.classList.add('compact')
 const overflow=span()>cast.clientWidth
 cast.classList.toggle('overflow',overflow)
 if(overflow)cast.classList.remove('compact')
 const current=rail.querySelector('[aria-current]')
 if(current)revealPerson(current,false)
}
new ResizeObserver(sizeRail).observe(cast)
document.fonts.ready.then(sizeRail)
rail.addEventListener('scroll',railEdges,{passive:true})
rail.addEventListener('focusin',e=>{if(e.target.matches('a:focus-visible'))revealPerson(e.target,false)})
for(const [id,dir] of [['earlier',-1],['later',1]]){
 $('#'+id).onclick=()=>rail.scrollBy({left:dir*rail.clientWidth*.78,behavior:reduce.matches?'instant':'smooth'})
}
const guide=worldPage?(()=>{
 /* WORLD_READER */
 return {useGroups,directory,illustration,related,connected,atlasLink,chronology,almanac,lodging,furtherReading,plate}
})():null
function directory(onlyCast=false){
 if(guide)return guide.directory(onlyCast)
 dialog(directoryLabel, '<div class="library">'+people.map(k=>'<a href="#'+k+'" '+(key===k?'aria-current="page"':'')+'>'+art(k)+NAMES[k]+'</a>').join('')+'</div>','shelf')
}
function related(){
 if(guide)return guide.related()
 return uniq(DATA[key].map(r=>r.other).filter(k=>DATA[k])).slice(0,3)
}
function wheel(){
 let ticks=Array.from({length:48},(_,i)=>'<path transform="rotate('+i*7.5+' 100 100)" d="M100 4v'+(i%6===0?10:4)+'"/>').join('')
 return '<svg viewBox="0 0 200 200" class="wheel" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="85" opacity=".8"/><circle cx="100" cy="100" r="79" opacity=".25"/>'+ticks+'<path fill="currentColor" stroke="none" d="M100 0l4 10-4 12-4-12zM0 100l10-4 12 4-12 4zM200 100l-10 4-12-4 12-4zM100 200l4-10-4-12-4 12z"/></svg>'
}
function worldsForCharacter(){
 const first={zhokhar:['naladzir','plains'],macsen:['scrolls','rustheath'],cabotte:['rustheath'],taavi:['naladzir'],sierra:['scrolls'],izashi:['signals','scrolls']}
 const list=uniq([...(first[key]||[]),...Object.keys(places).filter(k=>FOLIO.peers[k].includes(key))])
 const link=k=>'<a class="crosslink" href="world.html#'+k+'">'+art(k)+places[k][0]+icon('arrow')+'</a>'
 return '<div class="listcap"><a href="world.html">'+tr('世界志','World Guide')+' ↗</a></div><nav class="more worldLinks">'+list.slice(0,4).map(link).join('')+'</nav>'+
  (list.length>4?'<details class="moreWorld"><summary>'+tr('更多相关条目','More entries')+'</summary><nav class="more worldLinks">'+list.slice(4).map(link).join('')+'</nav></details>':'')
}
function sidebar(){
 let facts=text[key][4]
 const image=guide?guide.illustration():wheel()+art(key)
 return '<aside class="'+key+'"><div class="info"><div class="art">'+image+'</div><div class="facts"><div class="name">'+NAMES[key]+'</div><dl>'+facts.map(([t,v])=>'<div><dt>'+t+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></div></div>'+(text[key][6]?'<div class="note">'+text[key][6]+'</div>':'')+'<div class="listcap">'+tr('相关人物','Related characters')+'</div><nav class="more">'+related().map(k=>'<a class="crosslink" href="'+target(k)+'">'+art(k)+NAMES[k]+icon('arrow')+'</a>').join('')+'</nav>'+(guide?guide.connected():worldsForCharacter())+'</aside>'
}
function ref(src){
 let n=refs.push(src)
 return '&NoBreak;<sup><button data-ref="'+n+'" id="cite'+n+'" aria-label="'+tr('出处','Source')+' '+n+'">['+n+']</button></sup>'
}
function linkText(t,worldOnly=false){
 return t.replace(namePattern,(v,i)=>{
  if((v==='狮子堂'&&t.slice(i+3,i+5)==='建设')||(v==='斑'&&'点纹驳'.includes(t[i+1]||' '))||v==='监督'&&t[i+2]==='员')return v
  const k=linkNames.get(v)
  if(!k||k===key||links.has(k)||(worldOnly&&!places[k]))return v
  if(k==='scrolls' && ['naladzir','zhokhar','scales','dynasty'].includes(key))return v
  links.add(k)
  return '<a class="inline" href="'+target(k)+'">'+v+'</a>'
 }).replaceAll('\n','<br>')
}
function paragraph(r,reverse=false){
 const badge=r.opt?'<div class="route">'+r.opt+'</div>':''
 const b=r.other?linkText(r.body,true).replaceAll('<br>','</p><p>'):linkText(r.body)
 return '<div class="segment" id="'+(reverse?'v':'r')+r.id+'">'+badge+'<p>'+b+ref(r.src)+'</p></div>'
}
function renderRows(rows,idx){
 let prev=''
 // Keep published paragraph IDs stable when inserting related material.
 const moves={redroot:[[23,6],[24,2]],calendar:[[19,-1]],spice:[[21,5],[22,13],[23,22]],magic:[[23,4]],academy:[[40,19]],treasure:[[18,12]],ouros:[[12,1]],covenant:[[17,13]]}
 for(const [id,after] of moves[key]||[]){
  const from=rows.findIndex(r=>r.id===id)
  if(from<0||after!==-1&&!rows.some(r=>r.id===after))continue
  const [item]=rows.splice(from,1)
  rows.splice(rows.findIndex(r=>r.id===after)+1,0,item)
 }
 return rows.map(r=>{
   const newTitle=r.title!==prev
   prev=r.title
   if(newTitle&&idx!=='notes')contents.push(['t'+r.id,r.title,idx])
   return (newTitle?'<h3 id="t'+r.id+'">'+r.title+'</h3>':'')+paragraph(r)
 }).join('')
}
function relation(rows,i){
 const options=uniq(rows.map(r=>r.other))
 if(!options.includes(selected))selected=options[0]
 const primary=options.filter(k=>rows.some(r=>r.other===k&&!r.indirect))
 const indirect=options.filter(k=>!primary.includes(k))
 const buttons=members=>'<div class="paired">'+members.map(v=>'<button data-other="'+v+'" aria-pressed="'+(v===selected)+'">'+(DATA[v]?art(v):'')+NAMES[v]+'</button>').join('')+'</div>'
 const choices=buttons(primary)+(indirect.length?'<div class="indirect">'+tr('相关记述','Related accounts')+'</div>'+buttons(indirect):'')
 const otherName=NAMES[selected]||selected
 const ours=rows.filter(r=>r.other===selected)
 const theirs=DATA[selected]?.filter(r=>r.other===key)||[]
 const other=DATA[selected]?'<a class="inner" href="#'+selected+'">'+(en?'Profile of '+otherName:otherName+' 的人物资料')+' '+icon('arrow')+'</a>':''
 function parts(list,who,v){
  let prev=''
  return list.map(r=>{
   let title=r.title===who||r.title.startsWith(who+' ·')||r.title.startsWith(who+'·')?r.title.slice(who.length).trim():r.title
   title=title.replace(/^[·、— ]+/,'')
   const h=title&&title!==prev&&title!==r.opt?'<h4>'+title+'</h4>':''
   prev=title
   return h+paragraph(r,v)
  }).join('')
 }
 const direct=parts(ours,otherName,false)
 const back=theirs.length?parts(theirs,NAMES[key],true):ours.filter(r=>r.reverse).map(r=>paragraph({...r,body:r.reverse},true)).join('')
 const fi=uniq(DATA[key].map(r=>r.sec)).findIndex(s=>/^(家庭背景|家庭生活|Family background|Family life|Family)$/i.test(s))
 const family=fi<0?'':'<a class="inner family" href="#'+key+'/s'+fi+'">'+tr('家庭资料','Family')+' '+icon('arrow')+'</a>'
 return choices+family+'<div class="reldetail"><h3>'+otherName+'</h3>'+direct+(back?'<details class="flip"><summary>'+icon('down')+' '+(en?'From '+otherName+'’s perspective':otherName+' 的视角')+'</summary>'+back+'</details>':'')+other+'</div>'
}
// Resolve the visible section when the reader opens feedback. The last
// visited hash may still point to a search result or an earlier chapter.
window.folioLocation = function(button){
 const fromDrawer = modal.contains(button)
 const opener = fromDrawer ? $('#navpick') : button
 if(fromDrawer) modal.close()
 const cutoff = $('header').offsetHeight + 55
 const [id, title, parent] = contents.filter(([id]) =>
   document.getElementById(id)?.getBoundingClientRect().top <= cutoff).at(-1) || contents[0]
 const peer = id === 'bond' && selected ? selected : ''
 const section = parent ? contents.find(([i]) => i === parent)?.[1] : ''
 const label = [NAMES[key], section, title, peer && NAMES[peer]].filter(Boolean).join(' · ')
 const hash = '#' + key + (id === 'start' ? '' : '/' + id) + (peer ? '/' + peer : '')
 return {id:hash, label, opener}
}
function nav(drawer=false){
 const feedback='<button type="button" class="folioFeedback" aria-haspopup="dialog">'+tr('私下反馈','Private feedback')+'</button>'
 const links=contents.map(([id,t,i])=>'<a href="#'+key+'/'+id+'" class="'+(i!=null?'sub':'sect')+'" data-parent="'+(i??id)+'">'+(i==null?'<span>'+(id==='start'?'':sections.indexOf(id)+1)+'</span>':'')+t+'</a>').join('')
 return drawer ? feedback+links : links+feedback
}
// Use the displayed heading, not the last hash visited or a search query.
const shareNotice=document.createElement('div')
shareNotice.className='shareNotice'
shareNotice.setAttribute('role','status')
document.body.append(shareNotice)
let noticeTimer
function nativeShare(){
 return typeof navigator.share==='function'&&matchMedia('(pointer: coarse)').matches
}
function addShareButtons(){
 for(const h of $$('#start h1, #start h2[id], #start h3[id]')){
  const entry=h.tagName==='H1'
  const b=document.createElement('button')
  b.type='button'
  b.className='folioShare'
  const label=entry?NAMES[key]:h.lastChild.textContent
  const action=nativeShare()?tr('分享','Share'):tr('复制链接','Copy link')
  b.title=action
  b.setAttribute('aria-label',action+' · '+label)
  b.innerHTML='<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">'+(entry?
    '<path d="M12 15V3m-4 4 4-4 4 4M7 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2"/>':
    '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>')+'</svg>'
  b.addEventListener('click',()=>shareHeading(h.id,label))
  if(entry){
   const name=document.createElement('span')
   name.append(...h.childNodes)
   h.append(name)
  }
  h.append(b)
 }
}
async function shareHeading(id,label){
 const url=new URL(location.pathname,location.origin)
 const peer=id==='bond'&&selected?'/'+selected:''
 url.hash=key+(id?'/'+id:'')+peer
 const title=id?NAMES[key]+' · '+label:document.title
 if(nativeShare()){
  try{
   await navigator.share({title,url:url.href})
   return
  }catch(error){
   if(error.name==='AbortError')return
  }
 }
 try{
  await navigator.clipboard.writeText(url.href)
  clearTimeout(noticeTimer)
  shareNotice.textContent=tr('链接已复制','Link copied')
  noticeTimer=setTimeout(()=>{shareNotice.textContent=''},1800)
 }catch{
  window.prompt(tr('复制链接','Copy link'),url.href)
 }
}

function render(){
 document.title=NAMES[key]+' · '+meta(key)+' · '+SITE
 selectPerson()
 if(!$('#find'))$('#actions').innerHTML='<button id="navpick" aria-label="'+tocLabel+'">'+icon('list')+'</button><button id="find" aria-label="'+searchLabel+'">'+icon('search')+'</button><button id="settings" aria-label="'+settingsLabel+'">'+icon('sliders')+'</button>'
 let sec=uniq(DATA[key].map(r=>r.sec)),t=text[key]
 links=new Set();refs=[];contents=[['start',tr('概述','Overview')]];sections=[]
 let intro='<div class="crumb"><i></i>'+meta(key)+'<span>'+VERSION+'</span><span>'+tr('含剧情内容','Contains spoilers')+'</span></div><h1>'+(t[5]||NAMES[key])+(t[1]&&t[1]!==NAMES[key]&&!['echoes','kagu','merchants','pirates','signals','galmash'].includes(key)?'<small>'+t[1]+'</small>':'')+'</h1><p class="intro">'+linkText(t[2])+ref(t[3])+'</p>'
 function head(id,title){sections.push(id);contents.push([id,title]);return '<h2 id="'+id+'"><em>'+String(sections.length).padStart(2,'0')+'</em>'+title+'</h2>'}
 if(guide){
  intro+=guide.atlasLink()
  if(key==='ouros')intro+=guide.lodging()
  if(key==='calendar')intro+=guide.almanac()
  if(key==='war')intro+=guide.chronology()
 }
 let body=sec.map((s,i)=>{
  const rows=DATA[key].filter(r=>r.sec===s),isRel=s===relationLabel,notes=/^Killigan.*(?:笔记|notes)$/i.test(s),id=isRel?'bond':notes?'notes':'s'+i
  let h=head(id,s)
  let c=isRel?relation(rows,id):renderRows(rows,id)
  return '<section>'+h+(notes?'<div class="journal">'+c+'</div>':c)+'</section>'
 }).join('')
 if(guide)body+=guide.furtherReading()
 body+=head('sources',tr('参考资料','Sources'))+'<ol class="refs">'+refs.map((s,i)=>'<li><button data-back="'+(i+1)+'">'+s+' ↩</button></li>').join('')+'</ol>'
 $('#app').innerHTML='<nav id="outline" aria-label="'+tocLabel+'" class="toc"><div class="meta">'+icon('list')+tocLabel+'</div>'+nav()+'</nav><main><article id="start">'+intro+'<div id="mobileCard"></div>'+body+'</article></main>'+sidebar()
 addShareButtons();placeCard();progress()
}
function placeCard(){
 const small=innerWidth<=800, box=$('aside')
 if(small&&box.parentNode!==$('#mobileCard'))$('#mobileCard').append(box)
 else if(!small&&box.parentNode!==$('#app'))$('#app').append(box)
}
function progress(){
 if(!contents)return
 const cutoff=$('header').offsetHeight+55
 let max=document.documentElement.scrollHeight-innerHeight
 let cur=contents.filter(([id])=>$('#'+id)?.getBoundingClientRect().top<=cutoff).at(-1)||contents[0]
 if(max>30&&scrollY>=max-2)cur=contents.at(-1)
 for(let el of $$('#outline a')){
  el.classList.toggle('active',el.dataset.parent===(cur[2]||cur[0]))
  el.classList.toggle('current',el.hash.endsWith('/'+cur[0]))
 }
 $('#progress').style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,max)))+')'
}
function go(id){let el=document.getElementById(id);if(el&&id!=='start')el.scrollIntoView();else window.scrollTo(0,0);progress()}
function route(){
 const hash=location.hash.slice(1)
 let path=hash
 try{path=FOLIO.legacy?.(hash)||hash}catch{}
 let [k,id,person,mode]=path.split('/')
 if(id&&!/^(?:start|sources|notes|bond|[rsvt][0-9]+)$/.test(id))id=''
 if(!Object.hasOwn(DATA,k))k=worldPage?'canavar':people[0]
 if(key!==k){selected=null;key=k;links=new Set()}
 if(person&&DATA[k].some(r=>r.other===person))selected=person
 if(id==='bond'&&!person)selected=null
 render()
 const target=document.getElementById(id)
 if(target?.closest('.flip')){
   target.closest('.flip').open=true;go(id)
 }else go(id)
 if(id&&/^[rv]/.test(id))target?.classList.add('found')
 if(hash==='search')search()
}
function dialog(title,html,cls=''){
 modal.className=cls;$('#dtitle').textContent=title;$('#drawer').innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}

function settings(){
 let out=''
 for(let [k,t,choices] of [['theme',tr('外观','Theme'),[['auto',tr('跟随系统','System')],['light',tr('浅色','Light')],['dark',tr('深色','Dark')]]],['size',tr('正文字号','Text size'),[[17,tr('标准','Default')],[19,tr('大','Large')],[21,tr('更大','Larger')]]],['lh',tr('行距','Line spacing'),[[1.88,tr('标准','Default')],[2.1,tr('宽松','Loose')]]],['bar',tr('阅读进度条','Reading progress'),[[true,tr('显示','Show')],[false,tr('隐藏','Hide')]]]]){
  out+=t+'<div class="choices">'+choices.map(([v,l])=>'<button data-setting="'+k+'" data-v="'+v+'" aria-pressed="'+(state[k]===v)+'">'+l+'</button>').join('')+'</div>'
 }
 if(FOLIO.other)out+='<a class="option" href="'+FOLIO.other+'#'+key+(worldPage&&new RegExp('^#'+key+'/[rts][0-9]+$').test(location.hash)?location.hash.slice(key.length+1):selected&&location.hash.includes('/bond/')?'/bond/'+selected:'')+'">'+tr('English','简体中文')+icon('arrow')+'</a>'
 dialog(settingsLabel,out)
}
const plain=t=>t.replace(/<[^>]+>/g,'').replace(/\s+/g,' ')
const canon=t=>plain(t).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim()
const escapeText=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let full
function buildIndex(){
 full=[]
for(const [k,rows] of Object.entries(DATA)){
 const [,alias,lead,src,facts,name,note]=text[k]
 const titles=[NAMES[k],name,alias,...Object.keys(aliases).filter(n=>aliases[n]===k&&/^[A-Z]/.test(n)),...facts.filter(([t])=>['本名','别名','称号','Name','Full name','Alias','Also known as','Title'].includes(t)).map(([,v])=>v)].filter(Boolean).map(canon)
 const add=(to,label,context,rank,uid)=>{
  const body=plain(context)
  full.push({k,to,label,body,rank,titles,uid:uid||to,hay:canon([label,body].join(' '))})
 }
 add('#'+k,name||NAMES[k],[alias,lead,facts.map(([a,b])=>a+' '+b).join(' · '),note,src].join(' '),0)
 for(const r of rows){
  const to='#'+k+'/r'+r.id+(r.other?'/'+r.other:'')
  const peer=r.other&&NAMES[r.other]
  const subject=peer&&!r.title.includes(peer)?peer+' · '+r.title:r.title
  const label=NAMES[k]+' · '+r.sec+' · '+subject
  const body=[r.opt,r.body,r.src].filter(Boolean).join(' · ')
  add(to,label,body,1)
  if(r.other&&DATA[r.other]?.some(v=>v.other===k)){
   const url='#'+r.other+'/v'+r.id+'/'+k+'/reverse'
   full.push({k:r.other,to:url,label:NAMES[r.other]+' · '+NAMES[k]+tr(' 的视角','’s perspective'),body,rank:2,titles:[canon(NAMES[r.other])],uid:to,hay:canon([NAMES[k],r.title,body].join(' '))})
  }else if(r.reverse)add('#'+k+'/v'+r.id+'/'+r.other+'/reverse',label+tr(' · 补充',' · Further details'),r.reverse,2)
 }
}
}
let catalog,pending
function loadGuide(){
 if(pending||catalog||!FOLIO.guide)return
 pending=Promise.resolve().then(()=>FOLIO.guide()).then(rows=>{
  catalog=rows.filter(r=>!r.entry).filter(r=>r.href&&!/^(?:javascript|data):/i.test(r.href)).map(r=>({to:r.href,label:uniq([r.title,r.section].filter(Boolean)).join(' · '),hay:canon([r.title,r.section,r.text].join(' '))}))
  for(const item of rows.filter(r=>r.entry)){
   const {to,label,body,rank,entry:k}=item
   full.push({k,to,label,body,rank,titles:[canon(label.split(' · ')[0])],uid:to,hay:canon(label+' '+body),external:true})
  }
  const box=$('#results')
  if(modal.open&&box){
   const offset=box.scrollTop
   results()
   box.scrollTop=offset
  }
 }).catch(()=>{pending=null})
}
function results(){
 const value=$('#drawer input').value,q=canon(value),parts=q.split(/\s+/)
 const out=[],box=$('#results')
 const show=(items,caption)=>{
  if(!items.length)return ''
  return '<div class="listcap">'+caption+' · '+items.length+'</div>'+items.map(({k,to,label,body})=>{
   let sample=''
   if(q&&body){
    const term=[q,...parts.slice().reverse()].find(v=>canon(body).includes(v))||q
    body=body.split(' · ').find(part=>canon(part).includes(term))||body
    let pos=Math.max(0,canon(body).indexOf(term))
    let lo=Math.max(0,pos-20)
    while(lo>0 && /[A-Za-z]/.test(body[lo-1]) && /[A-Za-z]/.test(body[lo]))lo--
    const hi=Math.max(lo+64,pos+q.length+16)
    let end=hi
    while(end<body.length && end<hi+24 && /[A-Za-z]/.test(body[end]) && /[A-Za-z]/.test(body[end-1]))end++
    const cut=body.slice(lo,end),at=cut.toLowerCase().indexOf(term)
    const marked=at<0?escapeText(cut):escapeText(cut.slice(0,at))+'<mark>'+escapeText(cut.slice(at,at+term.length))+'</mark>'+escapeText(cut.slice(at+term.length))
    sample='<small>'+(lo?'…':'')+marked+(end<body.length?'…':'')+'</small>'
   }
   return '<a class="tool" href="'+escapeText(to)+'">'+(k?art(k):icon('arrow'))+'<span>'+escapeText(label)+sample+'</span></a>'
  }).join('')
 }
 for(const item of full){
  if(!q&&(item.rank||item.external))continue
  if(!parts.every(part=>item.hay.includes(part)||item.titles.some(title=>title.includes(part))))continue
  if(q&&item.rank&&!parts.some(part=>item.hay.includes(part)))continue
  const score=item.rank===1&&canon(item.label.split(' · ').at(-1))===q?1.5:!item.rank&&canon(NAMES[item.k]||item.label)===q?-1:!item.rank&&item.titles.includes(q)?0:!item.rank&&item.titles.some(title=>title.includes(q))?1:canon(item.label).includes(q)?2+item.rank:5+item.rank
  out.push({...item,score})
 }
 out.sort((a,b)=>a.score-b.score)
 const dedup=new Map()
 for(const item of out){
   if(!dedup.has(item.uid)||item.k===key)dedup.set(item.uid,item)
 }
 let guides=[]
 if(q){
   loadGuide()
   guides=(catalog||[]).filter(r=>parts.every(p=>r.hay.includes(p))).sort((a,b)=>Number(canon(b.label).includes(q))-Number(canon(a.label).includes(q))).slice(0,10)
 }
 const matches=[...dedup.values()]
 const rows=show(matches,tr('世界志与人物志','World and characters')),guide=show(guides,tr('攻略','Guide'))
 box.innerHTML=(rows+guide)||tr('未找到相关条目','No results found')
 box.scrollTop=0
}
function search(){
 if(!full)buildIndex()
 dialog(searchLabel,'<input type="search" autocomplete="off" placeholder="'+tr('搜索世界志、人物志和攻略','Search the world, characters and guide')+'" aria-label="'+searchLabel+'"><div id="results"></div>','finder')
 results();const input=$('#drawer input');input.oninput=results;input.focus({preventScroll:true})
}

function onBackdrop(e){
 if(e.target!==modal)return false
 const r=modal.getBoundingClientRect()
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
}
// A drag can end in a click when the background cannot scroll.
let backdropTap=null
modal.addEventListener('pointerdown',e=>{
 backdropTap=modal.classList.contains('finder')&&onBackdrop(e)?[e.clientX,e.clientY]:null
})
function checkDrag(e){
 if(backdropTap&&Math.hypot(e.clientX-backdropTap[0],e.clientY-backdropTap[1])>8)backdropTap=null
}
modal.addEventListener('pointermove',checkDrag)
modal.addEventListener('pointerup',checkDrag)
modal.addEventListener('pointercancel',()=>{backdropTap=null})
function navigate(h){if(modal.open)modal.close();if(location.hash===h)route();else location.hash=h}
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a&&a.getAttribute('href').startsWith('#')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault()
  if(a.closest('#groups')&&a.hash==='#'+key){$('.topic button.current').focus({preventScroll:true});return}
  if(a.closest('.library')&&a.hash==='#'+key){modal.close();if(!guide)revealPerson(rail.querySelector('[aria-current]'),true);return}
  navigate(a.hash);return}
 if(onBackdrop(e)&&(!modal.classList.contains('finder')||backdropTap))modal.close()
 const b=e.target.closest('button');if(!b)return
 let d=b.dataset
 if(b.id==='people'||b.id==='directory')directory()
 if(b.id==='close')modal.close()
 if(b.id==='settings')settings()
 if(b.id==='navpick')dialog(tocLabel,'<nav class="toc">'+nav(true)+'</nav>')
 if(b.id==='find')search()
 if(b.id==='bios')directory(true)
 if(b.dataset.plate)guide?.plate(b.dataset.plate)

 if(d.ref)dialog(tr('出处','Source')+' ['+d.ref+']','<p>'+refs[d.ref-1]+'</p><small>'+SITE+' · '+VERSION+'</small>')
 if(d.back){const el=$('#cite'+d.back);if(el.closest('details'))el.closest('details').open=true;go('cite'+d.back)}

 if(d.setting){state[d.setting]=d.setting==='theme'?d.v:JSON.parse(d.v);style();save(d.setting);settings();progress()
   $('#drawer [data-setting="'+d.setting+'"][aria-pressed=true]').focus({preventScroll:true})}
 if(d.other&&selected!==d.other){
   selected=d.other
   const top=scrollY
   history.replaceState(null,'','#'+key+'/bond/'+selected)
   render()
   $('[data-other="'+selected+'"]').focus({preventScroll:true})
   if(scrollY!==top)window.scrollTo(0,top)
 }
})
modal.onclose=()=>{if(!modal.open)$('#drawer').replaceChildren()}
document.addEventListener('keydown',e=>{if(e.key==='/'&&!document.querySelector('dialog[open]')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();search()}})
history.scrollRestoration='manual'
addEventListener('scroll',progress,{passive:true})
addEventListener('hashchange',route)
addEventListener('resize',()=>{placeCard();progress()})
document.addEventListener('toggle',progress,true)
route()


})()
