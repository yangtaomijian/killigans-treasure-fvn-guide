(() => {
  'use strict';

  function init() {
    const finder = document.getElementById('codex-finder') ||
      document.querySelector('.kt-codex-responsive-table')?.closest('section.level2');
    if (!finder || document.getElementById('kt-extra')) return;
    const en = document.documentElement.lang.startsWith('en');
    const t = (zh, english) => en ? english : zh;
    const cases = [
      {
        label: t('找不到人物书签', 'Missing bookmark'),
        title: t("People · Macsen、Zhokhar 和 Taavi", "People · Macsen, Zhokhar and Taavi"),
        body: t("阿瑞斯 Day 1 晚上就有 Macsen 的书签，漏了也会在 Day 2 开场补上。Day 2 晚上，Killigan 向 Macsen 问完四个问题后，Zhokhar 和 Taavi 的书签会一起出现。", "Macsen’s bookmark appears on the first evening in Aris. If it’s missing, the game adds it at the start of Day 2. Zhokhar and Taavi appear together that evening once Killigan has asked Macsen all four questions."),
        tip: t("其他人物的书签解锁时间见下表「首次出现」一栏。", "For other characters, see “First appears” in the table below."),
        links: [['#codex-people-5', 'Macsen'], ['#codex-people-7', 'Zhokhar'], ['#codex-clutchmates', 'The Clutchmates']]
      },
      {
        label: t('缺普通笔记', 'Missing note'),
        title: t("Notes · 阿瑞斯的税务笔记", "Notes · Taxes in Aris"),
        body: t("普通笔记都在原条目的 Notes 里。比如缺了 World → Aris 的税务笔记，就读回阿瑞斯 Day 6 自由行动前的存档，留一格去 Bestial Alleys，选 Sure 并读完税务对话。", "Ordinary notes appear under Notes in the original entry. For the tax note under World → Aris, reload before free time on Aris Day 6, spend one slot on Bestial Alleys, choose Sure and finish the conversation about taxes."),
        tip: t("其他笔记的取得条件见「后续更新」，有独立标题的附页则要在同一条目下另翻一页。", "“Later updates” lists other notes. Pages with their own titles are separate from Notes under the same bookmark."),
        links: [['#codex-aris-tax', t('税务笔记与时间安排', 'Tax note and time slots')], ['../help.html#help-codex', t('手抄书与存档', 'Codex and saves')]]
      },
      {
        label: t('缺 Macsen 附页', 'Macsen’s page'),
        title: 'People → Macsen · Cute Things He Does',
        body: t("阿瑞斯 Day 11 宴会时，在阳台选 Yes 答应和 Macsen 交往，到了水晶平原 Day 10，手抄书更新后才会多出这张附页。若当时选了 No，即使 Day 8 选过 Romantic，也得读回阳台提问前的存档重选。", "If you agreed to date Macsen on the balcony at the Aris Day 11 banquet, the page appears when the Codex updates on Crystal Plains Day 10. If you chose No, reload before the balcony question even if you picked Romantic on Day 8."),
        tip: t("已经过了水晶平原 Day 10 更新的旧档不一定会自动补上这页。", "Older saves past the Day 10 update may still be missing this page."),
        links: [['#codex-macsen-cute-things', t('附页详情', 'Page details')], ['../reference/relationships.html#macsen-balcony', t('阳台选项', 'Balcony choice')]]
      },
      {
        label: t('缺 Zhokhar 附页', 'Zhokhar’s page'),
        title: 'People → Zhokhar · Things to Tease About',
        body: t("斯派斯港 Day 3 晚餐后和 Zhokhar 私谈时选 Competition，Day 4 晚上手抄书更新后就能看到附页，不必等到 Day 7。若选了 Support，读回私谈前的存档重选即可。", "Choose Competition during the private talk after dinner on Spiceport Day 3 to get the page on the evening of Day 4, before the Day 7 dating decision. If you chose Support, reload before that choice."),
        tip: t("没触发私谈的话，得再往前读档，既要和 Zhokhar 足够亲近，也不能在阿瑞斯的阳台上答应和 Macsen 交往。", "If you missed the talk, go back far enough to build a close bond with Zhokhar without agreeing to date Macsen on the balcony in Aris."),
        links: [['#codex-zhokhar-tease', t('附页详情', 'Page details')], ['../reference/relationships.html#zhokhar-spiceport', t('私谈条件', 'Private talk requirements')]]
      },
      {
        label: t('补领研究附页', 'Research pages'),
        title: t("蓝叶森林 Day 13 还能补领", "A second chance on Blueleaf Grove Day 13"),
        body: t("Day 10 在马车上选 Join in，入夜前就能拿到四张附页。错过了也不用读档，Day 13 大家一起下水前，Macsen 会把笔记交给你，打水漂失手也不影响补领。", "Choose Join in on the wagon on Day 10 to get all four pages by nightfall. If you missed them, Macsen hands over his notes just before the group swim on Day 13, even if you failed at skipping stones."),
        tip: t("四张附页都叫 Balls Research (by Mac)，分别收在 People 里的 Killigan、Zhokhar、Cookie 和 Cabotte 名下，条目总数仍是 56。", "All four pages are titled Balls Research (by Mac). They appear under Killigan, Zhokhar, Cookie and Cabotte in People, so the entry count stays at 56."),
        links: [['#codex-balls-research', t('四张附页', 'All four pages')], ['../guide/blueleaf-grove.html#blueleaf-day13-swim', t('Day 13 泳湖', 'Day 13 swim')]]
      },
      {
        label: t('用预设补看', 'Use presets'),
        title: t("THE WAGON · 两张关系附页", "THE WAGON · Both relationship pages"),
        body: t("从 Trailmarkers 另开 THE WAGON，选好性格后，在「Are you dating anyone?」选 Macsen 或 Zhokhar，就能在 People 里看到对方的附页。想看另一张，再开一次 THE WAGON，改选另一人即可。", "Start THE WAGON from Trailmarkers, choose a personality and pick Macsen or Zhokhar when asked “Are you dating anyone?” You’ll find that partner’s page under People. Start THE WAGON again with the other partner to see the second page."),
        tip: t("同一条普通路线拿不到两张关系附页，两次预设的进度也各自独立，都不会补进原存档。", "A regular playthrough only allows one of these pages. Each preset has its own progress and leaves your original save unchanged."),
        links: [['#codex-special', t('关系附页与补看', 'Optional pages and recovery')], ['../help.html#help-codex', t('存档说明', 'How saves work')]]
      }
    ];
    const box = document.createElement('details');
    box.id = 'kt-extra';
    const summary = document.createElement('summary');
    summary.textContent = t('手抄书查漏', 'Missing Codex entries and pages');
    const options = document.createElement('div');
    options.className = 'kx-options';
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', t('选择要查的项目', 'What are you looking for?'));
    const answer = document.createElement('div');
    answer.id = 'kt-extra-answer';
    answer.setAttribute('aria-live', 'polite');
    answer.setAttribute('aria-atomic', 'true');
    function select(item) {
      Array.from(options.children).forEach((btn, i) => btn.setAttribute('aria-pressed', String(cases[i] === item)));
      const title = document.createElement('strong');
      title.textContent = item.title;
      const body = document.createElement('div');
      body.className = 'kx-line';
      body.textContent = item.body;
      const tip = document.createElement('div');
      tip.className = 'kx-line';
      tip.textContent = item.tip;
      const links = document.createElement('div');
      links.className = 'kx-links';
      for (const [href, label] of item.links) {
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        links.append(link);
      }
      answer.replaceChildren(title, body, tip, links);
    }
    for (const item of cases) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.label;
      button.setAttribute('aria-controls', answer.id);
      button.addEventListener('click', () => select(item));
      options.append(button);
    }
    box.append(summary, options, answer);
    select(cases[0]);
    finder.before(box);
    function reveal() {
      if (location.hash !== '#kt-extra') return;
      box.open = true;
      requestAnimationFrame(() => box.scrollIntoView({ block: 'start' }));
    }
    window.addEventListener('hashchange', reveal);
    reveal();
    // On direct entry the mobile header and text can reflow after initial fragment navigation.
    if (location.hash === '#' + box.id) {
      const stop = new AbortController();
      const cancel = () => stop.abort();
      for (const event of ['touchstart', 'pointerdown', 'wheel', 'keydown', 'pagehide'])
        window.addEventListener(event, cancel, { passive: true, signal: stop.signal });
      function settle() {
        document.fonts.ready.then(() => {
          let last, stable = 0, frames = 0;
          function align() {
            if (stop.signal.aborted || location.hash !== '#' + box.id) return cancel();
            const top = box.getBoundingClientRect().top;
            stable = top === last ? stable + 1 : 0;
            last = top;
            if (++frames < 18 && stable < 4) return requestAnimationFrame(align);
            const margin = parseFloat(getComputedStyle(box).scrollMarginTop);
            if (top < margin - 2 || top > margin + 80)
              box.scrollIntoView({block: 'start', behavior: 'instant'});
            cancel();
          }
          requestAnimationFrame(align);
        });
      }
      if (document.readyState === 'complete') settle();
      else window.addEventListener('load', settle, {once:true, signal:stop.signal});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
