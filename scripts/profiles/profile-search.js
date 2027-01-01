// Only load the controlled public guide index when the reader opens search.
// The reader already has every character record for this language.
async function ktGuideRecords() {
  const root = new URL('../', location.href);
  const response = await fetch(new URL('kt-search.json', root));
  if (!response.ok) throw new Error('Guide index unavailable');
  const records = await response.json();
  return records.flatMap(({ type, title, section, text, href }) => {
    if (type === 'profile' || typeof href !== 'string' || href.includes('profiles.html')) return [];
    const url = new URL(href, root);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) ||
        !url.pathname.endsWith('.html') || url.search) return [];
    return [{ title, section, text, href: url.href }];
  });
}
