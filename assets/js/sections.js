(function(){

function normalizePath(p){
  if(!p) return "/";
  p = p.split("?")[0].split("#")[0];
  if(p.length > 1 && p.endsWith("/")) p = p.slice(0,-1);
  return p;
}

function setActiveNav(){
  var path = normalizePath(location.pathname);
  if(path === "/index.html") path = "/";
  var links = document.querySelectorAll(".site-header .nav a");
  links.forEach(function(a){
    a.classList.remove("active");
    var href = normalizePath(a.getAttribute("href") || "");
    var h2 = href.replace(/\.html$/,"");
    if(href === path || (h2 !== "/" && (path === h2 || path.startsWith(h2 + "/")))){
      a.classList.add("active");
    }
  });
}

function setHTML(id, html){
  var el = document.getElementById(id);
  if(el) el.innerHTML = html;
}

function enableReveal(){
  var els = document.querySelectorAll(".reveal");
  if(!("IntersectionObserver" in window)){
    els.forEach(function(e){ e.classList.add("on"); });
    return;
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){
        en.target.classList.add("on");
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  els.forEach(function(e){ io.observe(e); });
}

function countUp(){
  var nums = document.querySelectorAll("[data-count]");
  nums.forEach(function(el){
    var target = parseFloat(el.getAttribute("data-count") || "0");
    var suffix = el.getAttribute("data-suffix") || "";
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var dur = 900;

    var start = null;
    function step(ts){
      if(!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var v = target * (0.15 + 0.85*p);
      if(p < 0.15) v = target * p; // 초반 부드럽게
      el.textContent = v.toFixed(decimals) + suffix;
      if(p < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(decimals) + suffix;
    }
    requestAnimationFrame(step);
  });
}

document.addEventListener("DOMContentLoaded", function(){
  setActiveNav();

  // 메인 섹션이 있을 때만 채움
  if(!document.getElementById("sec-hero")) return;

  setHTML("sec-hero", `
    <div class="container">
      <div class="panel grid hero reveal">
        <h1>888</h1>
        <p class="sub">Secure Messaging Infrastructure</p>
        <p class="motto">No Leak. No Delay. No Exception.</p>
        <div class="cta">
          <a class="btn btn-primary" href="/send.html">System Access</a>
          <a class="btn" href="https://t.me/Dr_simpson_99" target="_blank" rel="noopener noreferrer">Secure Contact</a>
        </div>
      </div>
    </div>
  `);

  setHTML("sec-features", `
    <div class="container">
      <div class="reveal" style="margin-bottom:18px;opacity:.75;font-weight:900">Security Posture</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:26px">
        <div class="panel reveal" style="padding:26px">
          <div style="font-weight:950;margin-bottom:10px">Zero Data Exposure</div>
          <div style="opacity:.65">Isolated processing environment.</div>
        </div>
        <div class="panel reveal" style="padding:26px">
          <div style="font-weight:950;margin-bottom:10px">Encrypted Routing</div>
          <div style="opacity:.65">Protected multi-channel transmission.</div>
        </div>
        <div class="panel reveal" style="padding:26px">
          <div style="font-weight:950;margin-bottom:10px">Internal Monitoring</div>
          <div style="opacity:.65">Real-time traffic surveillance.</div>
        </div>
        <div class="panel reveal" style="padding:26px">
          <div style="font-weight:950;margin-bottom:10px">Failover Architecture</div>
          <div style="opacity:.65">Automatic channel redistribution.</div>
        </div>
      </div>
    </div>
  `);

  setHTML("sec-trust", `
    <div class="container">
      <div class="reveal" style="margin-bottom:18px;opacity:.75;font-weight:900">Operational Metrics</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px">
        <div class="kpi reveal">
          <div class="num" data-count="99.9" data-decimals="1" data-suffix="%">0%</div>
          <div class="lab">Delivery Stability</div>
        </div>
        <div class="kpi reveal">
          <div class="num" data-count="4" data-decimals="0" data-suffix="+">0+</div>
          <div class="lab">Channel Distribution</div>
        </div>
        <div class="kpi reveal">
          <div class="num" data-count="24" data-decimals="0" data-suffix="/7">0/7</div>
          <div class="lab">Monitoring System</div>
        </div>
      </div>
    </div>
  `);

  setHTML("sec-plans", `
    <div class="container">
      <div class="panel grid reveal" style="padding:40px;text-align:center">
        <div style="font-weight:950;margin-bottom:14px">Internal Routing Architecture</div>
        <div style="opacity:.65">Request → Router → Channel Cluster → Carrier → Feedback Loop</div>
      </div>
    </div>
  `);

  setHTML("sec-cta", `
    <div class="container">
      <div class="panel reveal" style="padding:46px;text-align:center">
        <div style="font-size:20px;font-weight:950;margin-bottom:12px">Access to 888 is Restricted.</div>
        <div style="opacity:.65;margin-bottom:22px">Contact for Authorization.</div>
        <a class="btn btn-primary" href="https://t.me/Dr_simpson_99" target="_blank" rel="noopener noreferrer">Telegram Secure Channel</a>
      </div>
    </div>
  `);

  enableReveal();

  // KPI 카운트업: 섹션이 보이면 시작
  var kpiSection = document.getElementById("sec-trust");
  if("IntersectionObserver" in window && kpiSection){
    var started = false;
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting && !started){
          started = true;
          countUp();
          io.disconnect();
        }
      });
    }, { threshold: 0.25 });
    io.observe(kpiSection);
  }else{
    countUp();
  }
});
})();
