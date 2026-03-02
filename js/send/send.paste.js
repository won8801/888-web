/* send.paste.js */
(function(){
  const C = window.SEND && window.SEND.core;
  if(!C) return;

  const { $$, byId, setBtnEnabled, extractPhonesFromText, findToInput, appendPhonesToInput } = C;

  const pasteBox =
    byId("pasteBox") ||
    byId("pasteTextarea") ||
    $$("textarea").find(t => (t.placeholder||"").includes("붙여")) ||
    null;

  const btnExtract =
    byId("btnPasteExtract") ||
    $$("button,input[type=button]").find(b => (b.textContent||b.value||"").includes("추출")) ||
    null;

  const btnApply =
    byId("btnPasteApply") ||
    $$("button,input[type=button]").find(b => (b.textContent||b.value||"").includes("적용")) ||
    null;

  const countEl =
    byId("pasteCount") ||
    byId("recvCount") ||
    null;

  let last = [];

  if(btnApply) setBtnEnabled(btnApply, false);

  if(btnExtract && pasteBox){
    btnExtract.addEventListener("click", ()=>{
      last = extractPhonesFromText(pasteBox.value);
      if(countEl) countEl.textContent = String(last.length);
      if(btnApply) setBtnEnabled(btnApply, last.length > 0);
      alert("붙여넣기 추출: " + last.length + "건");
    });
  }

  if(btnApply){
    btnApply.addEventListener("click", ()=>{
      const toInput = findToInput();
      if(!toInput){
        alert("수신번호 입력칸 id를 못 찾았습니다. (CALL_TO 등) send.html의 input id를 알려줘.");
        return;
      }
      if(!last.length){
        alert("먼저 추출을 해주세요.");
        return;
      }
      const total = appendPhonesToInput(toInput, last);
      setBtnEnabled(btnApply, false);
      alert("붙여넣기 적용 완료: 총 " + total + "건");
    });
  }
})();
