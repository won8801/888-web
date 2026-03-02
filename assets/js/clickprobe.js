(function(){
  function ensureBox(){
    var box = document.getElementById("__clickProbeBox");
    if(box) return box;
    box = document.createElement("div");
    box.id = "__clickProbeBox";
    box.style.position = "fixed";
    box.style.left = "12px";
    box.style.bottom = "12px";
    box.style.zIndex = "2147483647";
    box.style.padding = "10px 12px";
    box.style.borderRadius = "12px";
    box.style.background = "rgba(0,0,0,.72)";
    box.style.border = "1px solid rgba(255,255,255,.18)";
    box.style.color = "#fff";
    box.style.fontWeight = "800";
    box.style.fontSize = "12px";
    box.style.maxWidth = "70vw";
    box.style.pointerEvents = "none";
    box.textContent = "click probe: ready";
    document.body.appendChild(box);
    return box;
  }

  document.addEventListener("DOMContentLoaded", function(){
    var box = ensureBox();
    document.addEventListener("click", function(e){
      var t = e.target;
      var id = t && t.id ? ("#" + t.id) : "";
      var cls = t && t.className ? ("." + String(t.className).trim().replace(/\s+/g,".")) : "";
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "unknown";
      box.textContent = "clicked: " + tag + id + cls;
    }, true);
  });
})();
