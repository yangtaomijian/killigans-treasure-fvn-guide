// Each sprite follows its own catalogue order. Only the stable id and colour travel with a post.
(() => {
  'use strict';
  const original = {"killigan": ["Killigan", "iris"], "cabotte": ["Cabotte", "orange"], "taavi": ["Taavi", "amber"], "zhokhar": ["Zhokhar", "rose"], "macsen": ["Macsen", "sea"], "banni": ["Banni", "pine"], "cookie": ["Cookie", "rose"], "ray": ["Ray", "sea"], "sir-dion": ["Sir Dion", "iris"], "izashi": ["Izashi", "pine"]};
  const extra = {"riff": ["Riff", "amber"], "sierra": ["Sierra", "iris"], "elise": ["Elise", "orange"], "komoli": ["Komoli", "sea"], "binini": ["Binini", "rose"], "guster": ["Guster", "pine"]};
  const roster = {...original, ...extra};
  const ids = Object.keys(roster);
  const originalIds = Object.keys(original), extraIds = Object.keys(extra);
  const english = location.pathname.startsWith('/en/');
  const t = (zh, en) => english ? en : zh;
  const tones = {amber:t('琥珀','Amber'),sea:t('海蓝','Blue'),pine:t('松绿','Green'),
    iris:t('鸢紫','Violet'),rose:t('玫红','Rose'),orange:t('橙色','Orange')};
  const key = 'kt-badge-choice';
  function valid(b) {
    return typeof b?.id === 'string' && ids.includes(b.id) &&
      typeof b.tone === 'string' && Object.hasOwn(tones,b.tone);
  }
  function node(tag,cls,label) {
    const el = document.createElement(tag);
    el.className = cls;
    if (label) el.textContent = label;
    return el;
  }
  function portrait(id) {
    const added = Object.hasOwn(extra,id);
    const sprite = added ? extraIds : originalIds;
    const face = node('span',added ? 'cb-face cb-extra' : 'cb-face');
    face.style.backgroundPosition = 100 * sprite.indexOf(id) / (sprite.length - 1) + '% 0';
    face.setAttribute('aria-hidden','true');
    return face;
  }
  function styles() {
    if (document.getElementById('character-badge-style')) return;
    const link = document.createElement('link');
    link.id = 'character-badge-style';
    link.rel = 'stylesheet';
    link.href = '/assets/reader/__BADGE_CSS__';
    link.onerror = () => link.remove();
    document.head.append(link);
  }
  function append(parent,b) {
    if (!valid(b)) return;
    styles();
    const chip = node('span','cb-chip',roster[b.id][0]);
    chip.dataset.tone = b.tone;
    chip.title = t('玩家自选徽章','Player-selected badge');
    chip.prepend(portrait(b.id));
    parent.append(chip);
  }
  function create(name,saveDraft) {
    styles();
    const row = node('div','cb-row'), panel = node('fieldset','cb-panel');
    const label = t('角色徽章','Character badge');
    panel.id = 'character-badges';
    panel.setAttribute('aria-label',label);
    name.before(row);
    const buttons = new Map(), colours = new Map();
    let current = null;
    function button(text,cls,click) {
      const b = node('button',cls,text);
      b.type = 'button';
      b.onclick = click;
      return b;
    }
    function open(show) {
      panel.hidden = !show;
      toggle.setAttribute('aria-expanded',String(show));
    }
    function finish() {
      open(false);
      toggle.focus({preventScroll:true});
    }
    const toggle = button(label,'cb-toggle',()=>open(panel.hidden));
    toggle.setAttribute('aria-controls',panel.id);
    row.append(name,toggle);
    row.after(panel);
    open(false);
    const head = node('div','cb-head'), preview = node('div','cb-preview');
    preview.setAttribute('aria-live','polite');
    const clear = button(t('不佩戴','No badge'),'cb-clear',()=>choose(null));
    head.append(preview,clear);
    const grid = node('div','cb-grid');
    for (const [id,[text,tone]] of Object.entries(roster)) {
      const option = button(text,'cb-option',()=>{if (current?.id !== id) choose({id,tone});});
      option.prepend(portrait(id));
      buttons.set(id,option);
      grid.append(option);
    }
    const palette = node('div','cb-palette');
    palette.setAttribute('role','group');
    palette.setAttribute('aria-label',t('徽章配色','Badge colour'));
    for (const [tone,text] of Object.entries(tones)) {
      const swatch = button('','cb-tone',()=>{if (current) choose({id:current.id,tone});});
      swatch.dataset.tone = tone;
      swatch.title = text;
      swatch.setAttribute('aria-label',text);
      colours.set(tone,swatch);
      palette.append(swatch);
    }
    const foot = node('div','cb-foot'), remember = document.createElement('input');
    remember.type = 'checkbox';
    remember.onchange = saveDraft;
    const preference = node('label','cb-remember');
    preference.append(remember,t('在此浏览器记住徽章','Remember badge'));
    foot.append(preference,button(t('完成','Done'),'cb-done',finish));
    panel.append(head,grid,palette,foot);
    panel.addEventListener('keydown',event=>{
      if (event.key === 'Escape') {event.preventDefault();finish();}
    });
    function showPreview() {
      preview.replaceChildren(node('strong','',name.value.trim() || t('访客','Guest')));
      append(preview,current);
    }
    name.addEventListener('input',showPreview);
    function choose(value) {current=value; paint(); saveDraft();}
    function paint() {
      toggle.replaceChildren(current ? '' : label);
      append(toggle,current);
      toggle.setAttribute('aria-label',current ? label+' · '+roster[current.id][0] : label);
      showPreview();
      clear.setAttribute('aria-pressed',String(!current));
      for (const [id,option] of buttons) {
        const selected = id === current?.id;
        option.setAttribute('aria-pressed',String(selected));
        option.dataset.tone = selected ? current.tone : roster[id][1];
      }
      palette.hidden = !current;
      for (const [tone,b] of colours) b.setAttribute('aria-pressed',String(tone===current?.tone));
    }
    return {
      restore(draft) {
        let prefs = draft;
        if (!prefs) try {prefs=JSON.parse(localStorage.getItem(key));} catch {}
        current = valid(prefs?.badge) ? {id:prefs.badge.id,tone:prefs.badge.tone} : null;
        remember.checked = prefs?.remember !== false;
        open(false);
        paint();
      },
      value:()=>current,
      draft:()=>({badge:current,remember:remember.checked}),
      lock(disabled) {toggle.disabled = panel.disabled = disabled;},
      commit() {
        try {localStorage.setItem(key,JSON.stringify({badge:remember.checked ? current : null,remember:remember.checked}));} catch {}
      }
    };
  }
  window.characterBadges = {append,create};
})();
