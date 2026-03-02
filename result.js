(function(){
  const $ = (id)=>document.getElementById(id);
  const esc = (s)=>String(s ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const state = (t)=>{ $("state").textContent=t; };
  const showErr = (e)=>{ $("err").style.display="block"; $("err").textContent=String(e && e.stack ? e.stack : e); };

  async function api(url){
    const r = await fetch(url);
    if(!r.ok) throw new Error("HTTP "+r.status);
    return await r.json();
  }

  function render(rows){
    const tb=$("tbody");
    if(!rows || rows.length===0){
      tb.innerHTML = "<tr><td colspan='4' style='padding:12px;opacity:.7'>결과 없음</td></tr>";
      return;
    }
    tb.innerHTML = rows.map(r=>{
      return "<tr>"
        + "<td>"+esc(r.UID)+"</td>"
        + "<td>"+esc(r.PHONE)+"</td>"
        + "<td>"+esc(r.VENDOR)+"</td>"
        + "<td><b>"+esc(r.STATUS)+"</b></td>"
        + "</tr>";
    }).join("");
  }

  async function load(qs){
    $("err").style.display="none";
    state("loading...");
    try{
      const url="/api/admin/logs"+(qs?("?"+qs):"");
      const rows=await api(url);
      render(rows);
      state("ok ("+rows.length+")");
    }catch(e){
      showErr(e);
      state("fail");
    }
  }

  $("reloadBtn").addEventListener("click", ()=>load(""));
  $("searchBtn").addEventListener("click", ()=>{
    const phone=$("phone").value.trim();
    const status=$("status").value;
    const qs=new URLSearchParams();
    if(phone) qs.set("phone", phone);
    if(status) qs.set("status", status);
    load(qs.toString());
  });

  load("");
})();
