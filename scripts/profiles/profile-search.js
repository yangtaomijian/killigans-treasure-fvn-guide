// Load the other reader's full-text index only when the visitor searches.
async function ktGuideRecords() {
  const root = new URL('../', location.href);
  const world = typeof WORLD !== 'undefined';
  const other = world ? 'profiles.html' : 'world.html';
  const get = async name => {
    const response = await fetch(new URL(name, root));
    if (!response.ok) throw new Error('Index unavailable');
    return response.json();
  };
  const [guide, extra] = await Promise.allSettled([
    get('kt-search.json'), get(world ? 'kt-people.json' : 'kt-world.json')
  ]);
  if (guide.status === 'rejected' && extra.status === 'rejected') throw guide.reason;
  const records = [];
  for (const {type,title,section,text,href} of (guide.value || [])) {
    if (typeof href !== 'string' || /\/(profiles|world)\.html#/.test(href)) continue;
    const url = new URL(href, root);
    if (url.origin === root.origin && url.pathname.startsWith(root.pathname) &&
        url.pathname.endsWith('.html') && !url.search) {
      records.push({title,section,text,href:url.href});
    }
  }
  for (const {href, section, parts} of (extra.value || [])) {
    if (!href.startsWith('guide/'+other+'#')) continue;
    const [entry, part] = href.split('#')[1].split('/');
    records.push({entry, to:href.slice(6), label:section, rank:part==='start'?0:1, body:parts.join('')});
  }
  return records;
}
