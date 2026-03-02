(function(){
  function clean(t){return (t||"").replace(/\s+/g," ").trim();}
  function hideOnce(){
    try{
      var H = window.innerHeight;
      var W = window.innerWidth;
      var els = document.querySelectorAll("section,div,footer");
      for(var i=0;i<els.length;i++){
        var e = els[i];
        var t = clean(e.textContent);
        if(!(t.includes("테스트 발송") && t.includes("문자 발송"))) continue;

        var r = e.getBoundingClientRect();

        // "아래쪽 + 큰 바"만 타겟 (상단 버튼 건드리지 않게)
        if(r.top > H*0.55 && r.width > W*0.60 && r.height > 40){
          e.style.opacity = "0";
          e.style.pointerEvents = "none";
          e.style.height = "0";
          e.style.overflow = "hidden";
          e.style.padding = "0";
          e.style.margin = "0";
          e.style.border = "0";
          e.style.boxShadow = "none";
          // 혹시 body padding-bottom으로 공간 남으면 제거
          document.body.style.paddingBottom = "0";
          return true;
        }
      }
    }catch(_e){}
    return false;
  }

  function run(){
    hideOnce();
    // 만들어졌다가 다시 생기는 케이스 대비(몇 번 더)
    setTimeout(hideOnce, 200);
    setTimeout(hideOnce, 800);
    setTimeout(hideOnce, 2000);
    // 계속 생성되는 경우 대비(짧게 5초만 감시)
    var t0 = Date.now();
    var iv = setInterval(function(){
      hideOnce();
      if(Date.now() - t0 > 5000) clearInterval(iv);
    }, 500);
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", run);
  }else{
    run();
  }
})();
