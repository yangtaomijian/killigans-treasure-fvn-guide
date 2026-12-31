;(() => {
  const lang = document.documentElement.lang === 'en' ? 'en' : 'zh';
  let pending;
  window.castLookup = async raw => {
    if (!pending) {
      pending = Promise.all([
        guide7.json(new URL('../kt-search.json', location.href)),
        guide7.json(new URL('/assets/kt-search-aliases.json', location.href))
      ]).then(([rows, aliases]) => KTSearchCore.prepare(rows, aliases, lang))
        .catch(error => { pending = null; throw error; });
    }
    const [index, term] = await Promise.all([pending, guide7.resolveTerm(raw)]);
    return KTSearchCore.search(index, term, {limit: 24});
  };
})();
