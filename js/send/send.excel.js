/* send.excel.js */
(function(){
  const C = window.SEND && window.SEND.core;
  if(!C) return;

  const { $$, byId, setBtnEnabled, findToInput, appendPhonesToInput, normalizePhone } = C;

  const excelFile =
    byId("excelFile") ||
    $$("input[type=file]").find(i => (i.accept||"").includes("xlsx")) ||
    $$("input[type=file]")[0] ||
    null;

  const btnExtract =
    byId("btnExcelExtract") ||
    $$("button,input[type=button]").find(b => (b.textContent||b.value||"").includes("엑셀") && (b.textContent||b.value||"").includes("추출")) ||
    null;

  const btnApply =
    byId("btnExcelApply") ||
    $$("button,input[type=button]").find(b => (b.textContent||b.value||"").includes("엑셀") && (b.textContent||b.value||"").includes("적용")) ||
    null;

  let last = [];

  function loadXlsx(cb){
    if(window.XLSX) return cb();
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
    s.onload = cb;
    s.onerror = ()=>alert("엑셀 라이브러리 로드 실패(네트워크/차단 확인)");
    document.head.appendChild(s);
  }

  function readExcelFirstCol(file){
    return new Promise((resolve, reject)=>{
      const r = new FileReader();
      r.onload = ()=>{
        try{
          const data = new Uint8Array(r.result);
          const wb = XLSX.read(data, {type:"array"});
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, {header:1, raw:true});
          const set = new Set();
          for(const row of rows){
            const cell = row && row.length ? row[0] : null;
            if(cell===null || cell===undefined) continue;
            const phone = normalizePhone(String(cell));
            if(phone) set.add(phone);
          }
          resolve(Array.from(set));
        }catch(e){ reject(e); }
      };
      r.onerror = ()=>reject(new Error("파일 읽기 실패"));
      r.readAsArrayBuffer(file);
    });
  }

  if(btnApply) setBtnEnabled(btnApply, false);

  if(excelFile){
    excelFile.addEventListener("change", ()=>{
      last = [];
      if(btnApply) setBtnEnabled(btnApply, false);
    });
  }

  if(btnExtract){
    btnExtract.addEventListener("click", ()=>{
      if(!excelFile || !excelFile.files || !excelFile.files[0]){
        alert("엑셀 파일을 먼저 선택하세요.");
        return;
      }
      loadXlsx(async ()=>{
        try{
          last = await readExcelFirstCol(excelFile.files[0]);
          if(btnApply) setBtnEnabled(btnApply, last.length > 0);
          alert("엑셀 추출: " + last.length + "건");
        }catch(e){
          console.error(e);
          alert("엑셀 추출 실패: " + (e.message||e));
        }
      });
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
        alert("먼저 엑셀 추출을 해주세요.");
        return;
      }
      const total = appendPhonesToInput(toInput, last);
      setBtnEnabled(btnApply, false);
      alert("엑셀 적용 완료: 총 " + total + "건");
    });
  }
})();
