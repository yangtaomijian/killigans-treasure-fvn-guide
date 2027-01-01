;(() => {
'use strict'
const {people,pairs,topics:readings,regions,journeys,headings,hints}=window.ktCast
const root=document.documentElement, en=root.lang==='en'
const tr=(a,b)=>en?b:a
const system=matchMedia('(prefers-color-scheme:dark)')
const $=s=>document.querySelector(s), main=$('main'), popup=$('#regions'), keys=Object.keys(people)
const ico=id=>'<svg aria-hidden="true" class="ico"><use href="#'+id+'"/></svg>'
const face=id=>'<svg aria-hidden="true" class="sprite" viewBox="0 0 64 64"><use href="#face-'+id+'" width="64" height="64"/></svg>'
const source=s=>'<details class="source"><summary>'+ tr('出处','Sources') + ' '+ico('down')+'</summary><div>'+s+'</div></details>'
const nameLink=(id,from='')=>'<a class="name" href="#'+id+(from?'-'+from:'')+'">'+face(id)+people[id].name+ico('arrow')+'</a>'
function scene(k){
 const ticks=Array.from({length:60},(_,i)=>'<path transform="rotate('+6*i+' 140 119)" d="M140 19v'+(i%5?4:10)+'"/>').join('')
 const trees=[0,10,24,41,48,66,80,111,158,192,200,215,240,254,267,280].map((x,i)=>'<path transform="translate('+x+' 245) scale('+(.46+Math.abs(140-x)/195+(i%3)*.21)+')" d="M0-54 -7-35 -4-36 -12-20 -7-22 -17 0H17L7-22 12-20 4-36 7-35Z"/>').join('')
 const coast=['izashi','banni'].includes(k)
 const waves=Array.from({length:4},(_,i)=>'<path transform="translate('+(i%2?-18:0)+' '+(168+18*i)+')" fill="#071927" opacity=".'+(i+2)+'" d="M0 0'+'q15 -10 30 0t30 0'.repeat(6)+'v100H0Z"/>').join('')
 return '<div class="art"><svg aria-hidden="true" viewBox="0 0 280 238" preserveAspectRatio="xMidYMid slice" class="sky"><g stroke="currentColor" opacity=".55" fill="none"><circle cx="140" cy="119" r="91"/><circle cx="140" cy="119" r="83" opacity=".42"/>'+ticks+'</g><g fill="currentColor"><path d="M140 7l4 12-4 11-4-11zM26 119l13-4 10 4-10 4zm228 0-13-4-10 4 10 4z"/></g>'+(coast?waves:'<path fill="#17132a" opacity=".22" d="M0 121l43 47 16-9 62 45 66-26 23-28 11 10 40-48 19 18v108H0z"/><path fill="#171526" opacity=".32" d="M0 137l56 44 23 3 58 38 41-22 43-10 59-44v92H0z"/><g fill="#100f18" opacity=".54">'+trees+'</g>')+'</svg>'+face(k)+'</div>'
}
const tabKey='kt.profiles.tab.v1'
let saved={}
try{saved=JSON.parse(sessionStorage.getItem(tabKey)||'{}')||{}}catch{}
const stops=[0,1,2,3,3.5,4,5,6,7]
regions[3.5]='???'
let level=stops.includes(saved.level)?saved.level:0
let opened=new Set(Array.isArray(saved.opened)?saved.opened:[]),active='killigan',target='macsen',topic=0,compare=false

let profileAnchor=active, pendingTopic=''
function save(){try{sessionStorage.setItem(tabKey,JSON.stringify({level,opened:[...opened]}))}catch{}}
const visible=(id,n,opt)=>level===7||opened.has(id)||(!opt&&n<=level)
function gate(id,n,opt,label){
 const route=branchLabel(id)
 const hint=route||regions[n]+(opt?tr(' · 可选',' · Optional'):'')
 return '<button class="gate" data-reveal="'+id+'">'+ico('lock')+'<span>'+label+'</span><small>'+hint+' · '+ tr('剧透','Spoilers') + '</small>'+ico('down')+'</button>'
}
function closeOne(id){return opened.has(id)?'<button class="hide" data-hide="'+id+'">'+ tr('收起剧透','Hide spoilers') + '</button>':''}
const branchLabel=id=>id==='t15'?tr('斯派斯港 · 林间小路','Spiceport · Forest'):id==='t16'?tr('斯派斯港 · 广场','Spiceport · Plaza'):''
const related=k=>keys.filter(v=>pairs.some(([x,y])=>x===k&&y===v||y===k&&x===v))
const indexTitle=document.title
// IDs 27–30 are published links to character journeys, not reading indices.
const journeyKeys=Object.keys(journeys)
const topics=[...readings.slice(0,27),...journeyKeys.map(()=>null),...readings.slice(27)]
const recommended={
 killigan:[0,8,9,22,24],macsen:[3,5,8,12,23],taavi:[5,6,21,25],zhokhar:[4,6,8,15,26],
 cabotte:[8,9,10],cookie:[11,12],banni:[13,16,25],izashi:[14,17,26],ray:[18,19,20,21],dion:[23,25,26]
}
topics.forEach((row,i)=>{
 if(i<31)return
 for(const [id] of row[3])(recommended[id]??=[]).push(i)
})
const defaults={komoli:'binini',binini:'komoli',elise:'macsen',guster:'komoli',riff:'sierra',sierra:'riff',ray:"killigan",dion:"killigan",banni:'izashi',izashi:'banni',cookie:'killigan',cabotte:'killigan'}
function byRegion(rows,fn){
 return rows.map((row,i)=>[row,i]).sort(([a],[b])=>a[0]-b[0]).map(([row,i])=>fn(row,i))
}
function relation(){
 const idx=pairs.findIndex(([x,y])=>x===active&&y===target||y===active&&x===target)
 const [x,y,rows,kind]=pairs[idx],other=people[target].name

 const indirect=kind==='reference'
 const flip=indirect?tr(other+' 的相关记述','Accounts of '+other):tr('从 '+other+' 这边看',other+'’s perspective')
 const content=byRegion(rows,([n,title,s,l,r,opt],i)=>{
  const id='p'+idx+'-'+i
  if(!visible(id,n,opt))return gate(id,n,opt,headings[idx][i])
  return '<div class="branch">'+(opt?'<div class="stage">'+opt+'</div>':'')+'<h3>'+title+'</h3><p>'+(x===active?l:r)+'</p><details class="flip"><summary class="turn">'+ico('down')+flip+'</summary><div class="other"><p>'+(x===active?r:l)+'</p></div></details>'+source(s)+closeOne(id)+'</div>'
 }).join('')
 return '<div class="relpick"'+(related(active).length===1?' hidden':'')+'>'+related(active).map(k=>'<button data-target="'+k+'" aria-pressed="'+(target===k)+'">'+face(k)+people[k].name+'</button>').join('')+'</div><div class="box">'+nameLink(target,active)+(indirect?'<div class="stage">'+tr('相关记述','Related accounts')+'</div>':'')+content+'</div>'
}

function list(k,notes){
 return byRegion(people[k][notes?'notes':'entries'],([n,title,s,body,opt],i)=>{
 const id=k+(notes?'n':'e')+i
 if(!visible(id,n,opt))return gate(id,n,opt,hints[k][Number(notes)][i])
 return '<div class="'+(notes?'note':'entry')+'">'+(notes?'<div class="stage">'+title+'</div>':'<h3>'+title+'</h3>')+(opt?'<div class="stage">'+opt+'</div>':'')+'<p>'+body.replaceAll('\n','<br>')+'</p>'+source(s)+closeOne(id)+'</div>'
 }).join('')
}
function companions(k){
 const others=people[k].others
 if(!others)return ''
 return '<div class="kin"><h3>'+ tr('神殿里的人','At the temple') + '</h3>'+Object.entries(others).map(([id,o])=>{
 const key='extra-'+id
 if(!visible(key,3.5))return gate(key,3.5,'',o.name)
 return '<div class="branch"><h3>'+o.name+'</h3>'+o.rows.map(([n,t,s,b])=>'<p>'+b+'</p>'+source(s)).join('')+closeOne(key)+'</div>'
 }).join('')+'</div>'
}
function profile(k){
 const d=people[k]
 return '<nav class="nav" aria-label="'+ tr('人物','Characters') + '">'+keys.map(v=>'<a data-c="'+v+'" href="#'+v+'" '+(k===v?'aria-current="page"':'')+'>'+face(v)+people[v].name+'</a>').join('')+'</nav>'+
 '<div class="layout" data-c="'+k+'"><aside><div class="card">'+scene(k)+'<dl>'+d.facts.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></div><div class="links">'+[['links',tr('人物关系','Relationships')],['notes',tr('Killigan 的笔记','Killigan’s notes')],['daily',tr('日常与经历','Life and interests')]].filter(([id])=>id!=='notes'||d.notes.length).map(([id,label])=>'<button class="jump" data-jump="'+id+'">'+label+ico('down')+'</button>').join('')+'</div></aside>'+
 '<article><section class="article"><div class="introbar"><div class="meta"><b>'+d.town+'</b> · Public v0.58c</div>'+source(d.src)+'</div><h1>'+ (d.full||d.name)+'</h1>'+d.intro.map(t=>'<p>'+t+'</p>').join('')+(journeys[k]?'<a class="trail path more" href="#compare-'+(27+journeyKeys.indexOf(k))+'">'+ico('map')+tr('沿途变化 · ','Along the way · ')+journeys[k][0]+ico('arrow')+'</a>':k==='ray'||k==='dion'?'<a class="trail more" href="#compare-'+(k==='ray'?22:24)+'">'+ico('pair')+tr('前后对读 · ','Then and now · ')+(k==='ray'?tr('宽恕','Forgiveness'):tr('同族','Kinship'))+ico('arrow')+'</a>':'')+'</section>'+
 '<section class="article" id="links"><h2>'+ tr('人物关系','Relationships') + '</h2><div id="relation">'+relation()+'</div>'+companions(k)+'<div class="cross">'+recommended[k].map(i=>'<a class="more" href="#compare-'+i+'">'+ico('pair')+tr('人物对读 · ','Compare · ')+topics[i][1]+ico('arrow')+'</a>').join('')+'</div></section>'+
 (d.notes.length?'<section class="article" id="notes"><h2 class="paperhead">'+ico('pen')+'Killigan'+ tr(' 的笔记','’s notes') + '</h2><div class="notes">'+list(k,true)+'</div><p class="tip">'+(k==="ray"?tr('Killigan 把这段经历记在图鉴的魔法篇里。','Killigan recorded this experience in the Magic section of his Codex. '):tr('节译自游戏内的图鉴（Codex）。','Adapted from Killigan’s Codex. '))+(d.notes.some(v=>v[3].includes('<del>'))?tr('划线处是 Killigan 后来改过的字句。','Crossed-out words show where he revised his notes.'):'')+'</p></section>':'')+
 '<section class="article" id="daily"><h2>'+ tr('日常与经历','Life and interests') + '</h2>'+list(k,false)+'</section></article></div>'
}
const groups=[[tr('沿途变化','Along the way'),[27,28,29,30]],
 [tr('学院与公会','Academies and Guild'),[31,32,33,34,35,36,37,41]],
 [tr('红根镇','Redroot'),[38,39,40]],
 [tr('旅伴日常','Companions'),[0,1,2,3,4,5,6,7,8]],[tr('商队见闻','Caravan'),[9,10,11,12]],[tr('斯派斯港','Spiceport'),[13,14,15,16,17]],[tr('前后对读','Then and now'),[18,19,20,21,22,23,24,25,26]]]
function journey(k,nav){
 const [title,rows]=journeys[k]
 const pick=journeyKeys.map((key,i)=>'<a class="topic" href="#compare-'+(27+i)+'" '+(key===k?'aria-current="page"':'')+'>'+face(key)+people[key].name+'</a>').join('')
 const entries=rows.map(([n,t,s,body,opt],i)=>{
  const id='arc-'+k+'-'+i
  const visibleRow='<div class="milestone"><div class="stage">'+regions[n]+(opt?' · '+opt:'')+'</div><h3>'+t+'</h3><p>'+body+'</p>'+source(s)+closeOne(id)+'</div>'
  return '<li>'+(visible(id,n,opt)?visibleRow:gate(id,n,opt,({killigan:[tr('林场','Lumberyard'),tr('手工课','Crafts'),tr('树下','Under the tree'),tr('湖边','By the lake')],macsen:[tr('学院','Academy'),tr('雨中','Rain'),tr('山路','Mountain trail'),tr('夜谈','Evening talk'),tr('街头','Streets')],taavi:[tr('书信','Letter'),tr('营火旁','Campfire'),tr('船边','By the ship'),tr('晚饭前','Before dinner')],zhokhar:[tr('竞技会','Summit'),tr('哨站','Outpost'),tr('树下','Under the tree'),tr('船上','Aboard ship'),tr('海滩','Beach'),tr('湖边','By the lake'),tr('节日前夜','Festival eve')]})[k][i]))+'</li>'
 }).join('')
 return '<div class="compare" data-c="'+k+'"><h1>'+ tr('人物对读','Compare') + '</h1>'+nav+'<nav class="topics journeyNav" aria-label="'+ tr('沿途变化','Along the way') + '">'+pick+'</nav><section class="read"><h2>'+title+'</h2><ol class="journey">'+entries+'</ol>'+nameLink(k)+'</section><a class="more" href="#'+active+'-'+target+'">'+ico('back')+tr('返回 '+people[active].name+' 的资料','Back to '+people[active].name)+'</a></div>'
}
function comparison(){
 const group=groups.find(([,items])=>items.includes(topic))
 const nav='<nav aria-label="'+ tr('对读分组','Groups') + '" class="groups">'+groups.map(g=>'<a '+(g===group?'aria-current="page"':'')+' href="#compare-'+(g===group?topic:g[1][0])+'">'+g[0]+'</a>').join('')+'</nav>'
 if(!topics[topic])return journey(journeyKeys[topic-27],nav)
 const [n,tag,title,cards,opt,preview]=topics[topic],id='t'+topic
 const unlocked=visible(id,n,opt)
 // A preview lists the earlier region and the number of cards safe to show there.
 const partial=!unlocked&&preview&&level>=preview[0]
 const shown=partial?cards.slice(0,preview[1]):cards
 const body=partial||unlocked?'<h2>'+title+'</h2>'+(opt?'<div class="sub">'+opt+'</div>':'')+'<div class="cards" style="--n:'+shown.length+'">'+shown.map(([k,s,t,when])=>'<section data-c="'+k+'">'+nameLink(k)+(when?'<div class="when">'+when+'</div>':'')+'<p>'+t+'</p>'+source(s)+'</section>').join('')+'</div>'+(partial?gate(id,n,opt,tr('后续对读','Later encounters')):closeOne(id)):gate(id,n,opt,tr('展开本组对读','Read comparison'))
 return '<div class="compare" data-c="all"><h1>'+ tr('人物对读','Compare') + '</h1>'+nav+'<nav class="topics" aria-label="'+ tr('主题','Topics') + '">'+group[1].map(i=>{const [n,label,,,opt]=topics[i];return '<a class="topic" href="#compare-'+i+'" '+(topic===i?'aria-current="page"':'')+'>'+(!visible('t'+i,n,opt)?ico('lock'):'')+label+'</a>'}).join('')+'</nav><section class="read">'+body+'</section><a class="more" href="#'+active+'-'+target+'">'+ico('back')+tr('返回 '+people[active].name+' 的资料','Back to '+people[active].name)+'</a></div>'
}
function quick(){
 const label=compare?tr('人物对读','Compare'):people[active].name
 document.body.classList.toggle('down',scrollY>145)
 if($('#picker').textContent!==label)$('#picker').innerHTML=label+ico('down')
}
function progress(){
 quick()
 const max=document.documentElement.scrollHeight-innerHeight
 $('#bar').hidden=!$('#showProgress').checked||max<innerHeight*.45
 $('#bar').setAttribute('aria-valuenow',Math.round(100*Math.min(1,Math.max(0,scrollY/Math.max(max,1)))))
 $('#bar').style.transform='scaleX('+(max>30?Math.max(0,Math.min(scrollY/max,1)):0)+')'
}
function render(){
 document.title=!location.hash?indexTitle:(compare?tr('人物对读','Compare'):people[active].name)+tr(' · Killigan’s Treasure 人物志',' · Killigan’s Treasure Cast')
 $('#region').innerHTML=ico('map')+'<span>'+(level===7?tr('全部剧透','All spoilers'):level?regions[level]:tr('剧透保护','Spoilers'))+'</span>'+ico('down')
 $('#region').setAttribute('aria-label',tr('剧透保护 · ','Spoilers · ')+(regions[level]||tr('全部剧透','All spoilers')))
 $('#modes').innerHTML='<a href="#'+profileAnchor+'" '+(!compare?'aria-current="page"':'')+'>'+ico('book')+tr('人物资料','Profiles') + '</a><a href="#compare-'+topic+'" '+(compare?'aria-current="page"':'')+'>'+ico('pair')+tr('人物对读','Compare') + '</a>'
 $('#language').hash=location.hash
 main.innerHTML=compare?comparison():profile(active)
 progress()
}
function route(){
 const [k,v]=location.hash.slice(1).split('-')
 compare=k==='compare'
 if(compare)topic=Number.isInteger(+v)&&groups.some(g=>g[1].includes(+v))?+v:0
 else {
  active=keys.includes(k)?k:keys[0]
  target=related(active).includes(v)?v:defaults[active]||related(active)[0]
  profileAnchor=v===target?active+'-'+target:active
 }
 render()
 if(!compare&&v===target)$('#links').scrollIntoView()
 else if(compare&&pendingTopic===location.hash)$('.read').scrollIntoView()
 else scrollTo(0,0)
 pendingTopic=''
 requestAnimationFrame(progress)
}
const titlebar=text=>'<div class="ds"><h2 id="dialogtitle">'+text+'</h2><button aria-label="'+ tr('关闭','Close') + '" data-dismiss>'+ico('cross')+'</button></div>'
function settings(){
 popup.innerHTML=titlebar(tr('已读完的地区','Last region completed'))+'<p>'+ tr('可选分支需单独展开，切换地区后自动收起。进度仅在当前标签页有效。','Your choice applies only to this tab. Changing regions hides any optional scenes you opened.') + '</p>'+stops.map(i=>'<button class="choice" aria-pressed="'+(i===level)+'" data-level="'+i+'"><span>'+(regions[i]||tr('显示全部剧透','Show all spoilers'))+'</span><small>'+({0:tr('隐藏后续剧情','Hide later events'),1:tr('含红根镇荒野','Includes Redroot Wilds'),3:tr('至第 10 天','Through Day 10'),3.5:tr('含回到平原','Includes the return to the plains'),6:tr('至第 13 天','Through Day 13'),7:tr('含全部分支','All branches')}[i]||'')+'</small>'+(i===level?ico('check'):'')+'</button>').join('')
 if(!popup.open)popup.showModal()
 popup.querySelector('[aria-pressed=true]').focus()
}
function setLevel(i){
 if(popup.open)popup.close()
 const section=[...document.querySelectorAll('.article,.read')].filter(t=>t.id||t.classList.contains('read')).findLast(t=>t.getBoundingClientRect().top<=135)
 level=i;opened.clear();save();render()
 if(section)$(section.id?'#'+section.id:'.read').scrollIntoView()
}
popup.onclick=e=>{
 const b=e.target.closest('button')
 if(!b){if(e.target===popup){const r=popup.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()}return}
 if(b.hasAttribute('data-dismiss'))return popup.close()
 if(b.hasAttribute('data-back'))return settings()
 if(b.hasAttribute('data-confirm'))return setLevel(7)
 if(+b.dataset.level===level&&!opened.size)return popup.close()
 if(+b.dataset.level!==7)return setLevel(+b.dataset.level)
 popup.innerHTML=titlebar(tr('显示全部剧透？','Show all spoilers?'))+'<p>'+ tr('人物资料、笔记和对读会显示所有地区的剧情及可选分支。关闭当前标签页后恢复保护。</p><div class="acts"><button data-back>取消</button><button class="yes" data-confirm>显示剧透','Profiles, notes and comparisons will reveal every region and optional branch until you close this tab.</p><div class="acts"><button data-back>Cancel</button><button class="yes" data-confirm>Show spoilers') + '</button></div>'
 $('[data-back]').focus()
}
main.onclick=e=>{
 const b=e.target.closest('button')
 if(!b){
  const a=e.target.closest('a')
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const toRead=a.matches('.topic,.more[href^="#compare-"]')&&matchMedia('(max-width:780px)').matches
  if(a.hash===location.hash){
   e.preventDefault()
   if(toRead)$('.read').scrollIntoView()
   else scrollTo(0,0)
  }else if(toRead)pendingTopic=a.hash
  return
 }
 const {target:t,jump,reveal,hide}=b.dataset
 if(t){target=t;profileAnchor=active+'-'+t;$('#modes a').hash=profileAnchor;try{history.replaceState(null,'','#'+profileAnchor)}catch{}$('#language').hash=location.hash;$('#relation').innerHTML=relation();$('[data-target="'+t+'"]').focus({preventScroll:true});progress()}
 if(jump)$('#'+jump).scrollIntoView()
 if(reveal||hide){
 const id=reveal||hide, top=(hide?b.parentElement:b).getBoundingClientRect().top
 if(reveal)opened.add(id);else opened.delete(id)
 const expanded=Array.from(main.querySelectorAll('details[open]')).map(el=>el.textContent)
 save();render()
 main.querySelectorAll('details').forEach(el=>{if(expanded.includes(el.textContent))el.open=true})
 const focus=$('[data-'+(reveal?'hide':'reveal')+'="'+id+'"]')
 if(focus){const item=reveal?focus.parentElement:focus;scrollBy(0,item.getBoundingClientRect().top-Math.max(top,$('header').offsetHeight+8));focus.focus({preventScroll:true})}
 }
}

$('#reset').onclick=()=>{setLevel(0);scrollTo(0,0);$('#region').focus({preventScroll:true})}
$('#region').onclick=settings
if('scrollRestoration' in history)history.scrollRestoration='manual'
addEventListener('hashchange',route)
addEventListener('resize',progress)
addEventListener('scroll',progress,{passive:true})
document.addEventListener('toggle',progress,true)
const displayKey='carambi.display.v1.kt', themeKey='quarto-color-scheme'

const fallback=new Map()
function read(key){
 if(fallback.has(key))return fallback.get(key)
 try{return localStorage.getItem(key)}catch{return null}
}
function store(key,value){
 try{
  if(value===null)localStorage.removeItem(key)
  else localStorage.setItem(key,value)
  fallback.delete(key)
 }catch{
  fallback.set(key,value)
  $('#status').textContent=tr('设置仅在本页生效','Settings apply to this page only')
  setTimeout(()=>$('#status').textContent='',2500)
 }
}
function display(){
 try{
  const d=JSON.parse(read(displayKey))
  if(d && typeof d==='object' && !Array.isArray(d))return d
 }catch{}
 return {}
}
function saveSetting(key,value){
 if(key==='theme')store(themeKey,value==='auto'?null:value)
 else store(displayKey,JSON.stringify({...display(),[key]:value}))
}
function appearance(){
 const pref={...display(),theme:read(themeKey)}
 const light=pref.theme==='default'||(pref.theme!=='alternate'&&!system.matches)
 root.classList.toggle('light',light)
 for(const field of document.querySelectorAll('[data-setting]')){
  const key=field.dataset.setting
  const value=pref[key]||(key==='theme'?'auto':'default')
  for(const b of field.querySelectorAll('button'))b.setAttribute('aria-pressed',b.value===value)
  if(key!=='theme'){
   if(value==='default')delete root.dataset[key]
   else root.dataset[key]=value
  }
 }
 $('#showProgress').checked=pref.progress!==false
 progress()
}
$('#settings').onclick=()=>{
 $('#sample').textContent=people[active].intro[0].split(en?/(?<=\.) /:/(?<=。)/)[0]
 $('#options').showModal()
}
$('#options').onclick=e=>{
 const field=e.target.closest('fieldset')
 if(!field||!e.target.matches('button'))return
 saveSetting(field.dataset.setting,e.target.value)
 appearance()
}
$('#showProgress').onchange=e=>{saveSetting('progress',e.target.checked);progress()}

system.addEventListener('change',appearance)
window.addEventListener('storage',e=>{if(!e.key||[displayKey,themeKey].includes(e.key))appearance()})
for(const d of document.querySelectorAll('dialog:not(#regions)')){
 d.addEventListener('click',e=>{
  if(e.target.closest('.dismiss'))d.close()
  if(e.target!==d)return
  const r=d.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
}
$('#picker').onclick=()=>{
 $('#entries').innerHTML=keys.map(k=>'<a '+(!compare&&k===active?'aria-current="page"':'')+' href="#'+k+'">'+face(k)+people[k].name+'</a>').join('')+
 '<a href="#compare-'+topic+'">'+ico('pair')+tr('人物对读','Compare')+'</a>'
 $('#directory').showModal()
}
$('#entries').onclick=e=>{
 const a=e.target.closest('a')
 if(!a)return
 $('#directory').close()
 if(a.hash===location.hash){e.preventDefault();scrollTo(0,0)}
}
appearance()
route()
const index=$('#cast-index')
document.body.classList.add('reader-ready')
index.open=false
for(const item of index.querySelectorAll('li[id]'))item.removeAttribute('id')
index.addEventListener('click',e=>{
 const link=e.target.closest('a')
 if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 index.open=false
 if(link.hash===location.hash){e.preventDefault();scrollTo(0,0)}
})
new ResizeObserver(progress).observe(document.body)
})();
