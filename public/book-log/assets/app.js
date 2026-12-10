/* Book Log — 화면 (2026-12-10 껍데기)
   데이터: data/books.json (비공개 저장소). 표지: data/covers/<id>.jpg 처럼 저장소 안 경로.
   표지 그림도 비공개 저장소라 <img src> 로 바로 못 열어서 fetch(토큰) → blob 주소로 띄운다.
   주소: #/ 책장 · #/book/<id> 책 · #/insight 투자 인사이트(준비 중)
   ?demo=1 이면 가짜 책으로 화면만 미리 본다(저장소 안 읽음). */
(function () {
  'use strict';
  var DEMO = /[?&]demo=1\b/.test(location.search);
  var app = document.getElementById('app');
  var books = null;
  var coverCache = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }

  /* ── 다크/라이트 ── */
  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ── 데이터 ── */
  function load() {
    if (DEMO) return Promise.resolve(demoBooks());
    return fetch('data/books.json', {cache: 'no-cache'}).then(function (r) {
      if (!r.ok) throw new Error('books.json ' + r.status);
      return r.json();
    }).then(function (j) { return (j && j.books) || []; });
  }

  function demoBooks() {
    var t = ['예시 책 하나', '두 번째 예시 책', '조금 긴 제목의 세 번째 예시 책', '네 번째', '다섯 번째 예시', '여섯 번째 예시 책'];
    return t.map(function (title, i) {
      var qs = [];
      for (var k = 0; k < (i === 0 ? 4 : i % 3); k++) {
        qs.push({id: 'q' + k, text: '여기에 밑줄 친 구절이 들어갑니다. (화면 확인용 예시 문장 ' + (k + 1) + ')',
          page: 20 + k * 37, added: '2026-12-1' + k, note: k === 0 ? '내 생각을 한 줄 남기는 자리' : '', tags: k % 2 ? ['리스크'] : ['인내', '복리']});
      }
      return {id: 'demo' + i, title: title, author: '지은이 ' + (i + 1), publisher: '출판사', status: i < 2 ? 'reading' : 'done',
        started: '2026-1' + (i % 2) + '-0' + (i + 1), finished: i < 2 ? '' : '2026-11-2' + i, quotes: qs};
    });
  }

  /* ── 표지 ── */
  var PALETTE = ['#3b5b6e', '#6e4a3b', '#3f5e45', '#5a4670', '#7a5a2a', '#2f4a5c', '#6a3b4f', '#4c5a2e'];
  function hashColor(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return PALETTE[h % PALETTE.length]; }
  function coverHTML(b) {
    return '<div class="cover" data-cover="' + esc(b.cover || '') + '" style="background:' + hashColor(b.id || b.title || '') + '">' +
      '<div class="fake" aria-hidden="true"><span class="ft">' + esc(b.title) + '</span><span class="fa">' + esc(b.author) + '</span></div></div>';
  }
  // 그려진 뒤 표지 그림을 채운다. 실패하면 그린 표지(제목·지은이)가 그대로 남는다.
  function fillCovers(root) {
    root.querySelectorAll('.cover[data-cover]').forEach(function (el) {
      var p = el.getAttribute('data-cover');
      if (!p) return;
      var got = coverCache[p] || (coverCache[p] = (/^https?:/.test(p) ? Promise.resolve(p) :
        fetch(p).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (bl) { return URL.createObjectURL(bl); })));
      got.then(function (src) {
        var img = new Image();
        img.alt = '';
        img.onload = function () { el.appendChild(img); };
        img.src = src;
      }).catch(function () { delete coverCache[p]; });
    });
  }

  // 줄마다 마지막 책의 판자를 선반 오른쪽 끝까지 늘린다 (책이 적어도 선반은 한 줄로 이어 보이게)
  function extendPlanks() {
    document.querySelectorAll('.shelf').forEach(function (ul) {
      var lis = ul.children, right = ul.getBoundingClientRect().right;
      for (var i = 0; i < lis.length; i++) {
        var last = i === lis.length - 1 || lis[i + 1].offsetTop !== lis[i].offsetTop;
        lis[i].style.setProperty('--ext', last ? Math.max(0, right - lis[i].getBoundingClientRect().right) + 'px' : '0px');
      }
    });
  }
  var rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(extendPlanks, 80); });

  /* ── 화면: 책장 ── */
  function shelfRow(list, emptyText) {
    var items = list.map(function (b) {
      var n = (b.quotes || []).length;
      return '<li><a class="book" href="#/book/' + encodeURIComponent(b.id) + '" aria-label="' + esc(b.title) + ' — 구절 ' + n + '개" title="' + esc(b.title) + '">' +
        coverHTML(b) + (n ? '<span class="badge" aria-hidden="true">' + n + '</span>' : '') + '</a></li>';
    });
    if (!items.length) {
      for (var i = 0; i < 4; i++) items.push('<li aria-hidden="true"><div class="slot"></div></li>');
      return '<div class="case"><ul class="shelf">' + items.join('') + '</ul><p class="empty-msg">' + esc(emptyText) + '</p></div>';
    }
    return '<div class="case"><ul class="shelf">' + items.join('') + '</ul></div>';
  }

  function renderShelf() {
    var reading = books.filter(function (b) { return b.status !== 'done'; });
    var done = books.filter(function (b) { return b.status === 'done'; })
      .sort(function (a, b) { return String(b.finished || '').localeCompare(String(a.finished || '')); });
    var nq = books.reduce(function (s, b) { return s + (b.quotes || []).length; }, 0);
    app.innerHTML =
      (DEMO ? '<p class="demo-note">예시 화면이에요 (?demo=1). 실제 책장은 주소 끝의 ?demo=1 을 지우면 보여요.</p>' : '') +
      '<div class="page-head"><h1>책장</h1><span class="sum">책 ' + books.length + '권 · 구절 ' + nq + '개</span></div>' +
      '<section class="shelf-block"><h2>읽는 중 <span class="n">' + reading.length + '</span></h2>' + shelfRow(reading, '읽고 있는 책이 아직 없어요') + '</section>' +
      '<section class="shelf-block"><h2>다 읽은 책 <span class="n">' + done.length + '</span></h2>' + shelfRow(done, '다 읽은 책이 여기에 꽂혀요') + '</section>';
    extendPlanks();
    fillCovers(app);
  }

  /* ── 화면: 책 한 권 ── */
  function renderBook(id) {
    var b = books.filter(function (x) { return x.id === id; })[0];
    if (!b) { app.innerHTML = '<a class="back" href="#/">← 책장</a><p class="none">이 책을 찾을 수 없어요.</p>'; return; }
    var qs = (b.quotes || []).slice().sort(function (a, c) { return (a.page || 1e9) - (c.page || 1e9); });
    var chips = ['<span class="chip on">' + (b.status === 'done' ? '다 읽음' : '읽는 중') + '</span>'];
    if (b.started) chips.push('<span class="chip">시작 ' + esc(b.started) + '</span>');
    if (b.finished) chips.push('<span class="chip">완독 ' + esc(b.finished) + '</span>');
    chips.push('<span class="chip">구절 ' + qs.length + '개</span>');
    var list = qs.length ? '<ul class="quotes">' + qs.map(function (q) {
      var meta = [];
      if (q.by) meta.push('<span class="by">— ' + esc(q.by) + '</span>');
      if (q.page) meta.push('<span class="pg">p.' + esc(q.page) + '</span>');
      if (q.added) meta.push('<span>' + esc(q.added) + '</span>');
      (q.tags || []).forEach(function (t) { meta.push('<span class="tag">' + esc(t) + '</span>'); });
      return '<li class="quote"><blockquote>' + esc(q.text) + '</blockquote>' +
        (meta.length ? '<div class="meta">' + meta.join('') + '</div>' : '') +
        (q.note ? '<div class="note"><b>메모</b>' + esc(q.note) + '</div>' : '') + '</li>';
    }).join('') + '</ul>' : '<p class="none">아직 넣은 구절이 없어요.</p>';

    app.innerHTML =
      '<a class="back" href="#/">← 책장</a>' +
      '<div class="book-head">' + coverHTML(b) +
        '<div><h1>' + esc(b.title) + '</h1><p class="by">' + esc([b.author, b.translator ? b.translator + ' 옮김' : '', b.publisher].filter(Boolean).join(' · ')) + '</p>' +
        '<div class="chips">' + chips.join('') + '</div></div></div>' +
      '<div class="subtabs" role="tablist"><button type="button" role="tab" aria-selected="true">구절</button></div>' +
      list;
    fillCovers(app);
  }

  /* ── 화면: 투자 인사이트 (준비 중) ── */
  function renderInsight() {
    app.innerHTML =
      '<div class="temp">' +
      '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></g></svg>' +
      '<h1>투자 인사이트</h1>' +
      '<p>책에서 얻은 투자 인사이트를 각각의 방식대로 시스템으로 만들어 둘 자리예요.</p>' +
      '<span class="soon">준비 중</span></div>';
  }

  /* ── 주소 → 화면 ── */
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var nav = /^insight/.test(h) ? 'insight' : 'shelf';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (nav === 'insight') { document.title = '투자 인사이트 · Book Log'; return renderInsight(); }
    if (!books) return;
    var m = h.match(/^book\/(.+)$/);
    if (m) { var id = decodeURIComponent(m[1]); renderBook(id); var b = books.filter(function (x) { return x.id === id; })[0]; document.title = (b ? b.title + ' · ' : '') + 'Book Log'; }
    else { renderShelf(); document.title = 'Book Log'; }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  if (/^#\/?insight/.test(location.hash)) route();
  load().then(function (b) { books = b; route(); })
    .catch(function (e) { if (!/^#\/?insight/.test(location.hash)) app.innerHTML = '<p class="err">책장을 불러오지 못했어요. (' + esc(e.message) + ')</p>'; });
})();
