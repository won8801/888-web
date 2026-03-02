(function(){
  const $$ = (q)=>Array.from(document.querySelectorAll(q));

  const onlyDigits = (s)=> (s||"").replace(/\D+/g,"");
  const normalizePhone = (s)=>{
    const d = onlyDigits(s);
    if(!d) return "";
    if(d.length < 8) return "";
    return d;
  };
  const extractPhones = (text)=>{
    const lines = (text||"").split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    const set = new Set();
    for(const line of lines){
      const m = line.match(/(\d[\d\-\s]{6,}\d)/g);
      if(!m) continue;
      const raw = m[m.length-1];
      const p = normalizePhone(raw);
      if(p) set.add(p);
    }
    return Array.from(set);
  };

  function findDirectInput(){
    // "번호 입력" placeholder 우선
    return $$("input,textarea").find(el => (el.placeholder||"").includes("번호")) || null;
  }
  function findAddButton(){
    return $$("button,input[type=button]").find(el => ((el.textContent||el.value||"").trim()==="추가")) || null;
  }

  function addOne(phone){
    const input = findDirectInput();
    const btn = findAddButton();
    if(input && btn){
      input.value = phone;
      input.dispatchEvent(new Event("input",{bubbles:true}));
      btn.click();
      return true;
    }
    return false;
  }
  function addMany(list){
    let ok=0;
    for(const p of list){
      if(addOne(p)) ok++;
    }
    return ok;
  }

  // ===== modal =====
  function ensureModal(){
    if(document.getElementById("px_modal")) return;

    const wrap=document.createElement("div");
    wrap.id="px_modal";
    wrap.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:none;align-items:center;justify-content:center;padding:16px;";
    wrap.innerHTML = `
      <div style="width:min(920px,100%);background:#0f172a;border:1px solid rgba(148,163,184,.22);border-radius:16px;padding:14px;color:#e5e7eb">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div style="font-weight:900">수신번호 가져오기</div>
          <button id="px_close" style="background:#1f2937;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:12px;padding:8px 12px;font-weight:900;cursor:pointer">닫기</button>
        </div>

        <div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <button id="px_tab_paste" style="background:#2563eb;border:1px solid rgba(37,99,235,.7);color:#e5e7eb;border-radius:999px;padding:8px 12px;font-weight:900;cursor:pointer">붙여넣기</button>
          <button id="px_tab_excel" style="background:#1f2937;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:999px;padding:8px 12px;font-weight:900;cursor:pointer">엑셀</button>
          <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
            <span style="font-size:12px;color:#94a3b8">추출</span>
            <span id="px_count" style="font-weight:900">0</span>
            <span style="font-size:12px;color:#94a3b8">건</span>
          </div>
        </div>

        <div id="px_pane_paste" style="margin-top:10px">
          <div style="font-size:12px;color:#94a3b8;margin-bottom:8px">여러 줄로 붙여넣기</div>
          <textarea id="px_text" style="width:100%;min-height:180px;background:#0b1220;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:12px;padding:10px;outline:none"></textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap">
            <button id="px_extract" style="background:#1f2937;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:12px;padding:10px 12px;font-weight:900;cursor:pointer">추출</button>
            <button id="px_apply" style="background:#2563eb;border:1px solid rgba(37,99,235,.7);color:#e5e7eb;border-radius:12px;padding:10px 12px;font-weight:900;cursor:pointer" disabled>적용</button>
          </div>
        </div>

        <div id="px_pane_excel" style="margin-top:10px;display:none">
          <div style="font-size:12px;color:#94a3b8;margin-bottom:8px">.xlsx 파일 (A열=전화번호)</div>
          <input id="px_file" type="file" accept=".xlsx" style="width:100%;background:#0b1220;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:12px;padding:10px" />
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap">
            <button id="px_x_extract" style="background:#1f2937;border:1px solid rgba(148,163,184,.22);color:#e5e7eb;border-radius:12px;padding:10px 12px;font-weight:900;cursor:pointer">추출</button>
            <button id="px_x_apply" style="background:#2563eb;border:1px solid rgba(37,99,235,.7);color:#e5e7eb;border-radius:12px;padding:10px 12px;font-weight:900;cursor:pointer" disabled>적용</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    const modal = wrap;
    const close = document.getElementById("px_close");
    const tabPaste = document.getElementById("px_tab_paste");
    const tabExcel = document.getElementById("px_tab_excel");
    const panePaste = document.getElementById("px_pane_paste");
    const paneExcel = document.getElementById("px_pane_excel");

    close.onclick = ()=>{ modal.style.display="none"; };
    tabPaste.onclick = ()=>{
      panePaste.style.display="block";
      paneExcel.style.display="none";
      tabPaste.style.background="#2563eb";
      tabExcel.style.background="#1f2937";
    };
    tabExcel.onclick = ()=>{
      panePaste.style.display="none";
      paneExcel.style.display="block";
      tabExcel.style.background="#2563eb";
      tabPaste.style.background="#1f2937";
    };
  }

  function openModal(mode){
    ensureModal();
    const modal = document.getElementById("px_modal");
    modal.style.display="flex";
    if(mode==="excel") document.getElementById("px_tab_excel").click();
    else document.getElementById("px_tab_paste").click();
  }

  let lastPaste=[];
  let lastExcel=[];

  function bindOnce(){
    ensureModal();

    const count = document.getElementById("px_count");

    // paste
    const txt = document.getElementById("px_text");
    const pExtract = document.getElementById("px_extract");
    const pApply = document.getElementById("px_apply");

    txt.addEventListener("input", ()=>{
      lastPaste=[];
      count.textContent="0";
      pApply.disabled=true;
    });

    pExtract.onclick = ()=>{
      lastPaste = extractPhones(txt.value);
      count.textContent=String(lastPaste.length);
      pApply.disabled = (lastPaste.length===0);
      alert("붙여넣기 추출: "+lastPaste.length+"건");
    };

    pApply.onclick = ()=>{
      if(!lastPaste.length){ alert("먼저 추출하세요"); return; }
      const ok = addMany(lastPaste);
      pApply.disabled=true;
      alert("적용 완료: "+ok+"건 추가");
    };

    // excel
    const file = document.getElementById("px_file");
    const xExtract = document.getElementById("px_x_extract");
    const xApply = document.getElementById("px_x_apply");

    function loadXlsx(cb){
      if(window.XLSX) return cb();
      const s=document.createElement("script");
      s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
      s.onload=cb;
      s.onerror=()=>alert("엑셀 라이브러리 로드 실패");
      document.head.appendChild(s);
    }

    async function readExcelFirstCol(f){
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, {type:"array"});
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, {header:1, raw:true});
      const set=new Set();
      for(const row of rows){
        const cell = row && row.length ? row[0] : null;
        if(cell===null || cell===undefined) continue;
        const p = normalizePhone(String(cell));
        if(p) set.add(p);
      }
      return Array.from(set);
    }

    file.addEventListener("change", ()=>{
      lastExcel=[];
      count.textContent="0";
      xApply.disabled=true;
    });

    xExtract.onclick = ()=>{
      if(!file.files || !file.files[0]){ alert("엑셀 파일 선택"); return; }
      loadXlsx(async ()=>{
        try{
          lastExcel = await readExcelFirstCol(file.files[0]);
          count.textContent=String(lastExcel.length);
          xApply.disabled = (lastExcel.length===0);
          alert("엑셀 추출: "+lastExcel.length+"건");
        }catch(e){
          console.error(e);
          alert("엑셀 추출 실패");
        }
      });
    };

    xApply.onclick = ()=>{
      if(!lastExcel.length){ alert("먼저 추출하세요"); return; }
      const ok = addMany(lastExcel);
      xApply.disabled=true;
      alert("적용 완료: "+ok+"건 추가");
    };
  }

  let bound=false;
  function open(mode){
    if(!bound){ bound=true; bindOnce(); }
    openModal(mode);
  }

  // 기존 버튼 연결
  function hook(){
    const btnPaste = $$("button,input[type=button],a").find(b => ((b.textContent||b.value||"").trim()==="붙여넣기"));
    const btnExcel = $$("button,input[type=button],a").find(b => ((b.textContent||b.value||"").trim()==="엑셀 업로드"));

    if(btnPaste) btnPaste.addEventListener("click", ()=>open("paste"));
    if(btnExcel) btnExcel.addEventListener("click", ()=>open("excel"));
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
})();
