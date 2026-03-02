/* send.core.js */
(function(){
  window.SEND = window.SEND || {};

  const $$ = (q)=>Array.from(document.querySelectorAll(q));
  const byId = (id)=>document.getElementById(id);

  const onlyDigits = (s)=> (s||"").replace(/\D+/g,"");
  const normalizePhone = (s)=>{
    const d = onlyDigits(s);
    if(!d) return "";
    if(d.length < 8) return "";
    return d;
  };

  function setBtnEnabled(btn, enabled){
    if(!btn) return;
    btn.disabled = !enabled;
    btn.classList.toggle("disabled", !enabled);
    btn.style.pointerEvents = enabled ? "auto" : "none";
    btn.style.opacity = enabled ? "1" : "0.5";
  }

  function extractPhonesFromText(text){
    const lines = (text||"").split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    const set = new Set();
    for(const line of lines){
      const m = line.match(/(\d[\d\-\s]{6,}\d)/g);
      if(!m) continue;
      const raw = m[m.length-1];
      const phone = normalizePhone(raw);
      if(phone) set.add(phone);
    }
    return Array.from(set);
  }

  // “수신번호 입력칸” 자동 탐색 (맞으면 그대로 쓰고, 아니면 id를 나중에 박아주면 됨)
  function findToInput(){
    return (
      byId("CALL_TO") ||
      byId("callTo") ||
      byId("recv") ||
      $$("input,textarea").find(el => (el.name||"").toLowerCase().includes("call_to")) ||
      null
    );
  }

  function appendPhonesToInput(toInput, phones){
    const cur = (toInput.value||"").trim();
    const curList = extractPhonesFromText(cur.replace(/,/g,"\n"));
    const set = new Set(curList);
    for(const p of phones) set.add(p);
    toInput.value = Array.from(set).join("\n");
    return set.size;
  }

  window.SEND.core = {
    $$, byId,
    normalizePhone,
    setBtnEnabled,
    extractPhonesFromText,
    findToInput,
    appendPhonesToInput
  };
})();
