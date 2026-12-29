(() => {
  'use strict';
  const host = document.querySelector('main .kt-ordinary-page > h1');
  if (!host || document.getElementById('kt-departure')) return;
  const en = document.documentElement.lang.startsWith('en');
  const t = (zh,english) => en ? english : zh;
  const regions = {
    wilds: t('红根镇荒野','Redroot Wilds'),
    aris: t('阿瑞斯','Aris'),
    spiceport: t('斯派斯港','Spiceport')
  };
  // Local dates, never global journey day numbers. Anchor destinations are shared by both languages.
  const checks = [
    ['wilds','Day 8','marchanide-langou',
      t('可补装备','Item returns'), t('战斗前要留档吗？','Should I save before the fight?'),
      t('想比较两种结果，可以在听见求救前另存一份普通存档。如果离开斯派斯港前往蓝叶森林时仍没有 Marchanide Langou，剧情会补发一件，但不会重演当晚剧情或改变阿瑞斯的赠衣结果。',
        'Keep a regular save before the call for help to compare outcomes. If you still lack Marchanide Langou when leaving Spiceport for Blueleaf Grove, the story supplies it. This will not replay that night or change the Aris gift.')],
    ['aris','Day 2','aris-day2-garments',
      t('当场选择','One choice'), t('赠衣能在商店买齐吗？','Can the shop replace either gift?'),
      t('如果还没有 Marchanide Langou，Macsen 会问你要哪件衣服。想拿 Spare Langou 就选「A langou.」，另一件 Hand-me-down Loincloth 可以花 40 Ouros 在商店补买。店里卖的 Aris Langou 和 Spare Langou 是两件不同的装备。',
        'The gift choice appears only without Marchanide Langou. Save before the question and choose “A langou.” for Spare Langou. The other gift, Hand-me-down Loincloth, is sold for 40 Ouros. The shop’s Aris Langou is a different item.')],
    ['aris','Day 5–7','prime-attire',
      t('最晚 Day 7','By Day 7'), t('参赛服还缺哪些准备？','What should I finish before Day 8?'),
      t('想拿 Prime Attire，记得在 Day 5–7 到 Skrilzi Commons 听旧参赛服的传闻，并在 Day 6 或 7 帮忙处理护甲。除了取得当地支持，还要和 Matagoffe、Tofi、Atama 各切磋一次，胜负不限。若到 Day 7 才打完最后一场，就等 Day 8 第一次进场时领奖。',
        'For Prime Attire, hear the rumor at Skrilzi Commons on Days 5–7 and help with the armor on Day 6 or 7. Gain local support and spar with Matagoffe, Tofi and Atama at least once each, win or lose. If you finish the last spar on Day 7, claim the outfit on your first Coliseum visit on Day 8.')],
    ['aris','Day 8','prime-attire',
      t('有条件补领','Last chance'), t('第一次进场前还能补什么？','What can I still finish before entering?'),
      t('若只缺当地支持，先完成当天 Bestial Alleys 或 Skrilzi Commons 的活动。四项准备都要在当天首次进入 Coliseum 前完成，并留两格进场。若进场后才补齐条件，或错过了听传闻、帮忙处理护甲的机会，就得读回更早的普通存档。',
        'If you only need local support, complete today’s activity at Bestial Alleys or Skrilzi Commons first. Finish all four requirements before your first Coliseum visit today and keep two slots to enter. If you missed the rumor, didn’t help with the armor or finished too late, reload an earlier regular save.')],
    ['aris','Day 11','equipment-aris',
      t('宴会前','Before the banquet'), t('普通商店还有机会吗？','Can I still shop?'),
      t('Day 11 是最后一次普通购物机会。先去 General Store 买缺的装备，再去 Purescale Entryway 参加宴会。普通商店此前在 Day 2、5、7、8 可用，Day 6 关门。',
        'Day 11 is the last shopping day. Visit the General Store before heading to Purescale Entryway for the banquet. Earlier shopping days are 2, 5, 7 and 8. The shop is closed on Day 6.')],
    ['aris','Day 11','aris-day2-garments',
      t('需提前安排','Plan ahead'), t('为什么店里少了一件？','Why is an item missing from the shop?'),
      t('持有 Spare Langou 时，商店不卖 Aris Langou，放进共享箱也一样。想换购的话，先另存一份普通存档，在 Day 11 之前的商店日卸下并卖掉 Spare，等下一个商店日再来。',
        'Owning Spare Langou hides Aris Langou from the shop, even if the Spare is in the trunk. If you want to switch, keep a regular save first. Unequip and sell the Spare on an earlier shopping day, then return on a later one. Do not wait until Day 11 to sell.')],
    ['aris','Day 11','prime-attire',
      t('窗口已过','Window closed'), t('赛后找不到参赛服怎么办？','Where did the outfit go after the Summit?'),
      t('赛后会收走你穿去参赛的衣服，Supplies 里留下的纪念物不能穿。若没领到 Prime Attire，读回能够补齐四项准备的普通存档，赶在 Day 7 或 Day 8 当天第一次进 Coliseum 时领取。',
        'The outfit worn in the Summit is removed afterward. Check Supplies for the memento, which cannot be worn. If you missed Prime Attire, reload a regular save early enough to finish preparation. Only the first Coliseum visit on Day 7 or 8 can award it.')],
    ['spiceport','Day 5–6','spiceport-old-fashioned',
      t('首次解锁','First visit to the back room'), t('怎样让店主拿出后仓商品？','How do I unlock the back room?'),
      t('Day 5 下午或 Day 6 自由探索时，留一格去 General Store。先买一件可穿装备，结束购物后选带 Charm 锁形图标的「Anything else in the back?」，再另行购买后仓商品。若选项还锁着，读回购买前的存档，调整穿着并检查 Charm。想等到 Day 6 才问，Day 5 就别买齐九件普通装备。若收到公园邀请，选「Nah」才能自由购物。',
        'Allow one slot for the General Store on the afternoon of Day 5 or during free exploration on Day 6. Buy a wearable, finish shopping and choose “Anything else in the back?” to see the extra stock. If the option is locked, reload a save from before the purchase, change gear and check Charm. To unlock it on Day 6, save at least one of the nine regular items to buy that day. Choose “Nah” if you get the park invitation.')],
    ['spiceport','Day 5–6','spiceport-old-fashioned',
      t('最晚 Day 6','Last chance on Day 6'), t('问过后仓，第二天还要再问吗？','I unlocked the back room on Day 5. Do I have to ask again?'),
      t('Day 5 已经问过的话，沿用同一存档，Day 6 自由探索时花一格去 General Store 就能直接补买，无须再买普通装备或通过 Charm 检查。若收到公园邀请，选「Nah」才能留出购物时间。',
        'No. On the same save, spend one slot at the General Store during Day 6 free exploration. You can buy the extra items directly without buying another wearable or passing another Charm check. If you get the park invitation, choose “Nah” to keep your free time.')],
    ['spiceport','Day 8','spiceport-old-fashioned',
      t('窗口已过','Window closed'), t('剧情再次到店能补买吗？','Can I get it on the story visit?'),
      t('Day 8 只卖普通商品，即使问过后仓也买不到那五件衣物。若还缺旧式服装或 Custom-Made Sandals，得读回 Day 5 下午或 Day 6 能自由进店时的普通存档。',
        'Only regular stock is available on Day 8, even if you unlocked the back room. To get missing Old-Fashioned pieces or Custom-Made Sandals, load a regular save that still allows free shopping on Day 5 afternoon or Day 6.')],
    ['spiceport',t('离港时','Departure'),'marchanide-langou',
      t('只补装备','Item only'), t('早期漏掉的衣物还能拿吗？','Can I still get the earlier garment?'),
      t('离港前往蓝叶森林时，若仍未持有 Marchanide Langou，剧情会补发。想看红根镇荒野 Day 8 的分支，仍需回到当时的战前普通档。',
        'The story supplies Marchanide Langou if you still lack it on the way to Blueleaf Grove. To see the original Redroot Wilds Day 8 branch, return to a regular save before that battle.')]
  ];
  if (!checks.every(row=>document.getElementById(row[2]))) return;
  function el(tag,cls,text) {
    const node=document.createElement(tag);
    node.className=cls;
    if (text) node.textContent=text;
    return node;
  }
  const box=el('details','kt-departure');
  box.id='kt-departure';
  const summary=el('summary','kt-departure-title',t('离开前查漏','Before you leave'));
  summary.append(el('span','kt-departure-note',t('装备与限时机会','Equipment & deadlines')));
  const filters=el('div','kt-departure-filters');
  function field(key,label) {
    const line=el('label','',label), select=el('select','');
    select.id='kt-departure-'+key;
    line.htmlFor=select.id;
    line.append(select);filters.append(line);
    return select;
  }
  const area=field('area',t('所在地区','Region')), day=field('day',t('当地时间','Local day'));
  for (const [key,value] of Object.entries(regions)) area.add(new Option(value,key));
  area.value='aris';
  const results=el('div','kt-departure-results');
  const hint=el('div','kt-departure-help');
  hint.setAttribute('role','status');
  box.append(summary,filters,hint,results);
  const back=el('button','kt-departure-back',t('↑ 返回查漏','↑ Back to checks'));
  back.type='button';
  let origin;
  back.addEventListener('click',()=>{
    box.open=true;
    origin.open=true;
    origin.querySelector('summary').focus({preventScroll:true});
    history.replaceState(history.state,'','#kt-departure');
    origin.scrollIntoView({block:'start'});
    back.remove();
  });
  function render(){
    results.replaceChildren();
    back.remove();
    for(const [region,when,target,status,title,body] of checks){
      if(region!==area.value || (day.value && day.value!==when)) continue;
      const entry=el('details','kt-departure-check'), line=el('summary','');
      if (!day.value) line.append(el('span','kt-departure-when',when));
      line.append(el('span','kt-departure-question',title));
      const note=el('div','kt-departure-answer');
      note.append(el('strong','',status),el('div','',body));
      const a=el('a','',t('查看原文步骤','See full instructions'));
      a.href='#'+target;
      a.addEventListener('click',ev=>{
        if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey||ev.button!==0)return;
        const dest=document.getElementById(target);
        const section=dest.matches('section')?dest:dest.closest('p')?.nextElementSibling;
        const heading=section?.querySelector('h2,h3');
        if(!heading)return;
        origin=entry;
        heading.after(back);
      });
      note.append(a);entry.append(line,note);results.append(entry);
    }
    const n=results.childElementCount;
    hint.textContent=t('共 '+n+' 项，展开后可能有剧透。',n+(n===1?' check':' checks')+' · Spoilers inside');
  }
  function chooseRegion(){
    day.replaceChildren(new Option(t('全部时点','All times'),''));
    for(const when of new Set(checks.filter(row=>row[0]===area.value).map(row=>row[1]))) day.add(new Option(when,when));
    render();
  }
  area.addEventListener('change',chooseRegion);
  day.addEventListener('change',render);
  chooseRegion();
  host.after(box);
})();
