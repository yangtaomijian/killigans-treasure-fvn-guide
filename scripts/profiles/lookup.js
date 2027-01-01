function ktReader(lang, other, comparisons) {
  function legacy(hash) {
    const topic = /^compare-(\d+)$/.exec(hash);
    if (topic) return comparisons[Number(topic[1])];
    const bond = /^([a-z]+)-([a-z]+)$/.exec(hash);
    if (bond && Object.hasOwn(DATA, bond[1]) && DATA[bond[1]].some(r => r.other === bond[2])) {
      return bond[1] + '/bond/' + bond[2];
    }
    return hash;
  }
  return { home: '../index.html', site: 'kt', lang, other, legacy, guide: ktGuideRecords };
}
