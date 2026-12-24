// 공지사항 공통 코드 (2026-12-24 사용자 요청: Company Log · Industry Log 가 따로 두 벌이던 것을 한 벌로).
// 두 사이트가 같이 불러 쓴다 — 여기를 고치면 둘 다 바뀐다. 고친 뒤엔 두 사이트 index.html 의 notice-core.js?v= 를 올리고 둘 다 띄워 확인.
//   공통: 다음 날부터 보이기 · 최신순 · 안 본 공지 판정(2주 안, pop:false 제외) · 읽음(기기·사용자별 localStorage) · 카드 팝업(넘기기) · 기록 목록(10개씩)
//   사이트마다: 공지 글 읽는 법(load) · 그림(pic) · 「보러 가기」 주소(popHref·listHref·onGo) · 읽음 키(key) · 태그 차이(tClass·liWrap·dayTag·emptyClass)
// 팝업 틀은 각 사이트 index.html 의 <dialog id="ntDlg"> (ntX · ntPic · ntB · ntGo · ntDots · ntNext), 모양(CSS)은 아직 사이트마다 따로.
(function () {
  var DOTS = 7, DAYS = 14, PER = 10, DOW = "일월화수목금토";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function kst(off) { return new Date(Date.now() + 9 * 36e5 - (off || 0) * 864e5).toISOString().slice(0, 10); }
  function day(d) { var t = new Date(d + "T00:00:00Z"); return (t.getUTCMonth() + 1) + "월 " + t.getUTCDate() + "일 (" + DOW[t.getUTCDay()] + ")"; }

  window.NoticeCore = function (cfg) {
    var data = null, L = [], at = 0, onEnd = null, page = 0, dlg = $("ntDlg");
    var hasGo = cfg.hasGo || function (x) { return !!x.go; };

    // 공지 목록: 오늘 쓴 것은 내일부터. 못 받았으면 다음에 다시 받는다
    function items() {
      if (!data) {
        data = cfg.load().then(function (j) {
          return j.items.filter(function (x) { return x.d < kst(); }).sort(function (a, b) { return b.d < a.d ? -1 : b.d > a.d ? 1 : 0; });
        });
        data.catch(function () { data = null; });
      }
      return data;
    }
    function body(x, h) {
      return "<p class='nt-k'><b>" + (x.k === "new" ? "새 기능" : "바뀜") + "</b>" + esc(x.w) + "</p><" + h + (cfg.tClass ? " class='" + cfg.tClass + "'" : "") + (h === "h3" ? " id='ntT'" : "") + ">" + esc(x.t) + "</" + h + ">"
        + "<p class='nt-s'>" + esc(x.s) + "</p>"
        + (x.how && x.how.length ? "<ol class='nt-h'>" + x.how.map(function (v) { return "<li>" + (cfg.liWrap ? "<span>" + esc(v) + "</span>" : esc(v)) + "</li>"; }).join("") + "</ol>" : "");
    }

    // ── 읽음: 가장 최근 공지 날짜 하나만 적어 둔다. 저장이 안 되는 창(null)에서는 팝업을 안 띄운다 ──
    function seen(me) { try { return localStorage.getItem(cfg.key + me) || ""; } catch (e) { return null; } }
    function unread(A, me) { var s = me ? seen(me) : null, from = kst(DAYS); return s === null ? [] : A.filter(function (x) { return x.pop !== false && x.d > s && x.d >= from; }); }
    function mark(A, me) { try { if (me && A.length) localStorage.setItem(cfg.key + me, A[0].d); } catch (e) {} }

    // ── 카드 팝업 ──
    function draw() {
      var x = L[at], n = L.length;
      $("ntPic").innerHTML = cfg.pic(x); $("ntB").innerHTML = body(x, "h3"); $("ntB").scrollTop = 0;
      $("ntDots").innerHTML = n > DOTS ? "<span style='font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums'>" + (at + 1) + " / " + n + "</span>" : n > 1 ? L.map(function (_, i) { return "<button type='button' data-i='" + i + "' class='" + (i === at ? "on" : "") + "' aria-label='" + n + "개 중 " + (i + 1) + "번째'" + (i === at ? " aria-current='true'" : "") + "></button>"; }).join("") : "";
      $("ntGo").hidden = !hasGo(x); $("ntGo").href = cfg.popHref(x);
      $("ntNext").textContent = at === n - 1 ? "확인" : "다음";
    }
    function move(i) { if (i >= 0 && i < L.length && i !== at) { at = i; draw(); } }
    function popup(list, end) { L = list.slice();   /* 12-25 사용자: 다섯 개로 자르지 않고 안 본 공지는 전부 */ if (!L.length) return; at = 0; onEnd = end || null; draw(); dlg.showModal(); $("ntNext").focus({ preventScroll: true }); }
    if (dlg) {
      dlg.addEventListener("close", function () { var f = onEnd; onEnd = null; if (f) f(); });
      dlg.addEventListener("click", function (e) {
        var d = e.target.closest("[data-i]"); if (d) return move(+d.getAttribute("data-i"));
        if (e.target.closest("#ntGo") && cfg.onGo) { e.preventDefault(); var x = L[at]; dlg.close(); cfg.onGo(x); return; }
        if (e.target.closest("#ntNext") && at < L.length - 1) return move(at + 1);
        if (e.target === dlg || e.target.closest("#ntNext, #ntGo, #ntX")) dlg.close();
      });
      dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") move(at + 1); if (e.key === "ArrowLeft") move(at - 1); });
      var x0 = null, y0 = 0;                                   // 손가락으로 넘기기
      dlg.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      dlg.addEventListener("touchend", function (e) {
        if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0; x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(t.clientY - y0)) move(at + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }

    // ── 기록 목록: 최신순으로 죽, 10개마다 숫자로 넘긴다. el = 목록을 그릴 칸 ──
    function rows(el, A) {
      var n = Math.ceil(A.length / PER), d = "", dt = cfg.dayTag || "h3"; page = Math.min(page, Math.max(n - 1, 0));
      el.innerHTML = !A.length ? "<p class='" + (cfg.emptyClass || "nt-s") + "'>아직 공지가 없어요.</p>" : A.slice(page * PER, page * PER + PER).map(function (x) {
        var h = x.d !== d ? "<" + dt + " class='nt-d'>" + day(x.d) + "</" + dt + ">" : ""; d = x.d;
        return h + "<article class='nt-r'><div class='nt-pic'>" + cfg.pic(x) + "</div><div>" + body(x, "h4") + (hasGo(x) ? "<a class='nt-a' href='" + esc(cfg.listHref(x)) + "'>보러 가기</a>" : "") + "</div></article>";
      }).join("") + (n > 1 ? "<nav class='nt-pg' aria-label='공지 쪽 넘기기'>" + Array.apply(null, Array(n)).map(function (_, i) {
        return "<button type='button' data-p='" + i + "' aria-label='" + (i + 1) + "쪽'" + (i === page ? " aria-current='page'" : "") + ">" + (i + 1) + "</button>"; }).join("") + "</nav>" : "");
    }
    function list(el, A) {
      rows(el, A);
      el.onclick = function (e) {
        var b = e.target.closest("[data-p]"); if (!b || +b.getAttribute("data-p") === page) return;
        page = +b.getAttribute("data-p"); rows(el, A); window.scrollTo(0, 0); el.querySelector(".nt-pg [aria-current]").focus({ preventScroll: true });
      };
    }
    function fail(el) { el.innerHTML = "<p class='" + (cfg.emptyClass || "nt-s") + "'>공지를 불러오지 못했어요. 새로고침해 주세요.</p>"; }

    return { items: items, unread: unread, mark: mark, popup: popup, list: list, fail: fail, esc: esc };
  };
})();
