(function(){
  const DEFAULT_LANG = "ko";
  const supported = ["ko","zh","en"];

  function getLang(){
    const url = new URL(location.href);
    const q = url.searchParams.get("lang");
    const saved = localStorage.getItem("lang");
    const lang = (q && supported.includes(q)) ? q : (saved && supported.includes(saved) ? saved : DEFAULT_LANG);
    return lang;
  }

  function setLang(lang){
    if(!supported.includes(lang)) lang = DEFAULT_LANG;
    localStorage.setItem("lang", lang);
    const url = new URL(location.href);
    url.searchParams.set("lang", lang);
    history.replaceState({}, "", url.toString());
    applyI18n(lang);
    markLangButtons(lang);
    updateMenuLinksWithLang(lang);
  }

  function t(lang, key){
    const dict = (window.I18N && window.I18N[lang]) ? window.I18N[lang] : (window.I18N ? window.I18N[DEFAULT_LANG] : {});
    return dict[key] || key;
  }

  function applyI18n(lang){
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-CN" : (lang === "en" ? "en" : "ko"));
    document.querySelectorAll("[data-i18n]").forEach(el=>{
      const key = el.getAttribute("data-i18n");
      el.textContent = t(lang, key);
    });
  }

  function markLangButtons(lang){
    document.querySelectorAll("[data-lang-btn]").forEach(btn=>{
      btn.classList.toggle("on", btn.getAttribute("data-lang-btn") === lang);
    });
  }

  function updateMenuLinksWithLang(lang){
    document.querySelectorAll("a[data-keep-lang]").forEach(a=>{
      const href = a.getAttribute("href");
      if(!href || /^https?:\/\//i.test(href)) return;
      const url = new URL(href, location.origin);
      url.searchParams.set("lang", lang);
      a.setAttribute("href", url.pathname + url.search);
    });
  }

  function navActive(path){
    const p = location.pathname.replace(/\/+$/, "");
    if (p === "") return path === "/index.html" || path === "/";
    if (p === "/") return path === "/index.html" || path === "/";
    return p === path.replace(/\/+$/, "");
  }

  function session(){
    try{
      return {
        ok: localStorage.getItem("admin_session") === "ok",
        role: localStorage.getItem("admin_role") || "",
      };
    }catch(e){
      return { ok:false, role:"" };
    }
  }

  function mountShell(){
    const lang = getLang();
    const s = session();

    // 로그인 상태면: Console / (Admin은 role=ADMIN일 때만) / Logout
    // 비로그인: Login만
    const authMenu = !s.ok
      ? `<a data-keep-lang href="/login.html" class="${navActive("/login.html") ? "active":""}">Login</a>`
      : `
        <a data-keep-lang href="/console.html" class="${navActive("/console.html") ? "active":""}">My Console</a>
          ${s.role === "ADMIN" ? `<a data-keep-lang href="/admin.html" class="${navActive("/admin.html") ? "active":""}">Admin</a> <a data-keep-lang href="/api/admin/result" class="${navActive("/api/admin/result") ? "active":""}">전송결과</a>` : ``}
        <a href="#" id="logoutLink">Logout</a>
      `;

    const header = `
      <div class="topbar">
        <div class="container">
          <div class="nav">
            <div class="brand">
              <div class="logo"></div>
              <div class="name" data-i18n="brand"></div>
            </div>

            <div style="display:flex; gap:12px; align-items:center">
              <div class="menu" style="display:flex; gap:10px; align-items:center">
                <a data-keep-lang href="/index.html" class="${navActive("/index.html")||navActive("/") ? "active":""}" data-i18n="nav_home"></a>
                <a data-keep-lang href="/pricing.html" class="${navActive("/pricing.html") ? "active":""}" data-i18n="nav_pricing"></a>
                <a data-keep-lang href="/api.html" class="${navActive("/api.html") ? "active":""}" data-i18n="nav_api"></a>
                ${authMenu}
              </div>

              <div class="lang" role="group" aria-label="Language">
                <button type="button" data-lang-btn="ko">KR</button>
                <button type="button" data-lang-btn="zh">CN</button>
                <button type="button" data-lang-btn="en">EN</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const footer = `
      <div class="footer">
        <div class="container">
          <div class="row">
            <div data-i18n="footer_left"></div>
            <div data-i18n="footer_right"></div>
          </div>
        </div>
      </div>
    `;

    const top = document.getElementById("appHeader");
    const bottom = document.getElementById("appFooter");
    if(top) top.innerHTML = header;
    if(bottom) bottom.innerHTML = footer;

    document.querySelectorAll("[data-lang-btn]").forEach(btn=>{
      btn.addEventListener("click", ()=> setLang(btn.getAttribute("data-lang-btn")));
    });

    const logout = document.getElementById("logoutLink");
    if(logout){
      logout.addEventListener("click", (e)=>{
        e.preventDefault();
        try{
          localStorage.removeItem("admin_session");
          localStorage.removeItem("admin_role");
        }catch(e){}
        location.href="/login.html";
      });
    }

    applyI18n(lang);
    markLangButtons(lang);
    updateMenuLinksWithLang(lang);
  }

  window.AppI18n = { getLang, setLang, applyI18n };
  document.addEventListener("DOMContentLoaded", mountShell);
})();


// RESULT_MENU_INJECT_888
(function(){
  try {
    const url = "/api/admin/result";
    const label = "전송결과";

    function addLink(){
      const anchors = Array.from(document.querySelectorAll("a"));
      const adminA = anchors.find(a => (a.textContent||"").trim().toLowerCase() === "admin");
      if (!adminA) return false;

      if (document.querySelector(a[href='+url+'])) return true;

      const a = document.createElement("a");
      a.href = url;
      a.textContent = label;
      a.style.marginLeft = "12px";
      a.style.fontWeight = "800";
      a.style.color = "inherit";
      adminA.insertAdjacentElement("afterend", a);
      return true;
    }

    let tries = 0;
    const t = setInterval(function(){
      tries++;
      if (addLink() || tries > 50) clearInterval(t);
    }, 200);

  } catch(e){}
})();



// RESULT_MENU_FORCE_888
(function(){
  try {
    const url="/api/admin/result";
    const label="전송결과";

    function ensure(){
      if (document.querySelector(a[href='+url+'])) return true;

      // 1) 가장 위쪽에서 nav 후보 찾기
      const nav = document.querySelector("header") || document.querySelector("nav") || document.body;
      if (!nav) return false;

      // 2) 오른쪽 상단에 고정 버튼 형태로 추가
      const a=document.createElement("a");
      a.href=url;
      a.textContent=label;
      a.style.position="fixed";
      a.style.top="14px";
      a.style.right="14px";
      a.style.zIndex="99999";
      a.style.padding="10px 14px";
      a.style.borderRadius="12px";
      a.style.fontWeight="900";
      a.style.background="#111827";
      a.style.color="#ffffff";
      a.style.textDecoration="none";
      a.style.boxShadow="0 10px 25px rgba(0,0,0,.18)";
      document.body.appendChild(a);
      return true;
    }

    let tries=0;
    const t=setInterval(function(){
      tries++;
      if (ensure() || tries>50) clearInterval(t);
    }, 200);
  } catch(e){}
})();


// RESULT_FLOAT_BTN_888
;(function(){
  try {
    var url="/api/admin/result";
    function add(){
      if(document.querySelector("a[href=\""+url+"\"]")) return true;
      var a=document.createElement("a");
      a.href=url; a.textContent="전송결과";
      a.style.position="fixed";
      a.style.top="14px";
      a.style.right="14px";
      a.style.zIndex="99999";
      a.style.padding="10px 14px";
      a.style.borderRadius="12px";
      a.style.fontWeight="900";
      a.style.background="#111827";
      a.style.color="#ffffff";
      a.style.textDecoration="none";
      a.style.boxShadow="0 10px 25px rgba(0,0,0,.18)";
      document.body.appendChild(a);
      return true;
    }
    var t=0; var iv=setInterval(function(){ t++; if(add()||t>50) clearInterval(iv); }, 200);
  } catch(e) {}
})();
