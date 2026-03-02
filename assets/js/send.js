(function(){
  const LIMIT_PASTE = 20000;
  const LIMIT_EXCEL = 50000;

  const TEST_NUMBERS = ["01000000001","01000000002","01000000003"];

  const API_TEST_SEND  = "/appapi/testSend";
  const API_TEST_POLL  = "/appapi/testPoll";
  const API_REAL_SEND  = "/appapi/send";

  function calcBytesUtf8(str){
    let bytes = 0;
    for (let i=0;i<str.length;i++){
      const code = str.charCodeAt(i);
      if (code <= 0x7F) bytes += 1;
      else if (code <= 0x7FF) bytes += 2;
      else if (code >= 0xD800 && code <= 0xDBFF){ bytes += 4; i++; }
      else bytes += 3;
    }
    return bytes;
  }

  const $ = (id)=>document.getElementById(id);

  const msg = $("msg");
  const previewBubble = $("previewBubble");
  const byteNow = $("byteNow");

  const manualInput = $("manualInput");
  const manualAdd = $("manualAdd");

  const pasteArea = $("pasteArea");
  const pasteCount = $("pasteCount");
  const pasteApply = $("pasteApply");

  const toList = $("toList");
  const toEmpty = $("toEmpty");
  const toCount = $("toCount");
  const clearTo = $("clearTo");

  const btnTest = $("btnTest");
  const btnSend = $("btnSend");

  const testTimer = $("testTimer");
  const t1 = $("t1"); const t2 = $("t2"); const t3 = $("t3");

  const testHistory = $("testHistory");
  const testHistoryEmpty = $("testHistoryEmpty");

  const state = { to: new Set(), testLock:false };

  function initTabs(){
    const tabs = document.querySelectorAll(".tab");
    const panes = { manual: $("tab-manual"), paste: $("tab-paste"), excel: $("tab-excel") };
    tabs.forEach(btn=>{
      btn.addEventListener("click", ()=>{
        tabs.forEach(b=>b.classList.remove("on"));
        btn.classList.add("on");
        Object.values(panes).forEach(p=>p.classList.remove("on"));
        panes[btn.dataset.tab].classList.add("on");
      });
    });
  }

  function normalizePhone(x){ return (x||"").replace(/[^0-9]/g,"").trim(); }

  function addPhone(p){
    const n = normalizePhone(p);
    if(!n) return;
    state.to.add(n);
    renderTo();
  }

  function parsePhonesFromText(text){
    const raw = (text||"").split(/[\s,;]+/g).map(normalizePhone).filter(Boolean);
    return Array.from(new Set(raw));
  }

  function renderTo(){
    const arr = Array.from(state.to);
    toCount.textContent = String(arr.length);
    toList.innerHTML = "";
    if(arr.length === 0){ toEmpty.style.display="block"; return; }
    toEmpty.style.display="none";

    arr.slice(0,200).forEach(num=>{
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = num;

      const x = document.createElement("button");
      x.className = "chipx";
      x.type = "button";
      x.textContent = "×";
      x.addEventListener("click", ()=>{ state.to.delete(num); renderTo(); });

      chip.appendChild(x);
      toList.appendChild(chip);
    });

    if(arr.length>200){
      const more = document.createElement("div");
      more.style.opacity=".65";
      more.style.marginTop="10px";
      more.textContent = `표시는 200건까지만. 총 ${arr.length}건`;
      toList.appendChild(more);
    }
  }

  function updatePreview(){
    const v = msg.value || "";
    previewBubble.textContent = v.trim() ? v : "내용을 입력하면 미리보기가 표시됩니다.";
    byteNow.textContent = String(calcBytesUtf8(v));
  }

  const HIST_KEY = "send_test_history_v1";
  function loadHistory(){ try{ return JSON.parse(localStorage.getItem(HIST_KEY)||"[]"); }catch(e){ return []; } }
  function saveHistory(items){ localStorage.setItem(HIST_KEY, JSON.stringify(items.slice(0,3))); }
  function pushHistory(item){ const items=loadHistory(); items.unshift(item); saveHistory(items); renderHistory(); }
  function esc(s){ return (s||"").replace(/[&<>"']/g, m=>({ "&":"&amp;","<":"&lt;",">":"&gt;", "\"":"&quot;","'":"&#39;" }[m])); }
  function renderHistory(){
    const items = loadHistory();
    testHistory.innerHTML = "";
    if(!items.length){ testHistoryEmpty.style.display="block"; return; }
    testHistoryEmpty.style.display="none";
    items.forEach(it=>{
      const box = document.createElement("div");
      box.className = "hist";
      box.innerHTML = `
        <div class="histTop">
          <div><b>${it.time}</b></div>
          <div style="opacity:.7">${it.result}</div>
        </div>
        <div class="histMsg">${esc(it.msg)}</div>
      `;
      testHistory.appendChild(box);
    });
  }

  function setTestLine(el, txt, ok){
    el.textContent = txt;
    el.style.color = ok===true ? "rgba(201,162,39,.95)" : ok===false ? "rgba(255,255,255,.75)" : "rgba(229,231,235,.75)";
  }

  function lockTestBtn(seconds){
    state.testLock = true;
    btnTest.disabled = true;
    btnTest.style.opacity = ".55";
    btnTest.style.cursor = "not-allowed";

    const end = Date.now() + seconds*1000;
    const tick = ()=>{
      const left = Math.max(0, Math.ceil((end - Date.now())/1000));
      testTimer.textContent = left>0 ? `테스트 제한: ${left}s` : "대기";
      if(left<=0){
        state.testLock = false;
        btnTest.disabled = false;
        btnTest.style.opacity = "1";
        btnTest.style.cursor = "pointer";
        return;
      }
      setTimeout(tick, 250);
    };
    tick();
  }

  async function apiPost(url, body){
    const r = await fetch(url, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(body) });
    if(!r.ok) throw new Error("HTTP "+r.status);
    return await r.json();
  }
  async function apiGet(url){
    const r = await fetch(url, { method:"GET" });
    if(!r.ok) throw new Error("HTTP "+r.status);
    return await r.json();
  }

  async function doTest(){
    if(state.testLock) return;
    const text = (msg.value||"").trim();
    if(!text){ alert("메시지를 입력하세요."); return; }

    setTestLine(t1, `${TEST_NUMBERS[0]} : 대기`, null);
    setTestLine(t2, `${TEST_NUMBERS[1]} : 대기`, null);
    setTestLine(t3, `${TEST_NUMBERS[2]} : 대기`, null);

    lockTestBtn(40);

    let ticket = null;
    try{
      const res = await apiPost(API_TEST_SEND, { numbers: TEST_NUMBERS, message: text });
      ticket = res.ticket || null;
    }catch(e){
      setTestLine(t1, `${TEST_NUMBERS[0]} : 실패(연동 필요)`, false);
      setTestLine(t2, `${TEST_NUMBERS[1]} : 실패(연동 필요)`, false);
      setTestLine(t3, `${TEST_NUMBERS[2]} : 실패(연동 필요)`, false);
      pushHistory({ time:new Date().toLocaleString(), result:"FAIL (no api)", msg:text });
      return;
    }

    const timeoutAt = Date.now() + 40000;
    let final = null;

    while(Date.now() < timeoutAt){
      try{
        const pol = await apiGet(`${API_TEST_POLL}?ticket=${encodeURIComponent(ticket)}`);
        if(pol && pol.done){ final = pol; break; }
      }catch(e){}
      await new Promise(r=>setTimeout(r, 1500));
    }

    if(!final){
      setTestLine(t1, `${TEST_NUMBERS[0]} : 실패(타임아웃)`, false);
      setTestLine(t2, `${TEST_NUMBERS[1]} : 실패(타임아웃)`, false);
      setTestLine(t3, `${TEST_NUMBERS[2]} : 실패(타임아웃)`, false);
      pushHistory({ time:new Date().toLocaleString(), result:"FAIL (timeout)", msg:text });
      return;
    }

    const rmap = final.results || {};
    const ok1 = (rmap[TEST_NUMBERS[0]]||"").toUpperCase() === "OK";
    const ok2 = (rmap[TEST_NUMBERS[1]]||"").toUpperCase() === "OK";
    const ok3 = (rmap[TEST_NUMBERS[2]]||"").toUpperCase() === "OK";

    setTestLine(t1, `${TEST_NUMBERS[0]} : ${ok1 ? "통과" : "실패"}`, ok1);
    setTestLine(t2, `${TEST_NUMBERS[1]} : ${ok2 ? "통과" : "실패"}`, ok2);
    setTestLine(t3, `${TEST_NUMBERS[2]} : ${ok3 ? "통과" : "실패"}`, ok3);

    pushHistory({ time:new Date().toLocaleString(), result:(ok1&&ok2&&ok3) ? "PASS" : "FAIL", msg:text });
  }

  async function doSend(){
    const text = (msg.value||"").trim();
    const to = Array.from(state.to);
    if(!to.length){ alert("수신번호를 추가하세요."); return; }
    if(!text){ alert("메시지를 입력하세요."); return; }

    try{
      await apiPost(API_REAL_SEND, { to, message: text });
      alert("요청 완료(결과는 전송결과에서 확인)");
    }catch(e){
      alert("발송 연동이 아직 연결되지 않았습니다.");
    }
  }

  function init(){
    $("maxPaste").textContent = String(LIMIT_PASTE);
    $("maxExcel").textContent = String(LIMIT_EXCEL);

    initTabs();
    renderTo();
    renderHistory();
    updatePreview();

    manualAdd.addEventListener("click", ()=>addPhone(manualInput.value));
    manualInput.addEventListener("keydown", (e)=>{ if(e.key==="Enter"){ e.preventDefault(); addPhone(manualInput.value); } });

    pasteArea.addEventListener("input", ()=>{ pasteCount.textContent = String(parsePhonesFromText(pasteArea.value).length); });
    pasteApply.addEventListener("click", ()=>{
      const list = parsePhonesFromText(pasteArea.value);
      if(list.length > LIMIT_PASTE){
        alert(`붙여넣기 최대 ${LIMIT_PASTE}건을 초과했습니다. (현재 ${list.length}건)`);
        return;
      }
      list.forEach(addPhone);
      pasteArea.value = "";
      pasteCount.textContent = "0";
    });

    clearTo.addEventListener("click", ()=>{ state.to.clear(); renderTo(); });

    msg.addEventListener("input", updatePreview);
    btnTest.addEventListener("click", doTest);
    btnSend.addEventListener("click", doSend);
  }

  document.addEventListener("DOMContentLoaded", init);
})();

/* =========================
   Excel A+B 지원 추가
========================= */

(function(){

const LIMIT_EXCEL = 50000;

function requireXLSX(){
  if(!window.XLSX){
    alert("XLSX 라이브러리가 로드되지 않았습니다.");
    return false;
  }
  return true;
}

function normalizePhone(x){
  let s = (x||"").toString().trim();
  s = s.replace(/[\\s\\-().]/g,"");
  if(s.startsWith("+82")) s = "0" + s.slice(3);
  return s.replace(/[^0-9]/g,"");
}

function parseExcel(file){
  if(!requireXLSX()) return;

  const reader = new FileReader();
  reader.onload = function(e){
    const data = new Uint8Array(e.target.result);
    const wb = XLSX.read(data, { type:"array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header:1 });

    let start = 0;
    if(rows[0] && /phone|전화|mobile/i.test(rows[0].join(" "))) start = 1;

    const phones = [];
    for(let i=start;i<rows.length;i++){
      const p = normalizePhone(rows[i][0]);
      if(p) phones.push(p);
    }

    const uniq = [...new Set(phones)];

    if(uniq.length > LIMIT_EXCEL){
      alert("엑셀 최대 "+LIMIT_EXCEL+"건 초과");
      return;
    }

    if(window.addPhone){
      uniq.forEach(window.addPhone);
      if(window.renderTo) window.renderTo();
    }

    alert("엑셀 "+uniq.length+"건 적용 완료");
  };

  reader.readAsArrayBuffer(file);
}

document.addEventListener("DOMContentLoaded", function(){

  const excelInput = document.getElementById("excelFile");
  if(excelInput){
    excelInput.addEventListener("change", function(){
      const f = this.files && this.files[0];
      if(f) parseExcel(f);
    });
  }

});

})();

/* =========================
   Excel A+B 지원 추가
========================= */

(function(){

const LIMIT_EXCEL = 50000;

function requireXLSX(){
  if(!window.XLSX){
    alert("XLSX 라이브러리가 로드되지 않았습니다.");
    return false;
  }
  return true;
}

function normalizePhone(x){
  let s = (x||"").toString().trim();
  s = s.replace(/[\\s\\-().]/g,"");
  if(s.startsWith("+82")) s = "0" + s.slice(3);
  return s.replace(/[^0-9]/g,"");
}

function parseExcel(file){
  if(!requireXLSX()) return;

  const reader = new FileReader();
  reader.onload = function(e){
    const data = new Uint8Array(e.target.result);
    const wb = XLSX.read(data, { type:"array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header:1 });

    let start = 0;
    if(rows[0] && /phone|전화|mobile/i.test(rows[0].join(" "))) start = 1;

    const phones = [];
    for(let i=start;i<rows.length;i++){
      const p = normalizePhone(rows[i][0]);
      if(p) phones.push(p);
    }

    const uniq = [...new Set(phones)];

    if(uniq.length > LIMIT_EXCEL){
      alert("엑셀 최대 "+LIMIT_EXCEL+"건 초과");
      return;
    }

    if(window.addPhone){
      uniq.forEach(window.addPhone);
      if(window.renderTo) window.renderTo();
    }

    alert("엑셀 "+uniq.length+"건 적용 완료");
  };

  reader.readAsArrayBuffer(file);
}

document.addEventListener("DOMContentLoaded", function(){

  const excelInput = document.getElementById("excelFile");
  if(excelInput){
    excelInput.addEventListener("change", function(){
      const f = this.files && this.files[0];
      if(f) parseExcel(f);
    });
  }

});

})();

/* ===== Excel Upload Hard Patch (A/B 지원) ===== */
(function(){
  const LIMIT_EXCEL = 50000;

  function $(id){ return document.getElementById(id); }

  function normalizePhone(x){
    let s = (x ?? "").toString().trim();
    s = s.replace(/[\s\-().]/g,"");
    if(s.startsWith("+82")) s = "0" + s.slice(3);
    s = s.replace(/[^0-9]/g,"");
    return s;
  }

  function detectHeaderRow(row0){
    try{
      const joined = (row0||[]).map(v => (v??"").toString().toLowerCase()).join(" ");
      return /phone|전화|휴대|mobile|tel/.test(joined);
    }catch(_){ return false; }
  }

  function ensureStore(){
    if(!window.__TO_SET) window.__TO_SET = new Set();
    return window.__TO_SET;
  }

  function renderTo(){
    const set = ensureStore();
    const arr = Array.from(set);

    const toCount = $("toCount");
    const toList = $("toList");
    const toEmpty = $("toEmpty");

    if(toCount) toCount.textContent = String(arr.length);

    if(!toList) return;

    toList.innerHTML = "";
    if(arr.length === 0){
      if(toEmpty) toEmpty.style.display = "block";
      return;
    }
    if(toEmpty) toEmpty.style.display = "none";

    // 200개까지만 칩 표시
    arr.slice(0,200).forEach(num=>{
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = num;

      const x = document.createElement("button");
      x.className = "chipx";
      x.type = "button";
      x.textContent = "×";
      x.addEventListener("click", ()=>{
        set.delete(num);
        renderTo();
      });

      chip.appendChild(x);
      toList.appendChild(chip);
    });

    if(arr.length > 200){
      const more = document.createElement("div");
      more.style.opacity = ".65";
      more.style.marginTop = "10px";
      more.textContent = `표시는 200건까지만. 총 ${arr.length}건`;
      toList.appendChild(more);
    }
  }

  function addMany(list){
    const set = ensureStore();
    list.forEach(p => { const n = normalizePhone(p); if(n) set.add(n); });
    renderTo();
  }

  function parseExcelFile(file){
    if(!window.XLSX){
      alert("엑셀 파싱 라이브러리(XLSX)가 로드되지 않았습니다. (CDN 차단 가능)");
      return;
    }

    const excelCount = $("excelCount");
    const excelNote = $("excelNote");
    if(excelCount) excelCount.textContent = "0";
    if(excelNote) excelNote.textContent = "";

    const reader = new FileReader();
    reader.onload = (e)=>{
      try{
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type:"array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header:1, blankrows:false });

        if(!rows || rows.length === 0){
          if(excelNote) excelNote.textContent = " (빈 파일)";
          return;
        }

        let start = detectHeaderRow(rows[0]) ? 1 : 0;

        const phones = [];
        for(let i=start;i<rows.length;i++){
          const row = rows[i] || [];
          const p = normalizePhone(row[0]); // A열 = phone (A안/B안 공통)
          if(p) phones.push(p);
        }

        const uniq = Array.from(new Set(phones));
        if(excelCount) excelCount.textContent = String(uniq.length);

        if(uniq.length > LIMIT_EXCEL){
          if(excelNote) excelNote.textContent = ` (최대 ${LIMIT_EXCEL}건 초과: ${uniq.length}건)`;
          return;
        }

        if(excelNote) excelNote.textContent = uniq.length ? " (적용됨)" : " (전화번호 없음)";
        addMany(uniq);
      }catch(err){
        if(excelNote) excelNote.textContent = " (파싱 실패)";
      }
    };
    reader.readAsArrayBuffer(file);
  }

  document.addEventListener("DOMContentLoaded", function(){
    // 엑셀 input
    const excelFile = $("excelFile");
    if(excelFile){
      excelFile.addEventListener("change", function(){
        const f = this.files && this.files[0];
        if(f) parseExcelFile(f);
      });
    }

    // 전체삭제
    const clearTo = $("clearTo");
    if(clearTo){
      clearTo.addEventListener("click", function(){
        ensureStore().clear();
        renderTo();
      });
    }

    // 초기 렌더
    renderTo();
  });
})();

/* ===== Button Click Fix Patch ===== */
(function(){
  function $(id){ return document.getElementById(id); }

  function forceEnable(btn){
    if(!btn) return;
    btn.disabled = false;
    btn.removeAttribute("disabled");
    btn.style.pointerEvents = "auto";
    btn.style.opacity = "1";
    btn.style.cursor = "pointer";
  }

  document.addEventListener("DOMContentLoaded", function(){
    const bt = $("btnTest");
    const bs = $("btnSend");

    forceEnable(bt);
    forceEnable(bs);

    // 혹시 상위가 클릭을 막는 경우 대비
    [bt, bs].forEach(function(b){
      if(!b) return;
      b.addEventListener("click", function(e){
        // 눌림 확인 (테스트 용)
        alert(b.id + " clicked");
      }, true);
    });
  });
})();

/* ===== Excel Upload WORKING Patch (A+B) ===== */
(function(){
  const LIMIT_EXCEL = 50000;

  function $(id){ return document.getElementById(id); }

  // 전역 스토어(기존 send.js랑 분리)
  function store(){
    if(!window.__EXCEL_TO_SET) window.__EXCEL_TO_SET = new Set();
    return window.__EXCEL_TO_SET;
  }

  function normalizePhone(x){
    let s = (x ?? "").toString().trim();
    s = s.replace(/[\s\-().]/g,"");
    if(s.startsWith("+82")) s = "0" + s.slice(3);
    s = s.replace(/[^0-9]/g,"");
    return s;
  }

  function detectHeader(row0){
    try{
      const joined = (row0||[]).map(v => (v??"").toString().toLowerCase()).join(" ");
      return /phone|전화|휴대|mobile|tel/.test(joined);
    }catch(_){ return false; }
  }

  function render(){
    const set = store();
    const arr = Array.from(set);

    const toCount = $("toCount");
    const toList  = $("toList");
    const toEmpty = $("toEmpty");

    if(toCount) toCount.textContent = String(arr.length);
    if(!toList) return;

    toList.innerHTML = "";
    if(arr.length === 0){
      if(toEmpty) toEmpty.style.display = "block";
      return;
    }
    if(toEmpty) toEmpty.style.display = "none";

    arr.slice(0,200).forEach(num=>{
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = num;

      const x = document.createElement("button");
      x.className = "chipx";
      x.type = "button";
      x.textContent = "×";
      x.addEventListener("click", ()=>{
        set.delete(num);
        render();
      });

      chip.appendChild(x);
      toList.appendChild(chip);
    });

    if(arr.length > 200){
      const more = document.createElement("div");
      more.style.opacity = ".65";
      more.style.marginTop = "10px";
      more.textContent = `표시는 200건까지만. 총 ${arr.length}건`;
      toList.appendChild(more);
    }
  }

  function addMany(list){
    const set = store();
    list.forEach(v=>{
      const n = normalizePhone(v);
      if(n) set.add(n);
    });
    render();
  }

  function parseExcel(file){
    const excelCount = $("excelCount");
    const excelNote  = $("excelNote");
    if(excelCount) excelCount.textContent = "0";
    if(excelNote)  excelNote.textContent = "";

    if(!window.XLSX){
      if(excelNote) excelNote.textContent = " (XLSX 로딩 실패: CDN 차단 가능)";
      alert("XLSX 라이브러리 로딩 실패. (CDN 차단이면 서버에 파일 올려야 함)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e)=>{
      try{
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type:"array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header:1, blankrows:false });

        if(!rows || rows.length === 0){
          if(excelNote) excelNote.textContent = " (빈 파일)";
          return;
        }

        let start = detectHeader(rows[0]) ? 1 : 0;

        const phones = [];
        for(let i=start;i<rows.length;i++){
          const row = rows[i] || [];
          // A열 = phone (A안/B안 공통)
          const p = normalizePhone(row[0]);
          if(p) phones.push(p);
        }

        const uniq = Array.from(new Set(phones));
        if(excelCount) excelCount.textContent = String(uniq.length);

        if(uniq.length > LIMIT_EXCEL){
          if(excelNote) excelNote.textContent = ` (최대 ${LIMIT_EXCEL}건 초과: ${uniq.length}건)`;
          return;
        }

        if(excelNote) excelNote.textContent = uniq.length ? " (적용됨)" : " (전화번호 없음)";
        addMany(uniq);
      }catch(err){
        if(excelNote) excelNote.textContent = " (파싱 실패)";
      }
    };
    reader.readAsArrayBuffer(file);
  }

  document.addEventListener("DOMContentLoaded", function(){
    const excelFile = $("excelFile");
    if(excelFile){
      excelFile.addEventListener("change", function(){
        const f = this.files && this.files[0];
        if(f) parseExcel(f);
      });
    }

    // 전체삭제 버튼이 있으면 이 패치 스토어도 같이 비움
    const clearTo = $("clearTo");
    if(clearTo){
      clearTo.addEventListener("click", function(){
        store().clear();
        render();
      }, true);
    }

    // 초기 렌더
    render();
  });
})();
