const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const en=document.documentElement.lang==='en', tr=(zh,eng)=>en?eng:zh
try{
 const scheme=localStorage.getItem('quarto-color-scheme')
 if(['alternate','default'].includes(scheme))document.body.dataset.theme=scheme
}catch{}
const view=$('#window'),chart=$('#chart'),points=$('#points'),info=$('#info'),layer=$('#layer'),menu=$('#search')
const book={...places,...rocks,...Object.fromEntries(stages.map(s=>[s.id,s]))}
let lastPlace='aris',current,mode,scale,z=1,cx=641,cy=339,w,h

function placePins(){
 const stack=[]
 // Reserve the selected location and omit only overlapping controls when zoomed out.
 const keys=[current.id,...main,...Object.keys(places)]
 for(const id of new Set(mode==='stones'?Object.keys(rocks):mode==='places'?keys:[])){
  const t=book[id]
  if(stack.some(s=>Math.hypot(t.x-s.x,t.y-s.y)*scale<(w<600?34:38)))continue
  stack.push(t)
 }
 const old=points.querySelector(':focus')?.dataset.id
 stack.sort((a,b)=>a.y-b.y||a.x-b.x)
 const newKey=stack.map(t=>t.id).join('|')
 if(points.dataset.ids!==newKey){
 points.dataset.ids=newKey
 points.innerHTML=stack.map(t=>'<button data-id="'+t.id+'" aria-label="'+t.name+'" class="'+(mode==='stones'?'rock':'pin')+(t.land?' land':'')+(main.includes(t.id)?'':' secondary')+'" style="left:'+t.x/12.8+'%;top:'+t.y/7.2+'%"><span>'+t.name+'</span></button>').join('')
 if(old)points.querySelector('[data-id="'+old+'"]')?.focus({preventScroll:true})
 }
 for(const b of points.children){const on=b.dataset.id===current.id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)}
}
function limit(a,lo,hi){return lo>=hi?(lo+hi)/2:Math.min(hi,Math.max(lo,a))}
function draw(){
 w=view.clientWidth;h=view.clientHeight
 scale=Math.min(w/858,h/698)*z
 cx=limit(cx,209+w/2/scale,1073-w/2/scale);cy=limit(cy,-32+h/2/scale,710-h/2/scale)
 Object.assign(chart.style,{width:1280*scale+'px',height:720*scale+'px',left:w/2-cx*scale+'px',top:h/2-cy*scale+'px'})
 view.style.cursor=z>1?'grab':'default'
 $('#minus').disabled=z<=1;$('#plus').disabled=z>=5
 placePins()
}
function reset(){cx=641;cy=339;z=1;draw()}
function zoom(v,x=w/2,y=h/2){
 const next=limit(v,1,5)
 cx+=(x-w/2)*(1-z/next)/scale;cy+=(y-h/2)*(1-z/next)/scale
 z=next;draw()
}
function render(id,focus=false){
 if(id==='nal')id='naladzir'
 if(id==='rust')id='rustheath'
 if(id==='terzia')id='ruins'
 current=Object.hasOwn(book,id)?book[id]:places.aris
 const t=current; id=t.id
 if(Object.hasOwn(places,t.id))lastPlace=t.id
 const prev=mode;mode=t.key!==undefined?'path':Object.hasOwn(rocks,t.id)?'stones':'places'
 for(const b of $$('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===mode)
 layer.hidden=mode==='places';layer.className=mode==='path'?'route':''
 if(!layer.hidden)layer.src=mode==='stones'?art.dreadstones:art[t.key]
 $('#legend').innerHTML=mode==='places'?en?'<b>Settlements</b><b class=land>Terrain</b><small>Zoom in for more places</small>':'<b>城镇与遗址</b><b class=land>地貌</b><small>放大查看更多地点</small>':mode==='stones'?tr('阿瑞斯第 11 天 · 宴会地图','Aris · Day 11'):tr('光迹指向的路线','Glowing trail')
 const labels=en?['Redroot','Start','Forks','Aris','Plains','Vale','Port','Grove']:['红根镇','启程','岔路','阿瑞斯','平原','盾落谷','港外','森林']
 const steps=mode==='path'?'<div class="steps">'+stages.map((v,i)=>'<button data-id="'+v.id+'" aria-pressed="'+(v===t)+'" aria-label="'+(i+1)+' · '+v.name+'">'+labels[i]+'</button>').join('')+'</div>':''
 const localNotes={
   aris:[tr('卷轴与符文 · 宿舍的石门','Scrolls and runes · The dormitory door'),'scrolls/r3'],redroot:[tr('卷轴与符文 · Sierra 的卷轴','Scrolls and runes · Sierra’s scroll'),'scrolls/r0'],
   spice:[tr('卷轴与符文 · 传讯瓶','Scrolls and runes · Messaging bottles'),'scrolls/r8'],grove:[tr('卷轴与符文 · 装备箱','Scrolls and runes · The equipment chest'),'scrolls/r6']
 }[id]
 const localLink=localNotes?'<a class="link" href="world.html#'+localNotes[1]+'">'+localNotes[0]+' <span>↗</span></a>':''
 const links=t.links.map(k=>'<a class="link" href="'+(places[k]?'#'+k:'world.html#'+k)+'">'+names[k]+' <span>'+(places[k]?tr('定位','Locate'):'↗')+'</span></a>').join('')
 const friends=t.who.map(n=>'<a href="profiles.html#'+n.toLowerCase()+'"><img src="'+art.faces[n.toLowerCase()]+'" width="27" height="27" alt="">'+n+' ↗</a>').join('')
 const label=t.to===id?tr('阅读条目','Read the entry'):mode==='stones'?tr('查看巨石记载','Read about the stone'):mode==='path'?tr('查看这段行程','Read about this leg'):tr('查看相关记载','Read more')
 const pic=art[id]?'<img class=view alt="'+t.name+'" src="'+art[id]+'">':''
 const stepFocus=document.activeElement.closest('.steps')
 info.innerHTML=pic+'<div class=kicker>'+t.type+'</div><h2>'+t.name+(t.en?'<span>'+t.en+'</span>':'')+'</h2>'+steps+'<p>'+t.desc+'</p><a id=read href="world.html#'+t.to+'">'+label+'<span>→</span></a><h3>'+tr('相关条目','Related entries')+'</h3>'+links+localLink+(friends?'<h3>'+tr('相关人物','Characters')+'</h3><div class=friends>'+friends+'</div>':'')
 if(stepFocus)$('#info [aria-pressed=true]')?.focus({preventScroll:true})
 $('aside').scrollTop=0
 document.title=t.name + tr(' · 大陆地图',' · World Map') + ' · Killigan’s Treasure'
 if(prev!==mode)reset()
 if(focus&&t.x){cx=t.x;cy=t.y;z=Math.max(z,Math.min(3.5,1.25/scale*z))}
 if(z>1&&t.x&&(Math.abs(t.x-cx)*scale>w/2-68||Math.abs(t.y-cy)*scale>h/2-52)){cx=t.x;cy=t.y}
 draw()
}
function choose(id,pan=false){
 history.replaceState(null,'','#'+id)
 render(id,pan)
}
$('#fit').onclick=reset;$('#minus').onclick=()=>zoom(z/1.48);$('#plus').onclick=()=>zoom(z*1.48)
for(const b of $$('[data-tab]'))b.onclick=()=>choose(({places:lastPlace,stones:'west',path:'stage9'})[b.dataset.tab])
function find(){
 const q=$('#q').value.trim().toLowerCase()
 $('#list').innerHTML=[[tr('城镇与地理','Places'),places],[tr('巨石','Dreadstones'),rocks]].map(([section,obj])=>{
 const items=Object.values(obj).filter(t=>[t.name,t.en,t.type].join(' ').toLowerCase().includes(q))
 return items.length?'<h3>'+section+'</h3>'+items.map(t=>'<button class=link data-id="'+t.id+'">'+t.name+'<span>'+(t.en||'')+'</span></button>').join(''):''
 }).join('')||tr('<p>没有匹配的地点</p>','<p>No places found</p>')
 $('#list').scrollTop=0
}
$('#q').oninput=find
$('#q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#list button')?.click()}}
$('#menu').onclick=()=>{$('#q').value='';find();menu.showModal();$('#q').focus()}
let moved=false
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-id]')
 if(!b)return
 if(points.contains(b)&&moved&&e.detail)return
 const pan=menu.open
 if(pan)menu.close()
 choose(b.dataset.id,pan)
 if(!pan&&b.classList.contains('pin'))points.querySelector('[data-id="'+current.id+'"]')?.focus({preventScroll:true})
})
window.onhashchange=()=>{render(location.hash.slice(1),true);window.scrollTo(0,0)}
const touches=new Map()
function measure(){
 const [a,b=a]=Array.from(touches.values())
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
}
view.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 if(!touches.size)moved=false
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 e.target.setPointerCapture(e.pointerId)
})
view.addEventListener('pointermove',e=>{
 if(!touches.has(e.pointerId))return
 const a=measure(),t=touches.get(e.pointerId)
 if(!moved&&touches.size===1&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<4)return
 moved=true
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const b=measure(),r=view.getBoundingClientRect()
 cx-=(b.x-a.x)/scale;cy-=(b.y-a.y)/scale
 if(a.d)zoom(z*b.d/a.d,b.x-r.left,b.y-r.top);else draw()
})
for(const ev of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(ev,e=>touches.delete(e.pointerId))
view.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault()
 const r=view.getBoundingClientRect()
 zoom(z*Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top)
},{passive:false})
view.onkeydown=e=>{
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(d){e.preventDefault();cx+=d[0]*80/scale;cy+=d[1]*80/scale;draw()}
 if(e.key==='+'||e.key==='=')zoom(z*1.48)
 if(e.key==='-')zoom(z/1.48)
 if(e.key==='0')reset()
}
points.onfocusin=e=>{
 if(!e.target.matches(':focus-visible')||touches.size)return
 const t=book[e.target.dataset.id];if(t&&z>1&&(Math.abs(t.x-cx)*scale>w/2-60||Math.abs(t.y-cy)*scale>h/2-64)){cx=t.x;cy=t.y;draw()}
}
render(location.hash.slice(1))
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]')&&z>1)reset()})
new ResizeObserver(draw).observe(view)

// Use the selected place, stone or route stage even on a fresh visit with no hash.
window.folioLocation = opener => ({
 id: '#' + current.id,
 label: tr('大陆地图', 'World Map') + ' · ' + current.name,
 opener
})
