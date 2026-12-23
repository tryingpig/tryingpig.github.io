// 공지사항 (사용자 요청 12-23, Company Log 와 같은 방식) — 비공개 저장소의 site/notices.json 하나로
// 접속 때 팝업(한 장에 하나씩 넘기는 카드)과 「공지사항」 쪽(?p=notice.html, 최신순 10개씩)을 그린다.
// 바뀐 날 다음 날부터 보인다. 읽음은 기기·사용자별 localStorage 에만(저장소에 쓰지 않음).
(function () {
  var MAX = 5, DAYS = 14, PER = 10, DOW = "일월화수목금토";
  var $ = function (id) { return document.getElementById(id); };
  var H = null, data = null, me = null, asked = false, page = 0;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function kst(off) { return new Date(Date.now() + 9 * 36e5 - (off || 0) * 864e5).toISOString().slice(0, 10); }
  function day(d) { var t = new Date(d + "T00:00:00Z"); return (t.getUTCMonth() + 1) + "월 " + t.getUTCDate() + "일 (" + DOW[t.getUTCDay()] + ")"; }
  function load() {
    if (!data) {
      data = H.gh("contents/site/notices.json", true).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) { return j.items.filter(function (x) { return x.d < kst(); }).sort(function (a, b) { return b.d < a.d ? -1 : b.d > a.d ? 1 : 0; }); });
      data.catch(function () { data = null; });          // 못 받았으면 다음에 다시
    }
    return data;
  }

  // ── 카드 그림: 그 화면을 단순하게 그린 것(공개 파일이라 실제 내용은 넣지 않는다). 없으면 종 그림 ──
  function T(x, y, s, c, a) { return "<text x='" + x + "' y='" + y + "' class='" + (c || "") + "' text-anchor='" + (a || "start") + "'>" + s + "</text>"; }
  function R(x, y, w, h, c, r) { return "<rect x='" + x + "' y='" + y + "' width='" + w + "' height='" + h + "' rx='" + (r == null ? 3 : r) + "' class='" + c + "'/>"; }
  function P(d, c) { return "<path d='" + d + "' class='" + c + "'/>"; }
  function C(x, y, r, c) { return "<circle cx='" + x + "' cy='" + y + "' r='" + r + "' class='" + c + "'/>"; }
  function each(l, f) { return l.map(f).join(""); }
  var BELL = "<path d='M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z'/><path d='M10 21h4'/>";
  var PIC = {
    watch: R(40, 14, 260, 48, "o", 8) + R(54, 28, 96, 7, "f3") + R(54, 42, 70, 7, "f3") + R(190, 25, 98, 26, "f1", 13)
      + P("M200 38q9 -11 18 0q-9 11 -18 0z", "li") + C(209, 38, 2.6, "fi") + T(225, 42, "모니터링", "inv")
      + P("M170 68v14M165 77l5 6 5-6", "l1") + R(40, 90, 260, 40, "s", 8) + R(54, 106, 88, 8, "f2")
      + each([8, 12, 10, 16, 20], function (h, i) { return R(218 + i * 14, 120 - h, 8, h, i === 4 ? "mk" : "f3", 2); }),
    schedule: each([0, 1, 2, 3, 4, 5, 6], function (i) { return each([0, 1, 2], function (j) {
      var on = j === 1 && i === 3;
      return R(44 + i * 36, 18 + j * 38, 32, 34, on ? "mk" : "s", 4) + ((i * 3 + j * 5) % 4 === 0 || on ? R(49 + i * 36, 38 + j * 38, 22, 6, on ? "f1" : "f2") : ""); }); }),
    chain: each([["원료", 34], ["소재", 106], ["제품", 178], ["수요", 250]], function (x, i) {
      return R(x[1], 26, 56, 32, i === 2 ? "mk" : "s", 7) + T(x[1] + 28, 46, x[0], "b", "middle")
        + (i < 3 ? P("M" + (x[1] + 60) + " 42h8M" + (x[1] + 65) + " 39l3 3-3 3", "l2") : "")
        + each([0, 1, 2], function (j) { return R(x[1], 72 + j * 18, [56, 44, 50][(i + j) % 3], 10, "f3", 5); }); }),
    interests: each([0, 1, 2], function (i) {
      var x = 38 + i * 92;
      return R(x, 22, 80, 100, i === 0 ? "s mb" : "s", 8) + C(x + 18, 42, 8, i === 0 ? "f1" : "f2") + R(x + 32, 38, 36, 8, "f2")
        + P("M" + (x + 10) + " " + [92, 74, 84][i] + "l15 " + [-10, 8, -6][i] + " 15 " + [4, 6, 8][i] + " 15 " + [-14, 5, -12][i] + " 15 -6", "l1") + R(x + 10, 106, 46, 6, "f3"); }),
    share: each([0, 1, 2], function (i) { return R(52 + i * 8, 34 - i * 8, 78, 96, "bgf", 6); }) + T(107, 70, "10장", "b", "middle") + P("M160 72h26M179 65l8 7-8 7", "l1")
      + each([0, 1, 2], function (i) { return R(204 + i * 8, 34 - i * 8, 78, 96, "bgf", 6); }) + T(259, 70, "나머지", "b", "middle"),
    read: R(40, 18, 260, 48, "s", 8) + R(56, 38, 110, 8, "f2") + R(222, 30, 64, 24, "o1", 12) + T(254, 46, "안 읽음", "b", "middle") + P("M170 72v12M165 79l5 6 5-6", "l1")
      + R(40, 92, 260, 40, "s", 8) + R(56, 108, 110, 8, "f3") + R(222, 100, 64, 24, "o", 12) + T(254, 116, "읽음", "", "middle"),
    // 산업 메뉴 — 두 줄 목록, 숫자 색 뜻은 맨 위, 지금 보는 산업에 밑줄
    indmenu: R(40, 16, 10, 8, "mk", 4) + R(54, 17, 40, 6, "f3") + R(110, 16, 10, 8, "f2", 4) + R(124, 17, 40, 6, "f3")
      + each([0, 1], function (j) { return each([0, 1, 2, 3], function (i) {
        var x = 40 + i * 66, y = 42 + j * 44, on = j === 0 && i === 1;
        return R(x, y, 60, 26, "s", 13) + R(x + 10, y + 10, [26, 22, 28, 20][(i + j) % 4], 6, on ? "f1" : "f2") + R(x + 42, y + 9, 10, 8, (i + j) % 3 === 0 ? "mk" : "f3", 4)
          + (on ? P("M" + (x + 8) + " " + (y + 32) + "h44", "l1") : ""); }); }),
    // 폰 메뉴 — 버튼 하나, 누르면 아래로 펼쳐짐
    phonemenu: R(120, 6, 100, 132, "s", 14) + R(130, 16, 58, 20, "f1", 10) + T(152, 30, "메뉴", "inv", "middle") + P("M172 24l4 4 4-4", "li")
      + R(130, 42, 80, 86, "o", 6) + R(138, 52, 40, 6, "f2") + R(138, 67, 50, 6, "f1") + P("M194 68l4 4 4-4", "l2")
      + R(148, 82, 44, 5, "f3") + R(148, 93, 36, 5, "f3") + R(138, 110, 34, 6, "f2"),
    // 공지사항 — 한 장씩 넘기는 카드
    notice: R(108, 12, 124, 122, "s", 10) + R(120, 24, 100, 38, "f3", 6) + R(120, 72, 58, 8, "f1", 4) + R(120, 88, 100, 6, "f3") + R(120, 100, 78, 6, "f3")
      + R(120, 116, 6, 6, "f1") + R(130, 116, 6, 6, "f3") + R(140, 116, 6, 6, "f3") + R(188, 112, 32, 12, "f1", 6) + C(231, 13, 7, "mk"),
    // 한 달 동안 달라진 것 — 쌓인 카드 여러 장이 짧은 글 한 칸으로
    monthly: each([0, 1, 2, 3], function (i) { return R(34 + i * 7, 22 + i * 7, 84, 78, "bgf", 6); }) + R(66, 54, 40, 6, "f3") + R(66, 68, 54, 6, "f3") + R(66, 82, 34, 6, "f3")
      + T(90, 138, "한 달 카드", "", "middle") + P("M158 72h22M173 65l8 7-8 7", "l1")
      + R(196, 18, 118, 104, "s mb", 8) + R(208, 30, 60, 8, "f1", 4)
      + each([0, 1, 2], function (i) { return R(208, 50 + i * 22, 22, 8, i === 1 ? "mk" : "f2", 4) + R(236, 50 + i * 22, [66, 54, 60][i], 6, "f3") + R(236, 60 + i * 22, [44, 58, 36][i], 4, "f3"); })
      + T(255, 138, "달라진 것", "b", "middle"),
    // 결과가 나온 일정 — 예정됐던 것 옆에 실제 결과
    result: T(40, 26, "예정됐던 것") + T(184, 26, "실제 결과") + each([0, 1, 2], function (i) {
      var y = 38 + i * 34;
      return R(40, y, 128, 26, "s", 6) + R(50, y + 10, [84, 70, 92][i], 6, "f2") + P("M172 " + (y + 13) + "h6", "l2")
        + R(184, y, 116, 26, i === 1 ? "o1" : "s", 6) + R(190, y + 5, 66, 16, i === 0 ? "f1" : i === 1 ? "mk" : "f3", 8)
        + T(223, y + 17, ["예정대로", "달라짐", "확인 못 함"][i], i === 0 ? "inv" : "b", "middle") + R(264, y + 10, [28, 22, 26][i], 6, "f3"); })
  };
  function pic(x) {
    var k = x.pic || (x.go || "").replace(/\.html$/, "");
    return PIC[k] ? "<svg viewBox='0 0 340 144' aria-hidden='true'>" + PIC[k] + "</svg>" : "<svg class='nt-ic' viewBox='0 0 24 24' aria-hidden='true'>" + BELL + "</svg>";
  }
  function body(x, h) {
    return "<p class='nt-k'><b>" + (x.k === "new" ? "새 기능" : "바뀜") + "</b>" + esc(x.w) + "</p><" + h + " class='nt-t'" + (h === "h3" ? " id='ntT'" : "") + ">" + esc(x.t) + "</" + h + "><p class='nt-s'>" + esc(x.s) + "</p>"
      + (x.how && x.how.length ? "<ol class='nt-h'>" + each(x.how, function (v) { return "<li><span>" + esc(v) + "</span></li>"; }) + "</ol>" : "");
  }

  // ── 팝업 ──
  var L = [], at = 0, dlg = $("ntDlg");
  function draw() {
    var x = L[at], n = L.length;
    $("ntPic").innerHTML = pic(x); $("ntB").innerHTML = body(x, "h3"); $("ntB").scrollTop = 0;
    $("ntDots").innerHTML = n > 1 ? L.map(function (_, i) { return "<button type='button' data-i='" + i + "' class='" + (i === at ? "on" : "") + "' aria-label='" + n + "개 중 " + (i + 1) + "번째'" + (i === at ? " aria-current='true'" : "") + "></button>"; }).join("") : "";
    $("ntGo").hidden = !x.go; $("ntGo").href = "?p=" + (x.go || "");
    $("ntNext").textContent = at === n - 1 ? "확인" : "다음";
  }
  function move(i) { if (i >= 0 && i < L.length && i !== at) { at = i; draw(); } }
  function seen() { try { return localStorage.getItem("il-notice:" + me) || ""; } catch (e) { return null; } }
  function mark(A) { try { if (me && A.length) localStorage.setItem("il-notice:" + me, A[0].d); } catch (e) {} bell(); }
  dlg.addEventListener("close", function () { load().then(mark).catch(function () {}); });
  dlg.addEventListener("click", function (e) {
    var d = e.target.closest("[data-i]"); if (d) return move(+d.getAttribute("data-i"));
    if (e.target.closest("#ntGo")) { e.preventDefault(); var go = L[at].go; dlg.close(); H.go(go); return; }
    if (e.target.closest("#ntNext") && at < L.length - 1) return move(at + 1);
    if (e.target === dlg || e.target.closest("#ntNext, #ntX")) dlg.close();
  });
  dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") move(at + 1); if (e.key === "ArrowLeft") move(at - 1); });
  var x0 = null, y0 = 0;                                   // 손가락으로 넘기기
  dlg.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener("touchend", function (e) {
    if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(t.clientY - y0)) move(at + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // 안 본 공지(팝업으로 띄우는 것, 2주 안)
  function unread(A) { var s = seen(); return s === null || !me ? [] : A.filter(function (x) { return x.pop !== false && x.d > s && x.d >= kst(DAYS); }); }

  // ── 메뉴 오른쪽 끝의 종: 메뉴는 PC가 만든 쪽 안에 있어서 쪽을 그릴 때마다 붙인다. 안 본 공지가 있으면 점 ──
  function bell() {
    var bar = $("app").querySelector(".barin"); if (!bar) return;
    var b = bar.querySelector(".nt-bell");
    if (!b) {
      b = document.createElement("a"); b.className = "nt-bell"; b.href = "notice.html"; b.title = "공지사항"; b.setAttribute("aria-label", "공지사항");
      b.innerHTML = "<svg viewBox='0 0 24 24' aria-hidden='true'>" + BELL + "</svg><i hidden></i>"; bar.appendChild(b);
    }
    // 계정: Company Log 와 같은 아이디(로그인도 같이 쓴다)
    if (me && !bar.querySelector(".nt-who")) {
      var w = document.createElement("button"); w.type = "button"; w.className = "nt-who"; w.title = "로그아웃"; w.setAttribute("aria-label", me + ", 로그아웃");
      w.innerHTML = "<b class='nt-id'>" + esc(me) + "</b><span>로그아웃</span>";
      w.onclick = function () { if (window.clLogout && confirm(me + " 에서 로그아웃할까요? Company Log 도 같이 로그아웃돼요.")) window.clLogout(); };
      bar.appendChild(w);
    }
    if (H.page() === "notice.html") b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    if (me) load().then(function (A) { var n = unread(A).length; b.querySelector("i").hidden = !n; b.setAttribute("aria-label", n ? "공지사항, 새 공지 " + n + "개" : "공지사항"); }).catch(function () {});
  }

  // ── 산업 목록 메뉴(12-24): 제목 줄에 숫자 색의 뜻을 적고, 항목이 많으면 PC에서 두 줄로 ──
  function sheets() {
    var n = nav(); if (!n) return;
    n.querySelectorAll(".sheet:not(.sheet-ch)").forEach(function (s) {
      if (s.querySelectorAll("a").length > 12) s.classList.add("nt-2");
      if (!s.querySelector(".dots") || s.querySelector(".nt-sh")) return;
      var h = document.createElement("div"), d = s.querySelector(".dayrow"); h.className = "nt-sh";
      h.innerHTML = "<b>산업</b><span>최근 7일</span><span><i class='dot'></i>새 카드</span><span><i class='dot ed'></i>정리판</span><span><i class='dot plus'></i>보강</span><span><i class='dot cand'></i>후보</span>";
      s.insertBefore(h, d ? d.nextSibling : s.firstChild);
    });
  }

  // ── 폰·태블릿 메뉴(12-23, Company Log 처럼): 지금 메뉴 이름 버튼 하나 → 누르면 전체 메뉴 ──
  var small = window.matchMedia("(max-width:900px)"), dim = document.createElement("div");
  dim.className = "nt-dim"; document.body.appendChild(dim);
  function nav() { return $("app").querySelector(".gnav"); }
  function fold(g) {                                                                          // 큰 메뉴는 하나만 펼친다
    nav().querySelectorAll(".gn").forEach(function (x) { x.classList.toggle("on", x === g); x.querySelector(".gn-b").setAttribute("aria-expanded", x === g); });
  }
  function menu(on) {
    var n = nav(), p = $("app").querySelector(".nt-pick"); dim.classList.toggle("on", on); if (!n || !p) return;
    fold(null);                                                                               // 산업이 많아 접힌 채로 열어 큰 메뉴가 한눈에
    n.classList.toggle("on", on); p.setAttribute("aria-expanded", on);
  }
  function pick() {
    var n = nav(); menu(false); if (!n || $("app").querySelector(".nt-pick")) return;
    var g = n.querySelector(".gn.cur"), c = g && g.querySelector(".sheet [aria-current] .nm"), nm = "공지사항", sub = "", p = document.createElement("button");
    if (g) nm = g.querySelector(".gn-b > span").textContent;
    if (c) { c = c.cloneNode(true); c.querySelectorAll(".emo").forEach(function (x) { x.remove(); }); sub = c.textContent.trim(); }
    if (sub === nm) sub = "";
    p.type = "button"; p.className = "nt-pick"; p.setAttribute("aria-expanded", "false"); p.setAttribute("aria-label", "메뉴 열기, 지금은 " + (sub || nm));
    var ic = g && g.querySelector(".gn-b svg, .gn-b .gemo");      // 12-24 큰 메뉴 아이콘이 그림 글자(.gemo)로 바뀜
    p.innerHTML = (ic ? ic.outerHTML : "<svg viewBox='0 0 24 24' aria-hidden='true'>" + BELL + "</svg>") +
      "<span>" + (sub ? esc(nm) + " › <b>" + esc(sub) + "</b>" : "<b>" + esc(nm) + "</b>") + "</span><i aria-hidden='true'>▼</i>";
    n.parentNode.insertBefore(p, n);
  }
  document.addEventListener("click", function (e) {
    if (!small.matches || !e.target.closest) return;
    if (e.target.closest(".nt-pick")) { e.stopPropagation(); menu(!nav().classList.contains("on")); return; }
    var b = e.target.closest("#app .gnav .gn-b");
    if (b) { e.preventDefault(); e.stopPropagation(); var g = b.parentNode; fold(g.classList.contains("on") ? null : g); if (g.classList.contains("on")) nav().scrollTop = g.offsetTop; return; }
    if (dim.classList.contains("on") && (e.target.closest("#app .gnav a") || !e.target.closest("#app .gnav"))) menu(false);
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dim.classList.contains("on")) { menu(false); $("app").querySelector(".nt-pick").focus(); } });
  small.addEventListener("change", function () { menu(false); });

  // ── 「공지사항」 쪽: 첫 화면의 위 메뉴만 두고 본문을 공지로 바꾼다 ──
  function rows(A) {
    var n = Math.ceil(A.length / PER), d = ""; page = Math.min(page, Math.max(n - 1, 0));
    $("ntList").innerHTML = !A.length ? "<p class='nt-s'>아직 공지가 없어요.</p>" : A.slice(page * PER, page * PER + PER).map(function (x) {
      var h = x.d !== d ? "<h2 class='nt-d'>" + day(x.d) + "</h2>" : ""; d = x.d;
      return h + "<article class='nt-r'><div class='nt-pic'>" + pic(x) + "</div><div>" + body(x, "h4") + (x.go ? "<a class='nt-a' href='" + esc(x.go) + "'>보러 가기</a>" : "") + "</div></article>";
    }).join("") + (n > 1 ? "<nav class='nt-pg' aria-label='공지 쪽 넘기기'>" + Array.apply(null, Array(n)).map(function (_, i) {
      return "<button type='button' data-p='" + i + "' aria-label='" + (i + 1) + "쪽'" + (i === page ? " aria-current='page'" : "") + ">" + (i + 1) + "</button>"; }).join("") + "</nav>" : "");
  }
  function list() {
    var app = $("app"), bar = app.querySelector(".bar");
    [].slice.call(app.children).forEach(function (c) { if (c !== bar) c.remove(); });
    app.querySelectorAll(".bar .cur").forEach(function (g) { g.classList.remove("cur"); });
    app.querySelectorAll(".bar [aria-current]").forEach(function (g) { g.removeAttribute("aria-current"); });
    var m = document.createElement("main"); m.className = "wrap nt-main";
    m.innerHTML = "<h1>공지사항</h1><p class='nt-s'>새로 생기거나 바뀐 것을 모아요.</p><div id='ntList'></div>"; app.appendChild(m);
    load().then(function (A) {
      if (!m.isConnected) return; rows(A); mark(A);
      $("ntList").onclick = function (e) {
        var b = e.target.closest("[data-p]"); if (!b || +b.getAttribute("data-p") === page) return;
        page = +b.getAttribute("data-p"); rows(A); window.scrollTo(0, 0); $("ntList").querySelector(".nt-pg [aria-current]").focus({ preventScroll: true });
      };
    }).catch(function () { if (m.isConnected) $("ntList").innerHTML = "<p class='nt-s'>공지를 불러오지 못했어요. 새로고침해 주세요.</p>"; });
  }

  window.ILNotice = {
    after: function (h) { H = h; if (H.page() === "notice.html") list(); bell(); sheets(); pick(); },       // 쪽을 그린 뒤마다
    user: function (id) {                                                                   // 사용자를 확인한 뒤 한 번
      me = id; bell(); if (asked) return; asked = true;
      if (H.page() === "notice.html") { load().then(mark).catch(function () {}); return; }
      if (self !== top || location.hash) return;                                            // 카드 바로 열기 중엔 다음 접속 때
      load().then(function (A) {
        L = unread(A).slice(0, MAX); if (!L.length || document.querySelector("dialog[open]")) return;
        at = 0; draw(); dlg.showModal(); $("ntNext").focus({ preventScroll: true });
      }).catch(function () {});
    }
  };
})();
