/* 주식 시세 (데모 데이터) — 추후 실시간 API 연동 시 INDICES/STOCKS 로딩부만 교체 */
(function () {
  "use strict";

  var INDICES = [
    { name: "코스피", base: 2648.76 },
    { name: "코스닥", base: 862.19 },
    { name: "원/달러", base: 1384.5, digits: 1 }
  ];

  var STOCKS = [
    { name: "삼성전자",       code: "005930", prev: 71800,  vol: 14230512 },
    { name: "SK하이닉스",     code: "000660", prev: 208500, vol: 3120484 },
    { name: "LG에너지솔루션", code: "373220", prev: 342000, vol: 284116 },
    { name: "삼성바이오로직스", code: "207940", prev: 781000, vol: 61240 },
    { name: "현대차",         code: "005380", prev: 246500, vol: 812350 },
    { name: "기아",           code: "000270", prev: 118900, vol: 1024770 },
    { name: "NAVER",          code: "035420", prev: 187300, vol: 654208 },
    { name: "카카오",         code: "035720", prev: 41250,  vol: 2891034 },
    { name: "POSCO홀딩스",    code: "005490", prev: 358500, vol: 402913 },
    { name: "셀트리온",       code: "068270", prev: 192400, vol: 733561 }
  ];

  var state = { filter: "all", query: "", rows: [], indices: [] };

  function jitter(base, pct) {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  function tick(v, unit) {
    return Math.round(v / unit) * unit;
  }

  function tickUnit(price) {
    if (price < 2000) return 1;
    if (price < 5000) return 5;
    if (price < 20000) return 10;
    if (price < 50000) return 50;
    if (price < 200000) return 100;
    if (price < 500000) return 500;
    return 1000;
  }

  function fmt(n, digits) {
    return n.toLocaleString("ko-KR", {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    });
  }

  function cls(diff) {
    if (diff > 0) return "up";
    if (diff < 0) return "down";
    return "flat";
  }

  function arrow(diff) {
    if (diff > 0) return "▲";
    if (diff < 0) return "▼";
    return "―";
  }

  function refreshData() {
    state.indices = INDICES.map(function (ix) {
      var value = jitter(ix.base, 0.01);
      return {
        name: ix.name,
        digits: ix.digits == null ? 2 : ix.digits,
        value: value,
        diff: value - ix.base,
        rate: ((value - ix.base) / ix.base) * 100
      };
    });

    state.rows = STOCKS.map(function (s) {
      var price = tick(jitter(s.prev, 0.02), tickUnit(s.prev));
      var diff = price - s.prev;
      return {
        name: s.name,
        code: s.code,
        price: price,
        diff: diff,
        rate: (diff / s.prev) * 100,
        vol: Math.round(jitter(s.vol, 0.15))
      };
    });
  }

  function renderIndices() {
    var grid = document.getElementById("idxGrid");
    if (!grid) return;
    grid.innerHTML = state.indices.map(function (ix) {
      var c = cls(ix.diff);
      return (
        '<div class="idx-card">' +
          '<div class="idx-name">' + ix.name + "</div>" +
          '<div class="idx-value">' + fmt(ix.value, ix.digits) + "</div>" +
          '<div class="idx-diff ' + c + '">' + arrow(ix.diff) + " " +
            fmt(Math.abs(ix.diff), ix.digits) + " (" + ix.rate.toFixed(2) + "%)" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderTable() {
    var body = document.getElementById("stockBody");
    if (!body) return;

    var q = state.query.trim().toLowerCase();
    var rows = state.rows.filter(function (r) {
      if (state.filter === "up" && r.diff <= 0) return false;
      if (state.filter === "down" && r.diff >= 0) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.code.indexOf(q) < 0) return false;
      return true;
    });

    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5" style="text-align:center;opacity:.6;padding:28px">표시할 종목이 없습니다.</td></tr>';
      return;
    }

    body.innerHTML = rows.map(function (r) {
      var c = cls(r.diff);
      return (
        "<tr>" +
          '<td><span class="stock-name">' + r.name + '</span><span class="stock-code">' + r.code + "</span></td>" +
          '<td class="' + c + '">' + fmt(r.price) + "</td>" +
          '<td class="' + c + '">' + arrow(r.diff) + " " + fmt(Math.abs(r.diff)) + "</td>" +
          '<td class="' + c + '">' + (r.rate > 0 ? "+" : "") + r.rate.toFixed(2) + "%</td>" +
          "<td>" + fmt(r.vol) + "</td>" +
        "</tr>"
      );
    }).join("");
  }

  function renderUpdated() {
    var el = document.getElementById("stockUpdated");
    if (!el) return;
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    el.textContent = "마지막 업데이트: " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function refreshAll() {
    refreshData();
    renderIndices();
    renderTable();
    renderUpdated();
  }

  document.addEventListener("DOMContentLoaded", function () {
    var tabs = document.getElementById("stockTabs");
    if (tabs) {
      tabs.addEventListener("click", function (e) {
        var btn = e.target.closest(".tab");
        if (!btn) return;
        tabs.querySelectorAll(".tab").forEach(function (t) { t.classList.remove("on"); });
        btn.classList.add("on");
        state.filter = btn.getAttribute("data-filter") || "all";
        renderTable();
      });
    }

    var search = document.getElementById("stockSearch");
    if (search) {
      search.addEventListener("input", function () {
        state.query = search.value;
        renderTable();
      });
    }

    var refresh = document.getElementById("stockRefresh");
    if (refresh) refresh.addEventListener("click", refreshAll);

    refreshAll();
  });
})();
