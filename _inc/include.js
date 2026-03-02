(async () => {
  const head = document.head || document.getElementsByTagName("head")[0];

  // CSS inject
  if (!document.querySelector("link[href=/_inc/include.css]")) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/_inc/include.css";
    head.appendChild(css);
  }

  // load header/footer
  const [h, f] = await Promise.all([
    fetch("/_inc/header.html", {cache:"no-store"}).then(r => r.text()),
    fetch("/_inc/footer.html", {cache:"no-store"}).then(r => r.text()),
  ]);

  if (!document.body) return;

  // already wrapped? then only ensure footer exists
  if (document.querySelector(".site-header") || document.querySelector(".page-container")) {
    if (!document.querySelector(".site-footer")) {
      const fw = document.createElement("div"); fw.innerHTML = f;
      document.body.appendChild(fw);
    }
    return;
  }

  const original = Array.from(document.body.childNodes);
  document.body.innerHTML = "";

  const headerWrap = document.createElement("div");
  headerWrap.innerHTML = h;
  document.body.appendChild(headerWrap);

  const container = document.createElement("main");
  container.className = "page-container";

  const card = document.createElement("section");
  card.className = "page-card";

  original.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) return;
    card.appendChild(node);
  });

  container.appendChild(card);
  document.body.appendChild(container);

  const footerWrap = document.createElement("div");
  footerWrap.innerHTML = f;
  document.body.appendChild(footerWrap);

  // NAV_ACTIVE_SAFE
  try {
    const path = (location.pathname || "/").replace(/\/+$/, "");
    document.querySelectorAll(".site-header .nav a").forEach(a => {
      const href = (a.getAttribute("href") || "").replace(/\/+$/, "");
      if (!href) return;
      if (href === path || (path === "/" && href === "/index.html")) a.classList.add("active");
    });
  } catch(e) {}

})();
