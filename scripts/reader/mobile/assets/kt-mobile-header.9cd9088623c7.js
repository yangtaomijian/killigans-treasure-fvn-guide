(() => {
  "use strict";
  const root = document.documentElement;
  const header = document.getElementById("quarto-header");
  const container = header?.querySelector(".navbar-container");
  const tools = header?.querySelector(".quarto-navbar-tools");
  const globalTrigger = header?.querySelector(".navbar-toggler");
  const pageTrigger = document.getElementById("kt-page-toc-trigger");
  const theme = document.getElementById("kt-theme-controls");
  const drawer = document.getElementById("navbarCollapse");
  if (!container || !tools || !globalTrigger || !theme || !drawer) return;
  const narrow = matchMedia("(max-width: 991px)");
  const origins = [globalTrigger, pageTrigger].filter(Boolean).map(node => {
    const marker = document.createComment("single-tier control position");
    node.before(marker);
    return { node, marker };
  });
  const originalClick = globalTrigger.getAttribute("onclick");
  const row = document.createElement("div");
  row.id = "kt-mobile-header-row";
  const context = document.createElement("span");
  context.id = "kt-mobile-header-context";
  // Reuse the existing route breadcrumb; Home uses its existing navbar label.
  const breadcrumb = document.querySelector(".kt-page-breadcrumb ol");
  context.textContent = breadcrumb
    ? [...breadcrumb.children].map(node => node.textContent.trim()).join(" › ")
    : header.querySelector('.nav-link[aria-current="page"] .menu-text')?.textContent.trim() || "";
  context.title = context.textContent;
  row.append(context);
  container.append(row);
  let frame = 0;

  function offsets() {
    if (!narrow.matches) return;
    const bounds = header.getBoundingClientRect();
    const top = Math.min(innerHeight, Math.max(0, bounds.bottom));
    root.style.setProperty("--kt-mobile-header-height", `${header.offsetHeight}px`);
    root.style.setProperty("--kt-mobile-panel-top", `${top}px`);
    root.style.setProperty("--kt-global-nav-top", `${top}px`);
  }
  // On reading pages the animated inset only positions open drawers.
  // The KT homepage also uses it to place the journey stage and shortcuts.
  function settleOffsets() {
    cancelAnimationFrame(frame);
    if (!narrow.matches) return;
    const until = performance.now() + 260;
    const tick = () => {
      const classes = document.body.classList;
      if (!narrow.matches || !(classes.contains("kt-home") ||
          classes.contains("kt-page-toc-open") || classes.contains("kt-global-nav-open"))) return;
      offsets();
      if (performance.now() < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  // Opening events fire just before the body class changes. Measure once now
  // and follow the rest of a possible in-flight transition on the next frame.
  function opening() {
    offsets();
    settleOffsets();
  }
  document.addEventListener("kt:page-toc-opening", opening);
  document.addEventListener("kt:global-nav-opening", opening);
  function place() {
    root.classList.toggle("kt-two-tier-mobile", narrow.matches);
    if (narrow.matches) {
      row.prepend(globalTrigger);
      if (pageTrigger) row.append(pageTrigger);
      tools.prepend(theme);
      // Leave native Headroom in charge of scrolling; avoid the collapse toggle's freeze.
      globalTrigger.removeAttribute("onclick");
    } else {
      for (const { node, marker } of origins) marker.after(node);
      drawer.insertBefore(theme, drawer.querySelector(".navbar-nav.ms-auto"));
      if (originalClick !== null) globalTrigger.setAttribute("onclick", originalClick);
      for (const name of ["--kt-mobile-header-height", "--kt-mobile-panel-top", "--kt-global-nav-top"])
        root.style.removeProperty(name);
    }
    offsets();
  }
  narrow.addEventListener("change", () => {
    place();
    // Match Quarto's headerOffset now. Its deferred ResizeObserver can miss
    // a quick round trip and leave the two-row inset on a one-row page.
    const height = header.clientHeight;
    document.body.style.paddingTop = height + "px";
    document.body.setAttribute("data-bs-offset", String(height));
  });

  // Quarto's initial fragment scroll is navigation, not a reading gesture.
  // Keep Headroom running, only protecting its initial mobile presentation.
  let target;
  try { target = document.getElementById(decodeURIComponent(new URL(document.URL).hash.slice(1))); } catch {}
  if (target) {
    root.classList.add("kt-initial-fragment");
    const guard = new AbortController();
    const options = { passive: true, signal: guard.signal };
    const reading = event => !event.defaultPrevented &&
      !event.target.closest?.("#quarto-header,#kt-page-toc-panel,dialog,input,textarea,select,[contenteditable=true]");
    function release() {
      root.classList.remove("kt-initial-fragment");
      guard.abort();
    }
    window.addEventListener("wheel", e => {
      if (e.deltaY > 0 && !e.ctrlKey && reading(e)) release();
    }, options);
    window.addEventListener("keydown", e => {
      if (!e.shiftKey && !e.metaKey && !e.altKey && !e.ctrlKey && reading(e) &&
          ["ArrowDown", "PageDown", "End", " "].includes(e.key) &&
          !(e.key === " " && e.target.closest?.("button,[role=button]"))) release();
    }, options);
    let y;
    window.addEventListener("touchstart", e => {
      y = e.touches.length === 1 && reading(e) ? e.touches[0].clientY : null;
    }, options);
    window.addEventListener("touchmove", e => {
      if (y != null && e.touches.length === 1 && y - e.touches[0].clientY > 5) release();
    }, options);
  }
  new ResizeObserver(offsets).observe(header);
  new MutationObserver(settleOffsets).observe(header, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", offsets);
  window.addEventListener("quarto-hrChanged", settleOffsets);
  header.addEventListener("transitionend", offsets);
  place();
})();
