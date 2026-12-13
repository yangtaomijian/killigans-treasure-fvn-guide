(()=>{const hero=document.querySelector('.v4-journey'),stage=document.querySelector('.v4-stage'),button=document.querySelector('#v4-motion'),skip=document.querySelector('#v4-skip'),en=document.body.dataset.homeLocale==='en';const preference=matchMedia('(prefers-reduced-motion: reduce)');let reduced=preference.matches,queued=false;const clamp=x=>Math.max(0,Math.min(1,x));function update(){queued=false;const p=reduced?0:clamp((-hero.getBoundingClientRect().top)/Math.max(1,hero.offsetHeight-stage.offsetHeight));stage.style.setProperty('--p',p);stage.style.setProperty('--day',1-clamp((p-.15)/.32));stage.style.setProperty('--night',clamp((p-.4)/.28));stage.style.setProperty('--intro',1-clamp(p/.3));stage.style.setProperty('--label',clamp((p-.6)/.18));}function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}button.hidden=false;function setMotion(value){
 reduced=value;
 const classes=document.documentElement.classList;
 classes.toggle('v4-reduced',reduced&&!preference.matches);
 classes.toggle('v4-motion-enabled',!reduced&&preference.matches);
 button.textContent=reduced?(en?'Enable motion':'启用动态'):(en?'Reduce motion':'减少动态');update()
}
button.onclick=()=>setMotion(!reduced);
preference.addEventListener('change',()=>setMotion(preference.matches));
setMotion(preference.matches);
try{skip.checked=localStorage.getItem('kt-v4-skip')==='1'}catch{}skip.onchange=()=>{try{localStorage.setItem('kt-v4-skip',skip.checked?'1':'0')}catch{}};addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);if(skip.checked&&!location.hash){addEventListener('load',()=>{location.hash='kt-reading';},{once:true})}})();
