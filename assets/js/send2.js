(function(){
  const LIMIT_PASTE = 20000;
  const LIMIT_EXCEL = 50000;

  const $ = (id)=>document.getElementById(id);
  const status = (t)=>{ const el=$("status"); if(el) el.textContent=t; };

  const set = new Set();
  let excelParsed = [];

  function normalizePhone(x){
    let s = (x ?? "").toString().trim();
    s = s.replace(/[\s\-().]/g,"");
    if(s.startsWith("+82")) s = "0" + s.slice(3);
    return s.replace(/[^0-9]/g,"");
  }

  function render(){
    const arr = Array.from(set);
    $("toCount").textContent = String(arr.length);
    const list = $("toList");
    const empty = $("toEmpty");

    list.innerHTML = "";
    if(arr.length===0){ empty.style.display="block"; return; }
    empty.style.display="none";

    arr.slice(0,200).forEach(num=>{
      const chip=document.createElement("span");
      chip.className="chip"; chip.textContent=num;
      const x=document.createElement("button");
      x.className="chipx"; x.type="button"; x.textContent="×";
      x.onclick=()=>{ set.delete(num); render(); };
      chip.appendChild(x);
      list.appendChild(chip);
    });
  }

  function parsePhonesFromText(text){
    const raw = (text||"").split(/[\s,;]+/g).map(normalizePhone).filter(Boolean);
    return Array.from(new Set(raw));
  }

  function detectHeader(row0){
    const joined = (row0||[]).map(v=>(v??"").toString().toLowerCase()).join(" ");
    return /phone|전화|휴대|mobile|tel/.test(joined);
  }

  function parseExcelFile(file){
    if(!window.XLSX){
      $("excelNote").textContent=" (XLSX 로딩 실패)";
      status("XLSX NOT LOADED");
      return;
    }
    $("excelCount").textContent="0";
    $("excelNote").textContent="";

    const reader = new FileReader();
    reader.onload = (e)=>{
      try{
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type:"array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header:1, blankrows:false });
        const start = (rows && rows.length && detectHeader(rows[0])) ? 1 : 0;

        const phones=[];
        for(let i=start;i<(rows||[]).length;i++){
          const row = rows[i] || [];
          const p = normalizePhone(row[0]);
          if(p) phones.push(p);
        }
        const uniq = Array.from(new Set(phones));
        excelParsed = uniq;

        $("excelCount").textContent = String(uniq.length);
        if(uniq.length > LIMIT_EXCEL){
          $("excelNote").textContent = ` (최대 ${LIMIT_EXCEL}건 초과: ${uniq.length}건)`;
          status("EXCEL OVER LIMIT");
          return;
        }
        $("excelNote").textContent = uniq.length ? "" : " (전화번호 없음)";
        status("EXCEL PARSED: "+uniq.length);
      }catch(err){
        excelParsed = [];
        $("excelNote").textContent=" (파싱 실패)";
        status("EXCEL PARSE FAIL");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function initTabs(){
    document.querySelectorAll(".tab").forEach(btn=>{
      btn.onclick=()=>{
        document.querySelectorAll(".tab").forEach(b=>b.classList.remove("on"));
        btn.classList.add("on");
        document.querySelectorAll(".tabpane").forEach(p=>p.classList.remove("on"));
        if(btn.dataset.tab==="paste") $("tp-paste").classList.add("on");
        if(btn.dataset.tab==="excel") $("tp-excel").classList.add("on");
      };
    });
  }

  document.addEventListener("DOMContentLoaded", ()=>{
    initTabs();
    render();

    const msg=$("msg");
    msg.addEventListener("input", ()=>{ $("previewBubble").textContent = msg.value.trim()? msg.value : "내용을 입력하면 미리보기가 표시됩니다."; });

    $("pasteArea").addEventListener("input", ()=>{
      $("pasteCount").textContent = String(parsePhonesFromText($("pasteArea").value).length);
    });

    $("pasteApply").onclick=()=>{
      const list=parsePhonesFromText($("pasteArea").value);
      if(list.length>LIMIT_PASTE){ status("PASTE OVER LIMIT"); return alert("붙여넣기 최대 초과"); }
      list.forEach(n=>set.add(n));
      $("pasteArea").value=""; $("pasteCount").textContent="0";
      status("PASTE APPLIED: "+list.length);
      render();
    };

    $("excelFile").addEventListener("change", ()=>{
      const f=$("excelFile").files && $("excelFile").files[0];
      if(f) parseExcelFile(f);
    });

    $("excelApply").onclick=()=>{
      if(!excelParsed.length) return alert("엑셀 파일을 먼저 선택하세요.");
      if(excelParsed.length>LIMIT_EXCEL) return alert("엑셀 최대 초과");
      excelParsed.forEach(n=>set.add(n));
      excelParsed=[];
      $("excelCount").textContent="0";
      $("excelNote").textContent=" (적용됨)";
      $("excelFile").value="";
      status("EXCEL APPLIED");
      render();
    };

    $("clearTo").onclick=()=>{ set.clear(); render(); status("CLEARED"); };

    $("btnTest").onclick=()=>{ status("TEST CLICKED"); alert("테스트 버튼 동작 확인(연동 전)"); };
    $("btnSend").onclick=()=>{ status("SEND CLICKED"); alert("발송 버튼 동작 확인(연동 전)"); };
  });
})();
