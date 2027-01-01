const divisions={
 [tr('城镇与地理','Places')]:['canavar','redroot','wilds','aris','plains','vale','spice','grove','sands','baywich','pirco','dreadmoor','naladzir','rustheath'],
 [tr('历史与政权','History and Powers')]:['war','dynasty','covenant'],
 [tr('族群与组织','Peoples and Groups')]:['beasts','scales','galmash','birds','academy','guild','pirates','merchants'],
 [tr('文化与生活','Daily Life')]:['ouros','calendar','summit','maira','kagu'],
 [tr('瘟疫与魔法','Magic and Pestilence')]:['magic','scrolls','constructs','healing','treasure','signals','plague','stones','echoes','daemons']
}
const topics=Object.values(divisions).flat(),castKeys=Object.keys(ART)
const peers=FOLIO.peers
const see={
 naladzir:['dynasty','scales','war','grove','aris','galmash'],
 rustheath:['war','covenant','merchants','academy','canavar','baywich'],
 scrolls:['magic','academy','constructs','signals','healing','treasure','pirco','grove','spice'],
 pirco:['dreadmoor','covenant','aris','spice','pirates','signals','stones','beasts','canavar'],
 dreadmoor:['pirco','birds','stones','kagu','wilds','grove','canavar'],
 canavar:['treasure','calendar','beasts','birds','kagu','magic'],wilds:['redroot','treasure','guild','merchants','echoes'],
 sands:['baywich','spice','merchants','guild','echoes'],baywich:['maira','merchants','plague','aris'],
 constructs:['magic','signals','academy','merchants'],healing:['magic','spice','plague','galmash','scales','baywich'],
 ouros:['aris','spice','summit','merchants','healing','redroot'],
 calendar:['birds','maira','grove','spice','summit','war'],
 beasts:['redroot','scales','galmash','guild','merchants','maira'],birds:['kagu','stones','dynasty','redroot','daemons'],
 galmash:['scales','aris','spice','merchants','redroot','summit'],maira:['redroot','merchants','kagu'],
 treasure:['magic','plains','vale','grove','signals','stones','summit'],vale:['plains','spice','grove','signals'],
 spice:['aris','war','academy','pirates','merchants','grove','daemons'],
 grove:['spice','guild','echoes','merchants','plains'],pirates:['spice','scales','covenant','signals'],
 merchants:['redroot','spice','guild','grove'],magic:['academy','echoes','stones','signals','guild'],
 signals:['magic','dynasty','covenant','stones','pirates','plague'],kagu:['daemons','stones','redroot'],
 redroot:['plague','guild','aris'],plains:['aris','stones','covenant','guild'],
 plague:['redroot','stones','academy'],stones:['plains','plague','daemons','war'],
 echoes:['guild','academy','daemons'],daemons:['stones','echoes','academy'],guild:['redroot','plains','echoes'],
 aris:['plains','plague','summit','academy','beasts','magic'],war:['dynasty','covenant','stones'],
 dynasty:['war','aris','covenant','stones'],covenant:['war','dynasty','plains','stones'],
 scales:['aris','academy','summit','guild'],academy:['scales','plague','echoes','daemons'],summit:['aris','scales','stones']
}
for(const id of topics){
 for(const ref of see[id])if(!see[ref].includes(id))see[ref].push(id)
}
const bioLink=document.createElement('button')
bioLink.id='bios'
bioLink.type='button'
bioLink.setAttribute('aria-haspopup','dialog')
bioLink.innerHTML=icon('profiles-link')+tr('人物志','Characters')
const shortcuts=document.createElement('div')
shortcuts.className='shortcuts'
$('#people').before(shortcuts)
shortcuts.append(bioLink,$('#people'))
const groupBar=document.createElement('nav')
groupBar.id='groups'
groupBar.setAttribute('aria-label',tr('世界志分类','World categories'))
cast.before(groupBar)
groupBar.innerHTML=Object.entries(divisions).map(([label,ids],i)=>{
 const name=tr(['地理','历史','族群','文化','魔法'],['Places','History','Groups','Culture','Magic'])[i]
 return '<div class="topic"><button type="button" aria-expanded="false" aria-controls="group-'+i+'"><span>'+label+'</span><span>'+name+'</span>'+icon('down')+'</button><div class="choicesList" id="group-'+i+'" hidden>'+ids.map(id=>'<a href="#'+id+'">'+art(id)+NAMES[id]+'</a>').join('')+'</div></div>'
}).join('')
const toggles=[...groupBar.querySelectorAll('button')]
function openGroup(btn){
 for(const b of toggles){
  b.setAttribute('aria-expanded',b===btn?'true':'false')
  b.nextElementSibling.hidden=b!==btn
 }
}
function dismissOutside(e){if(!groupBar.contains(e.target))openGroup(null)}
document.addEventListener('pointerdown',dismissOutside)
document.addEventListener('focusin',dismissOutside)
groupBar.addEventListener('click',e=>{
 const b=e.target.closest('button')
 openGroup(b&&b.getAttribute('aria-expanded')==='false'?b:null)
})
document.addEventListener('keydown',e=>{
 const active=groupBar.querySelector('button[aria-expanded=true]')
 if(active&&e.key==='Escape'){e.preventDefault();openGroup(null);active.focus({preventScroll:true});return}
 const group=e.target.closest('#groups .topic')
 if(!group)return
 const b=group.querySelector('button')
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault()
  const next=toggles[(toggles.indexOf(b)+(e.key==='ArrowRight'?1:-1)+toggles.length)%toggles.length]
  openGroup(active?next:null)
  next.focus({preventScroll:true})
 }
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();openGroup(b)
  const items=[...b.nextElementSibling.children],i=items.indexOf(e.target)
  items[(e.key==='ArrowDown'?i+1:i<1?items.length-1:i-1)%items.length].focus()
 }
})
// The shared header also contains the character rail, which only profiles use.
cast.hidden=true
function useGroups(){
 openGroup(null)
 for(const a of groupBar.querySelectorAll('a')){
  if(a.hash==='#'+key)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 toggles.forEach(b=>b.classList.toggle('current',!!b.nextElementSibling.querySelector('[aria-current]')))
 return true
}
function directory(onlyCast=false){
 const tile=k=>'<a href="'+(WORLD[k]?'':'profiles.html')+'#'+k+'"'+(key===k?' aria-current="page"':'')+'>'+art(k)+NAMES[k]+'</a>'
 const portraits='<div class="library castTiles">'+castKeys.map(tile).join('')+'</div>'
 const castTitle=tr('人物志','Characters')
 if(onlyCast)return dialog(castTitle,portraits,'shelf portraitGrid')
 const sections=Object.entries(divisions).map(([title,ids])=>'<section><h3>'+title+'</h3><div class="library topics">'+ids.map(tile).join('')+'</div></section>').join('')
 dialog(directoryLabel,'<a class="locate toMap" href="atlas.html">'+icon('em-canavar')+tr('Canavar 交互地图','Interactive map of Canavar')+' ↗</a><div class="categories">'+sections+'</div><h3>'+castTitle+'</h3>'+portraits,'shelf')
}
function related(){return peers[key]}
function connected(){
 return '<div class="listcap">'+tr('世界志','Related entries')+'</div><nav class="more worldLinks">'+see[key].map(k=>'<a class="crosslink" href="#'+k+'">'+art(k)+NAMES[k]+icon('arrow')+'</a>').join('')+'</nav>'
}
const plates={
 canavar:['Canavar','drawworld',tr('沿途路线','Journey')],wilds:[tr('红根镇荒野','Redroot Wilds'),'drawwilds',tr('图鉴手绘','Codex sketch')],healing:[tr('水系魔法','Hydronetics'),'drawhealing',tr('图鉴手绘','Codex sketch')],
 calendar:[tr('蓝叶森林 · 湖畔营地','Blueleaf Grove · Lakeside camp'),'moonlake',tr('湖畔夜景','Lake at night')],treasure:[tr('藏宝图','Treasure map'),'drawworld',tr('沿途路线','Journey')],
 birds:[tr('鸟族的聚落','Plumerian settlement'),'village',tr('神殿附近','Temple grounds')],vale:[tr('盾落谷','Shieldfall Vale'),'ravine',tr('山谷风光','Vale')],
 beasts:[tr('兽族','Beasts'),'drawbeast',tr('四族图鉴','Four peoples')],galmash:['Galmash','drawgalmash',tr('图鉴手绘','Codex sketch')],maira:[tr('Maira 教会','Church of Maira'),'drawmaira',tr('教会徽记','Emblem')],
 spice:[tr('斯派斯港','Spiceport'),'portview',tr('东西区地图','District maps')],
 grove:[tr('蓝叶森林 · 蓝叶湖以南的湖泊','Blueleaf Grove · The lake south of Blueleaf Lake'),'lakeview',tr('湖畔风光','Lakeshore')],
 merchants:[tr('Marchanide 商店 · 斯派斯港','Marchanide Goods · Spiceport'),'shop',tr('查看店内陈设','Shop interior')],
 kagu:[tr('Killigan 幻视中的神殿','The temple in Killigan’s vision'),'temple',tr('查看神殿','Temple')],
 pirates:[tr('Banni 的海盗团','Banni’s Pirates'),'ship',tr('海盗船与图鉴','Pirate ship')],
 signals:['S.C.A.L.D.','device',tr('图鉴手绘','Codex sketch')],
 magic:[tr('施法','Magic Use'),'spell',tr('图鉴手绘','Codex sketch')],
 aris:[tr('阿瑞斯城区地图','Map of Aris'),'atlas',tr('查看城区地图','City map')],
 redroot:[tr('红根镇地图','Map of Redroot'),'town',tr('查看镇区地图','Town map')],
 plains:[tr('水晶平原','Crystal Plains'),'prairie',tr('查看平原全景','The plains')],
 stones:[tr('西部巨石','Western Dreadstone'),'crystal',tr('图鉴与远景','Dreadstone')],
 guild:[tr('猎人公会徽记','Echohunters Guild emblem'),'seal',tr('图鉴手绘','Codex sketch')],
 echoes:[tr('Echo 与 Abomination','Echoes and Abominations'),'echo',tr('图鉴手绘','Codex sketch')]
}
function figure(id){return $('#'+id).innerHTML}
function southMap(view,overlay=false){
 const layers=[...$('#locations').content.querySelectorAll('img')]
 return '<svg class="southmap" role="img" aria-label="'+tr('Canavar 地图','Map of Canavar')+' · '+NAMES[key]+'" viewBox="'+view+'" preserveAspectRatio="xMidYMid slice">'+layers.slice(0,overlay?2:1).map(img=>'<image width="1280" height="720" href="'+img.src+'"/>').join('')+'</svg>'
}
function southernAtlas(){
 const area='552 368 450 270'
 dialog(NAMES[key]+' · '+tr('Canavar 地图','Map of Canavar'),'<div class="southview">'+southMap(area)+'</div><div class="routelist southnav">'+[tr('南部地形','Terrain'),tr('南部巨石','Dreadstone'),tr('全图','Full map')].map((label,i)=>'<button aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div><p aria-live="polite"></p>','atlas south')
 const captions=[tr('Pirco 位于海湾南岸，西南方的 Dreadmoor 沼泽一直延伸到 Llyne 附近。','Pirco sits on the southern shore of the gulf. The swamps of Dreadmoor lie to the southwest, near Llyne.'),tr('阿瑞斯第 11 天 · Komoli 在宴会上标出的南部巨石','Aris, day 11 · The southern Dreadstone on Komoli’s map at the banquet'),tr('Canavar · Killigan 的地图','Canavar · Killigan’s map')]
 const buttons=[...$('.southnav').children]
 const update=i=>{
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $('.southview').innerHTML=southMap(i===2?'226 0 832 685':area,i===1)
  $('.south p').textContent=captions[i]
 }
 buttons.forEach((b,i)=>b.onclick=()=>update(i))
 $('.south p').textContent=captions[0]
}
function atlasLink(){
 if(key==='scrolls')return '<nav class="runeLocations" aria-label="'+tr('卷轴与符文涉及的地点','Places in Scrolls and Runes')+'">'+icon('em-canavar')+Object.entries({redroot:tr('红根镇','Redroot'),aris:tr('阿瑞斯','Aris'),spice:tr('斯派斯港','Spiceport'),grove:tr('蓝叶森林','Blueleaf Grove')}).map(([k,v])=>'<a href="atlas.html#'+k+'">'+v+' ↗</a>').join('')+'</nav>'
 const destination={canavar:'',aris:'aris',redroot:'redroot',baywich:'baywich',grove:'grove',vale:'vale',pirco:'pirco',dreadmoor:'dreadmoor',spice:'spice',wilds:'wilds',plains:'plains',sands:'sands',naladzir:'naladzir',rustheath:'rustheath',stones:'west',treasure:'stage9',dynasty:'ruins',guild:'rest',war:'rustheath',covenant:'gate',scales:'naladzir',birds:'dreadmoor',pirates:'spice',academy:'aris',summit:'aris'}[key]
 if(destination===undefined)return ''
 const label={stones:tr('三处巨石的位置','The three Dreadstones'),treasure:tr('藏宝图的八段光迹','Eight stages of the glowing trail'),canavar:tr('Canavar 交互地图','Interactive map of Canavar')}[key]||tr('在大陆地图上查看','View on the world map')
 return '<a class="locate toMap" href="atlas.html'+(destination?'#'+destination:'')+'">'+icon('em-canavar')+label+' ↗</a>'
}
function furtherReading(){
 const list={
  naladzir:[['zhokhar','r0',tr('孵育院里的先人','The Hall of Elders')],['taavi','r62/zhokhar',tr('码头的布料','The missing crate')]],
  rustheath:[['cabotte','r8',tr('西部的商路','Western trade routes')],['macsen','r49/cabotte',tr('书里的沙尘','A town lost in dust')]],
  scrolls:[['sierra','r9',tr('家中的附魔卷轴','Enchanted scrolls at home')],['izashi','r25/macsen',tr('瓶子里的卷轴','A scroll in a bottle')],['taavi','r51/izashi',tr('没有字的回信','A wordless reply')]]
 }[key]
 if(!list)return ''
 return '<nav class="passages" aria-label="'+tr('人物志选读','Related passages')+'"><div>'+tr('人物志','Characters')+'</div>'+list.map(([k,path,label])=>
  '<a href="profiles.html#'+k+'/'+path+'">'+art(k)+NAMES[k]+' · '+label+icon('arrow')+'</a>'
 ).join('')+'</nav>'
}
function illustration(){
 if(key==='naladzir'||key==='rustheath'){
  const rect=key==='naladzir'?'521 482 206 182':'597 174 209 184'
  return '<a class="mapCrop" aria-label="'+tr('在地图上查看 '+NAMES[key],'View '+NAMES[key]+' on the map')+'" href="atlas.html#'+key+'">'+southMap(rect)+'</a>'
 }
 if(key==='scrolls')return '<div class="runePair">'+figure('arcscroll')+figure('hydscroll')+'</div>'
 if(key==='pirco'||key==='dreadmoor')return '<button class="photo" data-plate="south">'+southMap(key==='pirco'?'766 369 214 224':'563 426 272 221')+'<span>'+tr('南部地图','South')+' ↗</span></button>'
 if(!plates[key])return wheel()+art(key)
 const [,id,cap]=plates[key],sketch=id.startsWith('draw')||['echo','seal','crystal','device','spell'].includes(id)
 return '<button class="'+(sketch?'drawing':'photo')+'" data-plate="'+id+'">'+figure(id)+'<span>'+cap+' ↗</span></button>'
}
// Row IDs are shared by both editions, regardless of the translated heading.
function chronology(){
 const years=[
  [146,2,tr('开战','War begins')],[164,3,tr('毁城','Naladzir falls')],[167,4,tr('围城','Siege')],
  [178,6,tr('会战','Battle')],[180,7,tr('停战','War ends')],[182,8,tr('建门','Great Gate')]
 ]
 return '<div class="timeline"><div class="yrnav">'+years.map(([year,id,label])=>
  '<a href="#war/t'+id+'">'+year+'<small>'+label+'</small></a>'
 ).join('')+'</div><button data-plate="plates">'+icon('em-academy')+tr('图鉴年表原图','View the codex timeline')+' ↗</button></div>'
}
function plate(id){
 if(id==='south')return southernAtlas()
 if(id==='drawworld')return journey()
 if(id==='locations')return dialog(tr('三处巨石的位置','The three Dreadstones'),'<div class="scrollplate locator">'+figure(id)+'</div><p>'+tr('阿瑞斯第 11 天 · 宴会上 Komoli 展示的地图','Aris, day 11 · Komoli’s map at the banquet')+'</p>','atlas')
 if(id==='plates')return dialog(tr('图鉴年表 · Timeline','Codex timeline'),'<div class="scrollplate">'+figure(id)+'</div><p>'+tr('Killigan 的图鉴 · 含 112 年和 178 年两处增补','Killigan’s codex, including the additions for years 112 and 178')+'</p>','atlas')
 const [title]=plates[key]
 if(id==='portview')return dialog(tr('斯派斯港','Spiceport'),'<div class="portmap"><figure>'+figure('portwest')+'<figcaption>'+tr('西区','West district')+'</figcaption></figure><figure>'+figure('porteast')+'<figcaption>'+tr('东区','East district')+'</figcaption></figure></div>','atlas')
 const captions={
  drawwilds:tr('图鉴 · Redroot Wilds','Codex · Redroot Wilds'),
  drawhealing:tr('图鉴 · Hydronetics','Codex · Hydronetics'),
  moonlake:tr('蓝叶森林 · 谈起节庆的湖畔','Blueleaf Grove · Festival stories by the lake'),
  village:tr('幻视 · 鸟族的聚落','Killigan’s vision · Plumerian settlement'),
  ravine:tr('盾落谷','Shieldfall Vale'),
  drawbovo:tr('牛族 · Bovolian','Bovolian'),
  drawursali:tr('熊族 · Ursali','Ursali'),
  drawcanid:tr('犬族 · Canid','Canid'),
  drawinsi:tr('鼠族 · Insi','Insi'),
  drawmaira:'Maira',
  drawgalmash:'Galmash',
  incense:tr('Ismir 的香炉','Ismir’s censer'),
  ship:tr('斯派斯港 · 海盗船','Spiceport · Pirate ship'),
  crest:tr('Killigan 的图鉴','Killigan’s codex'),
  device:'S.C.A.L.D.',
  spell:'Magic Use',
  lakeview:tr('蓝叶湖以南的湖泊','The lake south of Blueleaf Lake'),
  temple:tr('神殿广场','Temple square'),
  shop:tr('斯派斯港 · Marchanide Goods','Spiceport · Marchanide Goods'),
  town:tr('红根镇 · 序章地图','Redroot · Prologue map'),
  atlas:tr('阿瑞斯 · 城区地图','Aris · City map'),
  prairie:tr('水晶平原 · 阿瑞斯以东','Crystal Plains · East of Aris'),
  western:tr('水晶平原 · 西部巨石','Crystal Plains · Western Dreadstone'),
  seal:'Echohunters Guild',
  echo:'Echoes',
  abom:'Abominations',
  crystal:'Dreadstones'}
 const ids=id==='drawbeast'?['drawbovo','drawursali','drawcanid','drawinsi']:id==='temple'?['temple','incense']:id==='ship'?['ship','crest']:id==='echo'?['echo','abom']:id==='crystal'?['crystal','western']:[id]
 const book=id.startsWith('draw')||ids.length>1||['device','spell','seal'].includes(id)
 const parts=ids.map(v=>'<figure><div class="'+(v.startsWith('draw')||['echo','seal','abom','crystal','device','spell','crest'].includes(v)?'drawing':'scrollplate')+'">'+figure(v)+'</div><figcaption>'+captions[v]+'</figcaption></figure>').join('')
 dialog(title,'<div class="plates '+(book?'gallery':'')+'">'+parts+'</div>',book?'artbook':'atlas')
}
function almanac(){
 const seasons=[
  [2,tr('冬','Winter'),'Snowdust','Purestar','First Leaf'],
  [3,tr('春','Spring'),'Jadesprout','The Soak','Petal'],
  [4,tr('夏','Summer'),'Baresun','Thirst','Sun’s Grasp'],
  [5,tr('秋','Autumn'),'Goldsky','Sharpwind','Last Leaf']
 ]
 return '<nav class="almanac" aria-label="'+tr('四季与月份','Seasons and months')+'">'+seasons.map(([id,season,...months])=>
  '<a href="#calendar/t'+id+'"><b>'+season+'</b>'+months.map(m=>m==='Purestar'?'<strong>'+m+'<small>'+tr('岁首','New Year')+'</small></strong>':'<span>'+m+'</span>').join('')+'</a>'
 ).join('')+'</nav>'
}
function journey(){
 const stages=[[0,tr('红根镇','Redroot')],[1,tr('启程','Departure')],[2,tr('荒野岔路','Forks in the Wilds')],[3,tr('阿瑞斯','Aris')],[6,tr('水晶平原','Crystal Plains')],[7,tr('盾落谷边缘','Edge of Shieldfall Vale')],[8,tr('斯派斯港','Spiceport')],[9,tr('蓝叶森林','Blueleaf Grove')]]
 const desc={
  0:tr('Riff 留下的藏宝图以红根镇为起点。','The trail on Riff’s treasure map begins in Redroot.'),
  2:tr('Killigan 对照沿途的两个岔路口，估计去阿瑞斯的路已经走了一半。','Judging by the two forks in the road, Killigan thinks he’s halfway to Aris.'),
  1:tr('从红根镇出发时，光迹只往东延伸了一小段。','When Killigan leaves Redroot, the glowing trail extends only a short way east.'),
  3:tr('离开荒野后，路线经过阿瑞斯附近。','Beyond the Wilds, the trail passes close to Aris.'),
  6:tr('水晶平原上，光迹从大路折向西部巨石。','On the Crystal Plains, the trail leaves the road and turns toward the western Dreadstone.'),
  7:tr('越过西部巨石，光迹穿过盾落谷，朝斯派斯港延伸。','Beyond the western Dreadstone, the trail runs through Shieldfall Vale toward Spiceport.'),
  8:tr('离港城还有一两天路程时，光迹已经转向城外。','A day or two short of Spiceport, the trail already veers away from the city.'),
  9:tr('Killigan 看图后以为要从岔路口南下，货车先向东送货，他仍打算抵达 Shieldrest 后南下。','Killigan expects to head south at the fork, but the wagon heads east for a delivery first. He still plans to turn south at Shieldrest.')}
 const base=$('#locations').content.querySelector('img').outerHTML
 dialog(tr('藏宝图 · 沿途路线','Treasure map · Journey'),'<div class="mapviewer"><div class="page">'+base+figure('path0')+'</div><div class="routelist">'+stages.map(([i,label])=>'<button data-mapstage="'+i+'" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div><p aria-live="polite">'+desc[0]+'</p></div>','atlas')
 const buttons=$$('.mapviewer .routelist button')
 for(const b of buttons)b.onclick=()=>{
  for(const t of buttons)t.setAttribute('aria-pressed',String(t===b))
  $('.mapviewer p').textContent=desc[b.dataset.mapstage]
  $('.mapviewer img:last-child').outerHTML=figure('path'+b.dataset.mapstage)
 }
}
function lodging(){
 const rows=[
  [tr('阿瑞斯 · 普通房价','Aris · Standard room'),tr('每晚 250','250 per night'),'—'],
  [tr('阿瑞斯 · 选手食宿','Aris · Room and meals for contestants'),tr('每晚 125 + 25','125 + 25 per night'),tr('六晚 900','900 for 6 nights')],
  [tr('斯派斯港 · 四人普通餐','Spiceport · Standard meals for four'),tr('六天 400','400 for 6 days'),tr('最多 200','Up to 200')],
  [tr('斯派斯港 · 四人上等餐','Spiceport · Premium meals for four'),tr('六天 1,200','1,200 for 6 days'),'1,200']
 ]
 return '<table class="ledger"><caption>'+tr('食宿费用','Room and board')+' <small>'+tr('单位 · ouros','Prices in ouros')+'</small></caption><thead><tr><th scope="col">'+tr('项目','Item')+'</th><th scope="col">'+tr('报价','Rate')+'</th><th scope="col">'+tr('Killigan 实付','Killigan paid')+'</th></tr></thead><tbody>'+
 rows.map(([item,rate,paid])=>'<tr><th scope="row">'+item.replace(' · ','<span class="between"> · </span>')+'</th><td>'+rate+'</td><td>'+paid+'</td></tr>').join('')+'</tbody></table>'
}
