;(() => {
  'use strict';
  const open = document.querySelector('#cast-search');
  const box = document.querySelector('#cast-find');
  const input = box.querySelector('input');
  const note = box.querySelector('[role=status]');
  const list = box.querySelector('nav');
  const site = open.dataset.site;
  const en = document.documentElement.lang.startsWith('en');
  const t = (zh, english) => en ? english : zh;
  let pending, timer, version = 0;

  function load() {
    if (window.castLookup) return Promise.resolve();
    if (!pending) pending = new Promise((resolve, reject) => {
      const node = document.createElement('script');
      node.src = 'LOOKUP_URL';
      node.dataset.guide = site;
      node.onload = () => window.castLookup ? resolve() : reject();
      node.onerror = reject;
      document.head.append(node);
    }).catch(error => { pending = null; throw error; });
    return pending;
  }

  function render(rows) {
    // A cast lookup can also match late-game walkthrough headings.
    const castFirst = rows[0]?.href.split('#')[0] === 'guide/profiles.html';
    const pages = new Set();
    const links = document.createDocumentFragment();
    for (const {href,title,section} of rows) {
      const url = new URL(href, new URL('../',location.href));
      if (url.origin !== location.origin) continue;
      const local = url.pathname === location.pathname;
      const showSection = local || !castFirst;
      const key = local ? url.hash || '#killigan' : url.pathname + (showSection ? url.hash : '');
      if (pages.has(key)) continue;
      pages.add(key);
      const a = document.createElement('a');
      a.href = local ? key : url.href;
      a.textContent = showSection && section ? section : title;
      if (showSection && section) {
        const label = document.createElement('small');
        label.textContent = local ? t('人物志','Cast') : title;
        a.prepend(label);
      }
      links.append(a);
    }
    list.replaceChildren(links);
    list.scrollTop = 0;
    note.textContent = pages.size ? t(pages.size+' 项结果',pages.size+(pages.size===1?' result':' results'))
      : t('没有找到相关内容','No matches');
  }

  function reset() {
    ++version;
    clearTimeout(timer);
    note.replaceChildren();
    list.replaceChildren();
  }

  async function search() {
    reset();
    const current = version;
    const query = input.value.trim();
    if (!query || !box.open) return;
    timer = setTimeout(() => { note.textContent = t('正在搜索…','Searching…'); }, 180);
    try {
      await load();
      if (current !== version) return;
      const rows = await window.castLookup(query);
      if (current === version) render(rows);
    } catch {
      if (current !== version) return;
      const retry = document.createElement('button');
      retry.textContent = t('重试','Retry');
      retry.onclick = search;
      note.replaceChildren(t('搜索暂时不可用 ','Search unavailable '),retry);
    } finally {
      if (current === version) clearTimeout(timer);
    }
  }

  open.onclick = () => {
    box.showModal();
    input.focus();
    if (input.value) { input.select(); search(); }
  };
  input.oninput = event => {
    reset();
    if (!event.isComposing) timer = setTimeout(search,100);
  };
  input.oncompositionend = () => { reset(); timer = setTimeout(search,100); };
  input.onkeydown = event => {
    if (event.isComposing || event.keyCode === 229) return;
    const first = list.querySelector('a');
    if (event.key === 'Enter') {
      event.preventDefault();
      if (first) first.click(); else search();
    } else if (event.key === 'ArrowDown' && first) {
      event.preventDefault();
      first.focus();
    }
  };
  list.onkeydown = event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'ArrowUp' ? event.target.previousElementSibling || input : event.target.nextElementSibling;
    next?.focus();
  };
  list.onclick = event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    box.close();
    if (link.getAttribute('href') === location.hash) window.scrollTo(0,0);
  };
  box.addEventListener('close', reset);
  open.disabled = false;
})();
