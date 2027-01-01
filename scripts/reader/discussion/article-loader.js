// Keep the jump target available before the article tools arrive.
(() => {
  const runtime = window.__ktDiscussionRuntime;
  const mount = document.getElementById('kt-public-discussion');
  if (!mount || !runtime?.transport || !runtime.getContext()?.pageKey) return;
  const {article} = document.currentScript.dataset;
  const en = document.documentElement.lang.startsWith('en');
  const jump = document.createElement('button');
  jump.id = 'kt-discussion-title';
  jump.type = 'button';
  jump.textContent = en ? 'View discussion' : '查看讨论';
  mount.append(jump);
  mount.hidden = false;

  let observer, pending = false;
  function load() {
    if (pending) return;
    pending = true;
    observer?.disconnect();
    window.removeEventListener('hashchange', navigate);
    window.removeEventListener('popstate', navigate);
    mount.removeEventListener('focusin', load);
    mount.removeEventListener('click', load);
    jump.textContent = en ? 'Loading discussion…' : '正在加载讨论…';
    jump.setAttribute('aria-disabled', 'true');
    function retry() {
      pending = false;
      jump.removeAttribute('aria-disabled');
      jump.textContent = en ? 'Retry discussion' : '重新加载讨论';
      jump.onclick = load;
    }
    function attach() {
      const script = document.createElement('script');
      script.src = article;
      script.dataset.requested = '1';
      script.onerror = retry;
      script.onload = () => {
        const focused = document.activeElement === jump;
        jump.remove();
        if (focused) {
          const title = mount.querySelector('h2');
          if (title) { title.tabIndex = -1; title.focus({preventScroll:true}); }
        }
      };
      document.head.append(script);
    }
    attach();
  }
  function navigate() {
    const params = new URLSearchParams(location.search);
    if (/^#kt-(?:comment-|public-discussion$|discussion-)/i.test(location.hash) ||
        params.has('discussionVersion') || params.has('discussionScope')) load();
  }
  window.addEventListener('hashchange', navigate);
  window.addEventListener('popstate', navigate);
  mount.addEventListener('focusin', load);
  mount.addEventListener('click', load);
  navigate();
  if (pending) return;
  if (typeof IntersectionObserver !== 'function') return load();
  observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) load();
  }, {rootMargin: '320px 0px'});
  observer.observe(mount);
})();
