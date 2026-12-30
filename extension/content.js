(() => {
  const FAMILY = "GalacticSmoothExt";
  const ICONS = /icon|awesome|symbol|glyph/i;
  let face = null, job = Promise.resolve();

  async function loadFont() {
    const { font = "" } = await chrome.storage.local.get("font");
    const data = SGA_FONTS[font] || SGA_FONTS["Galactic Smooth"];
    const next = new FontFace(FAMILY, Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer);
    if (face) document.fonts.delete(face);
    face = next;
    document.fonts.add(face);
  }
  const reload = () => (job = job.then(loadFont));

  const changed = new Map(); // element -> its original inline font
  let observer = null, timer = null;
  const roots = new Set();
  const shadowOf = el => el instanceof HTMLElement ? chrome.dom.openOrClosedShadowRoot(el) : null;

  function apply(root) {
    const els = root.querySelectorAll ? [...root.querySelectorAll("*")] : [];
    if (root instanceof Element) els.unshift(root);
    // read every style first, then write, so children don't inherit our change mid-pass
    const todo = [];
    for (const el of els) {
      const shadow = shadowOf(el);
      if (shadow && !roots.has(shadow)) watch(shadow);
      if (!el.style || el.style.fontFamily.includes(FAMILY)) continue;
      const family = getComputedStyle(el).fontFamily;
      if (!family || ICONS.test(family.split(",")[0]) || family.includes(FAMILY)) continue;
      todo.push([el, family]);
    }
    for (const [el, family] of todo) {
      changed.set(el, [el.style.getPropertyValue("font-family"), el.style.getPropertyPriority("font-family")]);
      el.style.setProperty("font-family", `${FAMILY}, ${family}`, "important");
    }
  }

  function watch(root) {
    roots.add(root);
    apply(root);
    observer?.observe(root, { childList: true, subtree: true });
  }

  function on() {
    if (observer) return;
    observer = new MutationObserver(records => {
      for (const r of records)
        for (const n of r.addedNodes) if (n.nodeType === 1) apply(n);
    });
    watch(document.documentElement);
    // Sites like Reddit add hidden (shadow) sections late, or reset styles, without telling us
    timer = setInterval(() => { for (const root of [...roots]) apply(root); }, 1500);
  }

  function off() {
    observer?.disconnect();
    observer = null;
    clearInterval(timer);
    roots.clear();
    for (const [el, [value, priority]] of changed) {
      if (value) el.style.setProperty("font-family", value, priority);
      else el.style.removeProperty("font-family");
    }
    changed.clear();
  }

  reload().then(() => chrome.storage.local.get("enabled"))
    .then(({ enabled = true }) => enabled && on());
  chrome.storage.onChanged.addListener(c => {
    if (c.font) reload();
    if (c.enabled) c.enabled.newValue ? on() : off();
  });
})();
