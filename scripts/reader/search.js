/* Search input only. Never translate the records, their displayed names or links. */
(() => {
  'use strict';
  // Entries are scoped to a single game. The first two columns are the
  // searchable forms on its zh/en pages, followed by optional input variants.
  // Chinese phonetic variants of English names are lookup aids only.
  const names = {
    pw: [
      ['Dave','戴夫'], ['Dean','迪恩'], ['Tyson','泰森'], ['Orlando','奥兰多'],
      ['Hoss','霍斯'], ['Sal','萨尔'], ['Roswell','罗斯威尔','罗斯韦尔'],
      ['Oswin','奥斯温'], ['Benson','本森'], ['Thanatos','塔纳托斯']
    ],
    kt: [['Killigan','基利根'], ['Macsen','麦克森'], ['Elise','伊莉丝']],
    dw: [
      ['Garret','加雷特'], ['Edwin','埃德温'], ['Ludwig','路德维希'],
      ['Sam','山姆'], ['Boris','鲍里斯'], ['Jayden','杰登'], ['Brigham','布里格姆']
    ]
  };
  const groups = {
    pw: [
      ['好感度','affection','好感','好感渡','affection points'], ['路线','route'],
      ['字母线','lettered path'], ['密码','password'], ['奖牌','medals','勋章'],
      ['后记','compendium'], ['画廊','gallery'], ['旧版本','legacy','旧版'],
      ['常见问题','frequently asked questions','FAQ'], ['检定','checks'],
      ['解锁','unlock'], ['亲吻','kiss'], ['结局','ending']
    ],
    // The KT index already recognises the bilingual concepts below. Use the
    // site's own forms for navigation and for highlighting in the target page.
    kt: [
      ['红根镇荒野','Redroot Wilds'], ['红根镇','Redroot'], ['阿瑞斯','Aris'],
      ['水晶平原','Crystal Plains'], ['盾落谷','Shieldfall Vale'], ['斯派斯港','Spiceport'],
      ['蓝叶森林','Blueleaf Grove'], ['换装','Dressing Room'], ['表情','Expressions'],
      ['服装','Outfit'], ['装备','Equipment'], ['战斗','Combat'], ['性格','Personality'],
      ['关系发展','Relationships'], ['浴池','Bathhouse']
    ],
    // Other DW concepts (especially no intervention) stay with DWSearchCore.
    dw: [
      ['常见问题','FAQ'], ['场景','scene'], ['暴食碎片','Shard of Gluttony'], ['真心话大冒险','Truth or Dare'],
      ['长官浴场','Officer Bath'], ['懒惰','Sloth'], ['存档','save']
    ],
    // Paired main walkthrough and equipment pages. No version-specific
    // Chinese-only quest is treated as an English quest.
    et: [
      ['克莱德','Clyde'], ['加雷特','Garet'], ['莱克斯','Lex'], ['小水','Su'], ['犹大','Judah'],
      ['雷鸥港','Regull Port'], ['雪铃村','Snowbell Village'], ['榆树村','Elm Village'],
      ['达利姆镇','Dhalium Town'], ['利莫里亚','Lemuria'], ['天堂岛','Paradise Isle'],
      ['蓝色房屋钥匙','Blue House Key'], ['回忆之石','Memory Stone'], ['露营套装','Camping Kit'],
      ['第一辆矿车','first minecart','first 矿车','第一辆minecart','第一辆 minecart'],
      ['第二辆矿车','second minecart','second 矿车','第二辆minecart','第二辆 minecart'],
      ['矿车','minecart','mine cart'], ['车轮','Wheels'], ['竞技场','Arena','斗技场'],
      ['风之秘境','Wind Realm'], ['水之秘境','Water Realm'], ['土之秘境','Earth Realm'],
      ['火之秘境','Fire Realm'], ['装备','equipment'], ['支线任务','side quests'],
      ['合成','crafting'], ['奖牌','medals']
    ],
    // Roman spellings come from the character page IDs. The Japanese and
    // Chinese forms are from that page's public search aliases.
    jd: [
      ['熊手','Kumade','クマデ'], ['文治','Bunji','ブンジ'], ['斗次郎','Tojiro','トジロウ','Tōjirō'],
      ['雪之丞','Yukinojo','ユキノジョウ','Yukinojō'], ['笹吉','Sasakichi','ササキチ'],
      ['北野门左卫门','Kitanomon','キタノモンザエモン'], ['鹞鹰','Tobitaka','トビタカ'],
      ['狸丸','Tanukimaru','タヌキマル'], ['穴盛龙雄','Anamori'],
      ['人物资料','characters'], ['存档体检','save check'], ['时间线','timeline'],
      ['年龄','age'], ['午休','lunch break']
    ]
  };
  // Public character names and the first two canonical terms only. No guide text.
  window.guideWords8 = key => [...(names[key] || []), ...groups[key].map(pair => pair.slice(0,2))];
  const cache = new Map();
  function matcher(site, en) {
    const index = new Map();
    for (const [latin, ...forms] of names[site] || []) {
      for (const form of [latin, ...forms]) index.set(form.toLowerCase(), latin);
    }
    for (const pair of groups[site]) {
      for (const form of pair) index.set(form.toLowerCase(), pair[Number(en)]);
    }
    // Keep partial English words, version numbers and unrecognised
    // qualifiers intact. Han/Latin boundaries also allow "Tyson好感度".
    const patterns = [...index.keys()].sort((a,b) => b.length-a.length).map(form => {
      const escaped = form.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      return (/^[a-z]/.test(form) ? '(?<![a-z0-9_])' : '') + escaped +
        (/[a-z]$/.test(form) ? '(?![a-z0-9_])' : '');
    });
    const re = new RegExp(patterns.join('|'),'giu');
    const replace = value => {
      let result = '', previous = 0;
      // Do not join two translated words ("旧版密码" → "legacy password")
      // or turn a dated search ("D11密码") into a single unrelated token.
      function append(part) {
        if (/[a-z0-9]$/i.test(result) && /^[a-z0-9]/i.test(part)) result += ' ';
        result += part;
      }
      for (const hit of value.matchAll(re)) {
        append(value.slice(previous,hit.index));
        append(index.get(hit[0].toLowerCase()) || hit[0]);
        previous = hit.index + hit[0].length;
      }
      append(value.slice(previous));
      return result;
    };
    replace.known = term => index.has(term.toLowerCase());
    return replace;
  }
  function dictionary(site,en) {
    const key = site + (en ? '-en' : '-zh');
    if (!cache.has(key)) cache.set(key, matcher(site,en));
    return cache.get(key);
  }
  window.guideAlias8 = function(site,en,term) {
    if (!Object.hasOwn(groups,site) || term.length > 128) return term;
    let value = term;
    if (site === 'pw' || site === 'jd') {
      value = value.replace(/^([dD]\d{1,2})(?=[a-zA-Z])/, '$1 ');
    }
    if (site === 'pw') {
      value = value.replace(/^(D\d+)\s*(?:的\s*)?(密码|password)$/i,
        (_,day,subject) => day + ' ' + subject);
      value = value.replace(/^(?:path\s*|route\s+)?([a-gp])\s*(?:路线|线)(?=$|\s|的|密码)/i,
        (_, letter) => 'Path ' + letter.toUpperCase() + ' ');
      // Leave unknown dates, route combinations and qualifiers to the original parser.
      value = value.replace(/^(?:path\s*|route\s+)([a-gp])\s*(?:的\s*)?(密码|password)$/i,
        (_,letter,subject) => 'Path ' + letter.toUpperCase() + ' ' + subject);
    }
    if (site === 'dw' && /^(?:garret|加雷特)\s*(?:哨所|watch house|浴场|bath)$/i.test(value))
      return en ? 'Early Bath with Garret' : 'Garret 哨所';
    value = dictionary(site,en)(value);
    if (site === 'pw') {
      const role = value.match(/^((?:D\d+\s+)?(?:Dave|Dean|Tyson|Orlando|Hoss|Sal|Roswell|Oswin|Benson|Thanatos))\s*(?:的\s*)?(好感度|affection|路线|route|线|画廊|gallery|奖牌|medals|亲吻|kiss|结局|ending)$/i);
      if (role) return role[1] + ' ' + (role[2] === '线' ? (en ? 'route' : '路线') : role[2]);
    }
    return value.trim();
  };
  window.guideAlias8.known = (site,en,term) =>
    Object.hasOwn(groups,site) && term.length <= 128 && dictionary(site,en).known(term);
})();

;
/* Local guide search only. A correction is offered, never applied while typing. */
(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const en = document.documentElement.lang.startsWith('en');
  const native = site === 'kt' || site === 'jd';
  const field = native ? '#kt-search-input' : '.aa-DetachedContainer .aa-Input';
  const t = (zh,english) => en ? english : zh;
  const examples = {
    pw:['角色名或日期，例如 Tyson、D8','a character or a day, like Tyson or D8'],
    kt:['地名或装备名，例如红根镇','a place or item, like Redroot'],
    dw:['选项或角色名，例如不干预、Garret','a choice or character, like Garret'],
    et:['地点或物品名，例如矿车','a place or item, like minecart'],
    jd:['日期或功能名，例如 D18、时间线']
  };
  const protectedWords = /不|未|无|否|别|勿|没|非|除|禁止|第|[一二三四五六七八九十两]|\b(?:no|not|never|without|except|first|second|third|don't|cant|cannot)\b/i;
  const conditions = /\d|线|路線|路线|版本|日期|条件|周目|限定|之前|之后|以前|以后|至少|至多|以上|以下|\b(?:paths?|routes?|day|before|after|only|unless|versions?|[a-gp])\b|n['’]t\b/i;
  const guarded = text => protectedWords.test(text) || conditions.test(text);
  const han = /\p{Script=Han}/u;
  const fold = v => v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  let words;
  function vocabulary() {
    if (words) return words;
    const groups = [...window.guideWords8(site),...window.guide7.words()];
    words = [...new Set(groups.flat())].filter(word => word && !protectedWords.test(word));
    return words;
  }

  // For a long English name with a shared prefix, allow two edits.
  function twoEdits(a,b,budget=2) {
    let i=0;
    while(i<a.length && a[i]===b[i]) i++;
    if(i===a.length || i===b.length) return Math.abs(a.length-b.length)<=budget;
    if(!budget) return false;
    return twoEdits(a.slice(i+1),b.slice(i+1),budget-1) ||
      twoEdits(a.slice(i),b.slice(i+1),budget-1) ||
      twoEdits(a.slice(i+1),b.slice(i),budget-1);
  }

  // One changed, missing, extra or transposed character. No prefix guessing
  // for single characters, numbers, short English words or game conditions.
  function close(a,b) {
    if (a===b || han.test(a)!==han.test(b)) return false;
    if (a.slice(0,2)===b.slice(0,2) && /^[a-z]{7,}$/.test(a) && /^[a-z]{7,}$/.test(b)
        && Math.abs(a.length-b.length)<=2 && twoEdits(a,b)) return true;
    if (Math.abs(a.length-b.length)>1) return false;
    if (Math.min(a.length,b.length) < (han.test(b)?2:3)) return false;
    if (!han.test(b) && b.length<4) return false;
    if (a.length>b.length) [a,b]=[b,a];
    let i=0;
    while(i<a.length && a[i]===b[i]) i++;
    if (a.length!==b.length) return b.length>=4 && a.slice(i)===b.slice(i+1);
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
  }

  function propose(text) {
    if (text.length>64 || !/^[\p{L}\d .'-]+$/u.test(text)) return [];
    const terms = vocabulary();
    const known = new Set(terms.map(fold));
    const proposals = new Map();
    const original = fold(text);
    const consider = (part,start) => {
      const piece=fold(part);
      if (!piece || known.has(piece) || /\d/.test(part) || protectedWords.test(part) || /\b(?:path|route)\b|[a-z]线/i.test(part)) return;
      for(const name of terms) {
        const dest=fold(name);
        if (!close(piece,dest)) continue;
        const next=text.slice(0,start)+name+text.slice(start+part.length);
        if (fold(next)===original) continue;
        // Prefer a complete phrase and a shared initial over an isolated token.
        const rank=(part===text?8:0)+(dest[0]===piece[0]?2:0)+(piece.length===dest.length?1:0);
        if (!proposals.has(next) || proposals.get(next)<rank) proposals.set(next,rank);
      }
    };
    consider(text,0);
    for(const match of text.matchAll(/[a-zA-Z]+|\p{Script=Han}+/gu)) {
      const part=match[0];
      const start=match.index;
      if (part!==text && !/\d/.test(text[start+part.length] || '') && !/\d/.test(text[start-1] || '')) consider(part,start);
      if (!han.test(part) || part.length<4) continue;
      for(const word of terms) {
        if (!han.test(word) || word.length>=part.length) continue;
        if(part.startsWith(word)) consider(part.slice(word.length),start+word.length);
        if(part.endsWith(word)) consider(part.slice(0,-word.length),start);
      }
    }
    return [...proposals].sort((a,b)=>b[1]-a[1]).slice(0,4).map(pair=>pair[0]);
  }

  // A broader search is a separate, explicit option. Only reuse a complete
  // term already in the input. Don't strip constraints or guess an answer.
  function shorter(text) {
    if (text.length>64 || guarded(text) || !/^[\p{L} ]+$/u.test(text)) return [];
    const terms=new Set(vocabulary().map(fold));
    const pieces=text.split(' ');
    if (pieces.length<2) return [];
    return [...new Set(pieces.filter(part=>terms.has(fold(part))))].slice(0,2);
  }
  function hint(text) {
    if (protectedWords.test(text)) return t('保留否定词和序号，核对角色名或选项原文。','Keep words like “not” and any numbers. Check the exact name or choice.');
    if (/\d/.test(text)) return t('核对日期和版本号，保留数字，再检查其他关键词。','Check the day and version. Keep the numbers while editing other terms.');
    if (conditions.test(text)) return t('保留路线和条件，核对游戏里的写法。','Keep the route and conditions. Check the wording in the game.');
    if (/\s/.test(text.trim()) || text.length>12) return t('试着去掉一句话里的修饰词，保留角色名、地点或道具名。','Try fewer words. Keep the character, place or item name.');
    const example=examples[site][Number(en)];
    return t('试试'+example+'。','Try '+example+'.');
  }
  function element(tag,cls,label) {
    const el=document.createElement(tag);
    el.className=cls;
    if(label) el.textContent=label;
    return el;
  }
  let sequence=0, active, undo, composing=false;
  function clear(input) {
    sequence++;
    active?.remove();
    active=null;
    if (undo && (input?.value!==undo.value || !undo.node.isConnected)) {
      undo.node.remove();
      undo=null;
    }
  }
  const container = input => input?.closest(native?'#kt-search-dialog[open]':'.aa-DetachedContainer');
  function change(input,value) {
    input.value=value;
    input.focus({preventScroll:true});
    input.setSelectionRange(value.length,value.length);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function apply(input,value) {
    const parent=container(input);
    if(!parent) return;
    const before=input.value;
    change(input,value);
    const line=element('div','gs8-revert');
    const back=element('button','gs8-back',t('恢复原词','Restore original search'));
    back.type='button';
    back.onclick=()=>{if(input.value===value) change(input,before);};
    line.append(back);
    const head=parent.querySelector(native?'.kt-search-head':'.aa-DetachedFormContainer');
    head?.after(line);
    undo={node:line,value};
  }

  function empty(input,raw,term,probe) {
    if (!input || (site==='jd' && raw.length>64) || !raw.trim() || raw.trim()!==input.value.trim() || composing) return;
    clear(input);
    const stamp=sequence;
    const live=()=>stamp===sequence && !composing && input.isConnected && container(input) &&
      input.value.trim()===raw.trim() && !container(input).classList.contains('guide-search-failed');
    // Wait for the native empty surface and for the player to pause typing.
    setTimeout(async()=>{
      if(!live()) return;
      try {
        const box=container(input);
        const slot=box.querySelector(native?'#kt-search-status':'.quarto-search-no-results:not(.no-query)');
        if (!slot || box.querySelector('.guide-retry,#kt-search-results a,a.search-result-link')) return;
        const src=(site==='jd' ? term.normalize('NFKC') : window.guide7.fold(raw.trim().normalize('NFKC'))).replace(/\s+/g,' ');
        const candidates = new Map();
        if(src.length<=64){
          const qualified = guarded(src);
          for (const text of new Set(qualified ? [src] : [src,term])){
            for(const next of propose(text)) {
              if (candidates.size>=4) break;
              const normalized=window.guide7.query(next);
              if (fold(normalized)===fold(term)) continue;
              // Never let normalization discard version, day or negation tokens.
              const constraints = x => (fold(x).match(/\d+(?:\.\d+)*|不|未|无|没|否|勿|别|非|\b(?:no|not|never|without|except)\b/g)||[]).join('|');
              if(constraints(src)!==constraints(next)) continue;
              if(!candidates.has(normalized)) candidates.set(normalized,next);
            }
          }
        }
        const choices=[];
        for(const next of candidates.values()){
          if(!live()) return;
          if(await probe(next)) choices.push(next);
          if(choices.length===2) break;
        }
        const broader=!choices.length;
        if(broader && candidates.size<4) {
          for(const word of shorter(src).slice(0,4-candidates.size)){
            if(!live()) return;
            if(await probe(word)) choices.push(word);
          }
        }
        if(!live() || !slot.isConnected || slot.classList.contains('no-query')) return;
        const section=element('div','gs8-empty');
        const title=element('div','gs8-title',t('攻略里没有找到匹配内容','No matches in the guide'));
        section.setAttribute('role','status');
        section.append(title);
        if(choices.length){
          const line=element('div','gs8-options');
          line.append(element('span','gs8-label',broader ? t('缩短关键词，只搜','Try searching just for') : t('你是不是想搜','Did you mean')));
          for(const choice of choices) {
            const button=element('button','gs8-choice',choice);
            button.type='button';
            button.onclick=()=>{if(live()) apply(input,choice);};
            line.append(button);
          }
          section.append(line);
        } else {
          section.append(element('div','gs8-tip',hint(src)));
        }
        if(site==='jd'){
          const discussion=slot.querySelector('.kt-search-discussion');
          if (discussion) section.append(discussion);
        }
        slot.before(section);
        active=section;
      } catch { /* Keep the existing no-results UI if optional suggestions fail. */ }
    },120);
  }
  document.addEventListener('input',ev=>{if(ev.target.matches?.(field)){composing=!!ev.isComposing;clear(ev.target);}},true);
  document.addEventListener('compositionstart',ev=>{if(ev.target.matches?.(field)){composing=true;clear();}},true);
  document.addEventListener('compositionend',ev=>{if(ev.target.matches?.(field)) composing=false;},true);
  document.addEventListener('click',ev=>{
    if(ev.target.closest?.('.aa-ClearButton,.aa-DetachedCancelButton,#kt-search-clear,#kt-search-close')) clear();
  },true);
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape' && container(ev.target)){composing=false;clear();}
  },true);
  document.addEventListener('close',ev=>{if(ev.target.id==='kt-search-dialog'){composing=false;clear();}},true);
  window.guideSuggest8={empty,clear};
})();

;
/* Search-only adapter. Retain the user's words in the input and in discussion handoffs. */
(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const en = document.documentElement.lang.startsWith('en');
  const forms = {
    pw: [['奖牌','medals','medels','medlas','勋章'],['好感度','affection','好感渡','affection points','affecion'],['画廊','gallery','galery'],['密码','password','passwrod']],
    kt: [
      ['人物志','Character Profiles','人物资料','profiles','cast'],
      ['人物对读','Compare Characters','compare','side by side','character comparisons'],
      ['蓝叶森林','Blueleaf Grove','blue leaf grove','blueleaf forest','蓝叶树林'],['Codex','Codex','图鉴']
    ],
    dw: [['辞书','Memorium','memorim','memorium entries','辞典'],['不干预','no intervention']],
    et: [['矿车','minecart','mine cart','minecrt'],['回忆','memories']],
    jd: [['时间线','timeline','时间缐'],['画廊','gallery']]
  };
  const aliases = new Map();
  for (const group of forms[site]) {
    for (const name of group) aliases.set(name.toLowerCase(),group[Number(en)]);
  }
  const chars = Object.fromEntries(Array.from('請問獎勳畫廳庫密碼藍葉樹圖鑑辭書預礦車時線綫間裡麼獲開啟鎖個點條選擇這憶錯過結局達愛後劇隱藏觸發進關鍵', (c,i) =>
    [c,'请问奖勋画厅库密码蓝叶树图鉴辞书预矿车时线线间里么获开启锁个点条选择这忆错过结局达爱后剧隐藏触发进关键'[i]]));
  // Use the same licensed tw -> cn build as the save guide. Never send the
  // query to a service. Its own guide lookup already waits for this converter.
  let convert, dictionary;
  const han = /\p{Script=Han}/u;
  const dictionaryError = en ? 'We couldn’t convert Traditional Chinese characters. Try Simplified Chinese or English.' : '暂时无法转换繁体字，请先用简体中文或英文搜索。';
  function loadDictionary() {
    if (convert) return Promise.resolve(true);
    if (dictionary) return dictionary;
    dictionary = new Promise(resolve => {
      const script = document.createElement('script');
      let finished = false;
      function finish(ok) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        script.onload = script.onerror = null;
        script.remove();
        if (ok) {
          try { convert = window.OpenCC.Converter({from:'tw',to:'cn'}); }
          catch { convert = undefined; }
        }
        resolve(!!convert);
      }
      const timer = setTimeout(() => finish(false), 8000);
      script.src = '/assets/vendor/opencc-js/t2cn.5009384a6bdc.js';
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      document.head.append(script);
    }).finally(() => { dictionary = undefined; });
    return dictionary;
  }
  // Derived from opencc-js t2cn.5009384a6bdc. Regenerate with the dictionary.
  // One bit per U+4E00–9FFF character. Mark single keys and the last character
  // of every phrase not covered by one. Unknown Han uses OpenCC.
  const keyEnds = atob(
    'AAwCgEAAAAAAAQAAAAAAQAQIAEIAAAAAAAAAACgAAAAAAAAAAAAAAICBEAAAACAAQABAAAAAwAAGABAAIxAAAEELQgAACAQAAAIC' +
    'AAAAMCAAEEIDBKC4QCSCIkAwAQICF0MxgQAEhB2AEIQAgAIgAAAEBgAQBAAAACEAEAAAAgAAAAAAIAQBAJBIgCgAQLAAmLYCBAAC' +
    'AAACACBqDAIqCQAAAAAAoAIAAQIQAAAAACoAAAAGESAUABgAAAAMAAAACCAEgAAASAAEAQAAAAAAIAAAAAAAAAAQAAAAAAIDAACQ' +
    'AAAAAAAAAQCACMAEAAAAAEAABABcBAjARAAEAAJBAEAg2BAAwiEhAgAIJGGAFAOBECEC4EFcACcTAgAABAAAgChMgQAAAAAAgAAA' +
    'AAAAAAAAAAAAAAAIAAAAAAIBgQAgBEAgAIASAACMhAQUACCDAAQIEAFASUiASIjXBYYANAAAAAAlAABAAAABAIBWABAEAAAgAAAA' +
    'AAAgAABAAAAAAgAACgAAAAACAAAAQCAAAAAAAACAgAEwAAiAAAAAIIwJGQACEgQBAQgYAQAACACJAACAAABAAAAFAAAAxBpgAIBp' +
    'AAAAAIAAQCAIEBQRAAAAAAAAAgAAAAAAAAAAgFEgACCCAgQQAAAAAIEAAAAAYJIAkACFQQA1AAhUAQAAAQIIAAAAIAhIAAkAiIEI' +
    'GIBCAIQAAAAIAAAWQSDkDxIIAAAAFAAAAKgAUFEQAiEIBIAAEIJAAQMgAgAAAAAAAAAAAAAAIIAAAABAAAAAIAAAACAAAEAAAGAg' +
    'AAAAAAIABggAAAAYAAGQQBAoAIUYTEhUBARHBBBIRACAMgDAGAHEVYEAEQCAAkcAACgAQAAAAAAAAAAAAAAAAAAIAAQAAAAAAAIA' +
    'AAACAkAAAAAAAAkGAFgQgAoCAAAAAQAADADAAAAAIMAAgABgAAAAApAAgEgMAIEJoCgIDMiSDBgEC5CXfFCAUDocFAAAIECIAQAA' +
    'IAHMACAAABCAEgQAAAAIAAAAgAAAAAAAAAAEAgAoAAAAAAADAQEECAAA0IJAACERAAEIAAAIoEEAAAAAAAAAgAIAAAAAAAAAUAAA' +
    'AAAAAAAiDAAAAAACAAABAAAAAAAAAoACABCxAAAEABAEwICCAEQAAYAAAAAABAAABAgAACEgAAAAAAFARASAAigIAJBBSBAmAApC' +
    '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'
  );
  function needsConversion(text) {
    for (const ch of text.normalize('NFKC')) {
      if (!/\p{Script=Han}/u.test(ch)) continue;
      const i = ch.codePointAt(0) - 0x4e00;
      if (i < 0 || i >= 0x5200 || (keyEnds.charCodeAt(i >> 3) & (1 << (i & 7)))) return true;
    }
    return false;
  }
  function resolveTerm(raw) {
    if (convert || !needsConversion(raw)) return Promise.resolve(query(raw));
    return loadDictionary().then(() => query(raw));
  }
  const degraded = raw => !convert && needsConversion(raw);
  function query(raw) {
    const original = raw.trim();
    const text = original.normalize('NFKC');
    const folded = convert && han.test(text) ? convert(text) :
      needsConversion(text) ? text.replace(/./gu, c => chars[c] || c) : text;
    if (!original || original.length > 128) return folded;
    const phrase = folded.replace(/^(?:请问(?:一下)?|想问一下|我想知道|麻烦问下)[ ,、]*/,'')
      .replace(/^(?:(?:where|how) (?:can|do|could) i (?:find|get|see|check|unlock|view)|where (?:is|are)|show me|what is) (?:the )?/i,'')
      .replace(/[?!。]+$/,'').trim();
    const topic = phrase.replace(/(?:在哪[里儿]?(?:可以)?(?:看|查看|找到?|拿到?|获得)?|怎么(?:拿到?|获得|找|解锁|看|查看)|是什么)(?:呢|呀|啊)?$/,'')
      .replace(/^(?:哪里|在哪[里儿]?|怎么|如何)(?:可以|能)?(?:拿到?|获得|查看|找到?|解锁)/,'').trim();
    // Only drop question words if the whole remaining phrase is known.
    // Unrecognised details (especially day, route and negation) go to the site's own parser.
    if (site === 'jd' && topic !== phrase && /时间线|画廊/.test(topic)) return folded;
    // Exact words and known typos must win over a shorter alias inside them.
    const direct = aliases.get(topic.toLowerCase());
    if (direct) return direct;
    const mapped = window.guideAlias8?.(site,en,topic) ?? topic;
    const known = aliases.get(mapped.toLowerCase());
    if (known) return known;
    if (site === 'pw') {
      const path = topic.match(/^(?:path\s*)?([a-gp])\s*(?:线)?(?:的)?\s*(?:密码|password)$/i);
      if (path) return 'Path '+path[1].toUpperCase()+(en?' password':' 密码');
    }
    if (mapped && (mapped !== topic || window.guideAlias8?.known?.(site,en,topic))) return mapped;
    return phrase || folded;
  }
  const loading = new Map();
  function json(url) {
    const key = String(url);
    if (!loading.has(key)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(),8000);
      const task = fetch(url,{signal:controller.signal}).then(response => {
        if (!response.ok) throw Error('Index HTTP '+response.status);
        return response.json();
      }).finally(() => { clearTimeout(timer); loading.delete(key); });
      loading.set(key, task);
    }
    return loading.get(key);
  }
  function retry(parent,input,action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'guide-retry';
    button.textContent = en ? 'Retry' : '重新搜索';
    button.onclick = () => { input.focus(); action(); };
    parent.append(' ',button);
  }
  window.guide7 = {json, query, retry, resolveTerm, degraded, dictionaryError,
    words: () => forms[site].map(row => row.slice(0,2)),
    fold: value => convert ? convert(value) : value
  };
  if (site === 'kt' || site === 'jd' || typeof window.fuseSearch !== 'function') return;
  const native = window.fuseSearch;
  let pending;
  window.readSearchData = () => {
    pending ??= json(offsetURL('search.json')).then(records => {
      if (!Array.isArray(records) || !records.length) throw Error('Missing search data');
      if (window.guidePrepare7) return {index:window.guidePrepare7(records),run:window.guideSearch7};
      if (site === 'pw') throw Error('Missing hint protection');
      return {index:new window.Fuse(records,kFuseIndexOptions),run:native,records:site === 'dw' ? records : null};
    }).catch(() => { pending = undefined; return null; });
    const raw = document.querySelector('.aa-DetachedContainer .aa-Input')?.value || '';
    return Promise.all([pending,resolveTerm(raw)]).then(([data,term]) => ({data,raw,term}));
  };
  function clear(panel) {
    panel?.querySelector('.guide-search-note')?.remove();
    panel?.classList.remove('guide-search-failed');
  }
  function notify(raw,term,failed) {
    const panel = document.querySelector('.aa-DetachedContainer');
    const input = panel?.querySelector('.aa-Input');
    if (!input || raw.trim() !== input.value.trim()) return;
    clear(panel);
    if (!failed && term.toLowerCase() === raw.trim().toLowerCase()) return;
    const note = document.createElement('div');
    note.className = 'guide-search-note';
    note.setAttribute('role','status');
    if (failed) {
      panel.classList.add('guide-search-failed');
      note.textContent = failed === 'dictionary' ? dictionaryError : en ? 'Couldn’t load the guide index. Check your connection.' : '攻略索引加载失败，请检查网络。';
      retry(note,input, () => input.dispatchEvent(new Event('input',{bubbles:true})));
    } else {
      note.textContent = en ? 'Searching for “'+term+'”' : '按「'+term+'」查找';
    }
    panel.querySelector('.aa-DetachedFormContainer')?.after(note);
  }
  document.addEventListener('input',event => {
    if (event.target.matches?.('.aa-Input')) clear(event.target.closest('.aa-DetachedContainer'));
  },true);
  document.addEventListener('click',event => {
    if (event.target.closest?.('.aa-ClearButton,.aa-DetachedCancelButton')) clear(event.target.closest('.aa-DetachedContainer'));
  },true);
  window.fuseSearch = async (raw,request,options) => {
    const data = request.data;
    const term = request.raw === raw ? request.term : await resolveTerm(raw);
    if (data && term) {
      try {
        // A delayed DW adapter may finish after the first native result.
        if (data.records && window.guidePrepare7) {
          data.index = window.guidePrepare7(data.records);
          data.run = window.guideSearch7;
          data.records = null;
        }
        let rows = await data.run(term,data.index,options);
        // For a character's affection query, lead with their own choice tab.
        // Keep dated, route-specific and story-variation queries untouched.
        if (site === 'pw') {
          const person = term.match(/^([a-z]+)\s+(?:好感度|affection)$/i)?.[1].toLowerCase();
          if (person) {
            const best = rows.find(row => row.href.split('?')[0] === 'mechanics/affection.html' &&
              row.section?.toLowerCase().endsWith(' · ' + person));
            if (best) rows = [best, ...rows.filter(row => row !== best && row.href !== best.href.split('#')[0])];
          }
        }
        // A broad page match would otherwise be forced ahead of the precise
        // section by Quarto. Only remove the redundant parent if both exist.
        if (site === 'et' && /^(?:竞技场|arena)$/i.test(term)) {
          const arena = rows.find(r => r.href.endsWith('#arena'));
          if (arena) {
            const parent = arena.href.split('#')[0];
            rows = [arena, ...rows.filter(r => r !== arena && r.href !== parent)];
          }
        }
        if (site === 'dw' && /^(?:场景|scene|cg)$/i.test(term)) {
          rows = rows.slice().sort((a,b) =>
            Number(b.href.startsWith('collectibles/cg.html')) - Number(a.href.startsWith('collectibles/cg.html')));
        }
        notify(raw,term,!rows.length && degraded(raw) ? 'dictionary' : false);
        if (!rows.length && !degraded(raw)) {
          const field = document.querySelector('.aa-DetachedContainer .aa-Input');
          window.guideSuggest8?.empty(field, raw, term, async suggestion => {
            const text = query(suggestion);
            // Probe the loaded index only, without touching Quarto's last-query cache.
            if (data.run === native) return !!(await data.index.search(text,{...options,limit:1})).length;
            return !!(await data.run(text,data.index,{...options,limit:1})).length;
          });
        }
        return rows;
      } catch { pending = undefined; }
    }
    notify(raw,term,!data || !!term);
    return [];
  };
})();

// Search history is opt-in. A missing key means off, an empty array means on.
// Keep terms separate from the bookshelf, its exports and discussion searches.
;(() => {
  'use strict';
  const site = document.currentScript.dataset.guide;
  const en = document.documentElement.lang.startsWith('en');
  const key = 'carambi.search.v1.' + site + (site === 'et' ? (en ? '.en' : '.zh') : '');
  const native = site === 'jd' || site === 'kt';
  const field = native ? '#kt-search-input' : '.aa-DetachedContainer .aa-Input';
  const box = native ? '#kt-search-dialog[open]' : '.aa-DetachedContainer';
  const head = native ? '.kt-search-head' : '.aa-DetachedFormContainer';
  const t = (zh, english) => en ? english : zh;
  const limit = 8;
  const valid = s => typeof s === 'string' && s.trim() && s.length <= 256;
  const fold = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
  function read() {
    try {
      const terms = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(terms)) return terms.filter(valid).slice(0, limit);
    } catch { /* Disabled or unreadable storage must not block search. */ }
    return null;
  }
  function write(terms) {
    try {
      if (terms === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(terms));
      return true;
    } catch { return false; }
  }
  function remember(input) {
    const value = input.value.trim();
    if (!valid(value)) return;
    const terms = read();
    if (!terms || terms[0] === value) return;
    const rest = terms.filter(term => fold(term) !== fold(value));
    write([value, ...rest].slice(0, limit));
  }
  function button(cls, text, action) {
    const b = document.createElement('button');
    b.className = 'gr-history-' + cls;
    b.type = 'button';
    b.textContent = text;
    b.onclick = action;
    return b;
  }
  function mount(input) {
    const dialog = input.closest(box);
    const header = dialog?.querySelector(head);
    if (!header || dialog.querySelector('.gr-history')) return;
    const panel = document.createElement('div');
    panel.className = 'gr-history';
    const list = document.createElement('div');
    list.className = 'gr-history-list';
    const heading = document.createElement('div');
    heading.className = 'gr-history-heading';
    const title = document.createElement('strong');
    title.textContent = t('最近搜索', 'Recent searches');
    const clear = button('clear', t('清空', 'Clear all'), () => change([]));
    heading.append(title, clear);
    const row = document.createElement('div');
    row.className = 'gr-history-options';
    const toggle = button('toggle', t('记住搜索历史', 'Save search history'),
      () => change(read() === null ? [] : null));
    toggle.setAttribute('role', 'switch');
    const note = document.createElement('span');
    note.setAttribute('role', 'status');
    row.append(toggle, note);
    panel.append(heading, list, row);
    header.after(panel);
    if (!native) panel.addEventListener('touchstart', e => e.stopPropagation(), {passive:true});

    function change(next, index = 0) {
      const ok = write(next);
      refresh();
      note.toggleAttribute('data-error', !ok);
      if (!ok) note.textContent = t('浏览器无法保存更改', 'Could not save changes');
      const buttons = list.querySelectorAll('.gr-history-remove');
      (buttons[Math.min(index, buttons.length - 1)] || toggle).focus({preventScroll:true});
    }
    function reuse(term) {
      input.value = term;
      input.focus({preventScroll:true});
      input.setSelectionRange(term.length, term.length);
      input.dispatchEvent(new Event('input', {bubbles:true}));
    }
    function refresh() {
      panel.hidden = !!input.value;
      list.replaceChildren();
      if (panel.hidden) return;
      const terms = read();
      const enabled = terms !== null;
      toggle.setAttribute('aria-checked', String(enabled));
      note.textContent = t('仅此浏览器', 'This browser only');
      heading.hidden = list.hidden = !terms?.length;
      toggle.title = enabled ? t('关闭后清空最近搜索', 'Turning this off clears recent searches') : '';
      for (const [i, term] of (terms || []).entries()) {
        const chip = document.createElement('span');
        const use = button('term', term, () => reuse(term));
        use.dir = 'auto';
        use.title = term;
        const remove = button('remove', '×', () => {
          const now = read();
          if (now) change(now.filter(item => item !== term), i);
        });
        remove.setAttribute('aria-label', t('删除「' + term + '」', 'Remove “' + term + '”'));
        chip.append(use, remove);
        list.append(chip);
      }
    }
    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; refresh(); });
    input.addEventListener('input', refresh);
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.altKey) return;
      if (e.isComposing || composing || e.keyCode === 229) {
        // KT otherwise clicks the first result when confirming an IME candidate.
        if (site === 'kt') e.stopImmediatePropagation();
        return;
      }
      const selected = document.getElementById(input.getAttribute('aria-activedescendant'));
      if (!selected?.querySelector('.search-result-more')) remember(input);
    }, true);
    if (native) dialog.addEventListener('close', () => {
      composing = false;
      if (!dialog.open) list.replaceChildren();
    });
    dialog.addEventListener('reset', () => requestAnimationFrame(refresh));
    dialog.addEventListener('click', e => {
      if (e.target.closest('#kt-search-clear,.aa-ClearButton')) requestAnimationFrame(refresh);
    }, true);
    function select(e) {
      if (e.type === 'auxclick' && e.button !== 1) return;
      if (!composing && e.target.closest('#kt-search-results a[href],.aa-Item a.search-result-link[href]')) remember(input);
    }
    dialog.addEventListener('click', select, true);
    dialog.addEventListener('auxclick', select, true);
    panel.addEventListener('refresh-history', refresh);
    refresh();
  }
  function sync() {
    const input = document.querySelector(box)?.querySelector(field);
    if (!input) return;
    const panel = input.closest(box).querySelector('.gr-history');
    if (panel) panel.dispatchEvent(new Event('refresh-history'));
    else mount(input);
  }
  document.addEventListener('focusin', e => {
    if (e.target.matches(field)) sync();
  });
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  if (!native) new MutationObserver(() => {
    if (!document.querySelector(box + ' .gr-history')) sync();
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
  sync();
})();
