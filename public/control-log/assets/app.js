/* Control Log 화면 (2026-12-10). data/inventory.json(tools/collect.py 가 만듦)을 읽어 그린다.
   12-10 company-log 디자인 + 탭(처음/흐름도/에이전트/정리 후보/감시망). 이 파일은 읽기만 한다. */
(function () {
  'use strict';
  var RUNNERS = {
    orch: {label: '오케스트레이터', short: '오케', color: '--r-orch'},
    sched: {label: '윈도우 스케줄러', short: '스케줄러', color: '--r-sched'},
    bot: {label: '상시 봇', short: '상시 봇', color: '--r-bot'},
    web: {label: 'GitHub Actions · 사이트', short: '사이트', color: '--r-web'}
  };
  var STATUS = {ok: '정상', check: '확인 필요', off: '쉬는 중', retired: '은퇴'};
  // 은퇴(catalog state=retired)는 '쉬는 중'(잠깐 멈춤)과 따로 보인다 (12-10 사용자: "닫았는데 왜 쉬는 중이야")
  function st(a) { return a.state === 'retired' ? 'retired' : a.status; }
  var TABS = [
    {id: 'home', name: '처음', desc: '요약 · 지금 볼 것'},
    {id: 'flow', name: '흐름도', desc: '실행 주체 → 에이전트 → 결과 방'},
    {id: 'list', name: '에이전트', desc: '전체 목록 · 상태 · 마지막 실행'},
    {id: 'cleanup', name: '정리 후보', desc: '은퇴 잔존 · 꺼진 작업 · 고아 폴더'},
    {id: 'watch', name: '감시망', desc: '감시 장치가 제때 도는지'}
  ];
  var D, ROOMS = {}, filt = 'all', cur = 'home', pushedDetail = false;

  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function roomName(k) { return ROOMS[k] ? ROOMS[k].name : k; }
  function rel(iso) {
    if (!iso) return '';
    var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return m + '분 전';
    var h = Math.round(m / 60); if (h < 48) return h + '시간 전';
    return Math.round(h / 24) + '일 전';
  }
  function fmt(iso) {
    if (!iso) return '';
    var d = new Date(iso), p = function (n) { return String(n).padStart(2, '0'); };
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // 테마 버튼(company-log 와 같은 저장값)
  $('#themeBtn').addEventListener('click', function () {
    var c = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var nx = c === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nx);
    try { localStorage.setItem('theme', nx); } catch (e) {}
    draw();
  });

  /* ── 탭 ── 주소 #flow 처럼 남겨 새로고침·공유해도 같은 탭 */
  var pickBtn = $('#pick'), sheet = $('#sheet'), dim = $('#sheetDim');
  function badge(id) { var b = document.querySelector('#tab-' + id + ' .tn'); return b && b.textContent ? b.outerHTML : ''; }
  function show(id, push) {
    var agentId = null;                                   // '#a/<id>' = 에이전트 상세 (에이전트 탭 아래에 열림)
    if (/^a\//.test(id || '')) { agentId = decodeURIComponent(id.slice(2)); id = 'list'; }
    if (agentId && D && !D.agents.some(function (a) { return a.id === agentId; })) agentId = null;
    if (!TABS.some(function (t) { return t.id === id; })) id = 'home';
    cur = id;
    TABS.forEach(function (t) {
      var p = document.getElementById('pane-' + t.id); if (p) p.hidden = t.id !== id || !!agentId;
      var b = document.getElementById('tab-' + t.id); if (b) b.setAttribute('aria-selected', String(t.id === id));
    });
    var pa = document.getElementById('pane-agent');
    pa.hidden = !agentId;
    if (agentId) renderAgent(agentId);
    var t = TABS.filter(function (x) { return x.id === id; })[0];
    pickBtn.innerHTML = '<span class="nm">' + t.name + '</span>' + badge(id) + '<span class="car" aria-hidden="true">▾</span>';
    closeSheet();
    var h = agentId ? 'a/' + encodeURIComponent(agentId) : id;
    if (push !== false && location.hash !== '#' + h) {
      if (agentId && !/#a\//.test(location.hash)) { history.pushState(null, '', '#' + h); pushedDetail = true; }   // 상세는 뒤로가기로 닫히게
      else history.replaceState(null, '', '#' + h);
    }
    if (!agentId) { document.title = 'Control Log'; pushedDetail = false; }
    if (id === 'flow') requestAnimationFrame(draw);
    window.scrollTo(0, 0);
  }
  function openSheet() {
    sheet.innerHTML = TABS.map(function (t) {
      return '<button type="button" data-tab="' + t.id + '" class="' + (t.id === cur ? 'on' : '') + '"><span><span class="mt">' + t.name + badge(t.id) +
        '</span><span class="md">' + t.desc + '</span></span></button>';
    }).join('');
    sheet.hidden = false; dim.hidden = false; pickBtn.setAttribute('aria-expanded', 'true');
    var on = sheet.querySelector('.on'); if (on) on.focus();
  }
  function closeSheet() { sheet.hidden = true; dim.hidden = true; pickBtn.setAttribute('aria-expanded', 'false'); }
  pickBtn.addEventListener('click', function () { sheet.hidden ? openSheet() : closeSheet(); });
  dim.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { closeSheet(); pickBtn.focus(); } });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (!t) return;
    e.preventDefault(); show(t.dataset.tab);
  });
  window.addEventListener('hashchange', function () { show(location.hash.slice(1), false); });
  // 탭 줄 좌우 화살표
  $('.tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var bs = Array.prototype.slice.call(this.querySelectorAll('[role=tab]')), i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    var n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); show(n.dataset.tab);
  });

  fetch('data/inventory.json', {cache: 'no-cache'}).then(function (r) {
    if (!r.ok) throw new Error('데이터를 읽지 못했어요 (' + r.status + ')');
    return r.json();
  }).then(function (d) {
    D = d;
    d.rooms.forEach(function (r) { ROOMS[r.key] = r; });
    $('#loading').remove();
    $('#body').hidden = false;
    render();
    show(location.hash.slice(1) || 'home', false);
  }).catch(function (e) {
    var l = $('#loading'); l.textContent = e.message + ' 잠시 뒤 새로고침해 주세요.'; l.className = 'loading err';
  });

  function render() {
    var ag = D.agents;
    $('#snap').textContent = '갱신 ' + fmt(D.generated) + ' · ' + rel(D.generated);
    var live = ag.filter(function (a) { return a.status !== 'off'; });
    var chk = ag.filter(function (a) { return a.status === 'check'; });
    var wchk = D.watch.filter(function (w) { return w.status === 'check'; });
    var nClean = D.cleanup.reduce(function (s, c) { return s + c.items.length; }, 0);
    $('#tnList').textContent = chk.length || '';
    $('#tnWatch').textContent = wchk.length || '';
    $('#tnClean').textContent = nClean || '';

    function cnt(r) { return live.filter(function (a) { return a.runner === r; }).length; }
    var rooms = D.rooms.filter(function (r) { return r.kind !== 'out' && live.some(function (a) { return a.outs.concat(a.outs_auto).indexOf(r.key) >= 0; }); }).length;
    var tiles = [
      {k: '돌고 있는 에이전트', v: live.length, s: '오케 ' + cnt('orch') + ' · 스케줄러 ' + cnt('sched') + ' · 봇 ' + cnt('bot') + ' · 사이트 ' + cnt('web'), go: 'flow'},
      {k: '확인 필요', v: chk.length + wchk.length, s: '에이전트 ' + chk.length + ' · 감시망 ' + wchk.length, go: 'list', f: 'check', cls: (chk.length + wchk.length) ? 'warn' : ''},
      {k: '정리 후보', v: nClean, s: D.cleanup.length + '개 묶음', go: 'cleanup'},
      {k: '쓰는 텔레그램 방', v: rooms, s: '쉬는 중 ' + ag.filter(function (a) { return st(a) === 'off'; }).length + ' · 은퇴 ' + ag.filter(function (a) { return st(a) === 'retired'; }).length, go: 'flow'}
    ];
    $('#summary').innerHTML = tiles.map(function (t) {
      return '<button type="button" class="st ' + (t.cls || '') + '" data-go="' + t.go + '"' + (t.f ? ' data-f="' + t.f + '"' : '') + '><span class="k">' + t.k +
        '</span><span class="v">' + t.v + '</span><span class="s">' + t.s + '</span></button>';
    }).join('');
    $('#summary').addEventListener('click', function (e) {
      var b = e.target.closest('.st'); if (!b) return;
      if (b.dataset.f) setFilter(b.dataset.f);
      show(b.dataset.go);
    });

    var todo = chk.map(function (a) {
      return {n: a.name, w: a.problems.concat(a.notes).join(' · ') || '확인 필요', tag: RUNNERS[a.runner].short, tab: 'a/' + a.id};
    }).concat(wchk.map(function (w) { return {n: w.name, w: w.note || w.desc, tag: '감시망', tab: 'watch'}; }));
    $('#todo').innerHTML = todo.length ? todo.map(function (t) {
      return '<li><span class="pill check">' + esc(t.tag) + '</span><b>' + esc(t.n) + '</b>' +
        '<button type="button" class="go" data-tab="' + esc(t.tab) + '">보기</button>' +
        '<span class="why">' + esc(t.w) + '</span></li>';
    }).join('') : '<li><b>모두 정상입니다.</b></li>';
    // 설명 확인 필요(주 1회 비교) — 운영 상태와 별개라 확인 필요 수에는 넣지 않음 (12-12)
    var dr = ag.filter(function (a) { return a.drift; });
    $('#todo').innerHTML += dr.map(function (a) {
      return '<li><span class="pill doc">설명</span><b>' + esc(a.name) + '</b>' +
        '<button type="button" class="go" data-tab="a/' + esc(a.id) + '">보기</button>' +
        '<span class="why">' + fmtD(a.drift.since) + ' 이후 코드가 바뀜 · ' + esc(a.drift.files.slice(0, 3).join(', ')) +
        (a.drift.files.length + a.drift.more > 3 ? ' 외 ' + (a.drift.files.length + a.drift.more - 3) + '개' : '') + '</span></li>';
    }).join('');

    renderFilters(); renderFlow(); renderTable(); renderCands(); renderWatch();
    var s = D.sources;
    $('#foot').innerHTML = '출처: 작업 스케줄러 ' + s.tasks + '개 · 오케스트레이터 등록부 ' + s.registry + '개 · 출석부 ' + s.sent +
      '개 · 폴더 ' + s.folders + '개 · catalog/agents.json. PC 가 2시간마다 갱신합니다(설명 확인 비교는 주 1회' + (D.drift_checked ? ', 마지막 ' + fmtD(D.drift_checked) : '') + '). 비밀값과 chat_id 는 싣지 않습니다. ' +
      (window.CTL_resetToken ? '<button type="button" id="resetTok">이 기기의 토큰 바꾸기</button>' : '');
    var rt = $('#resetTok'); if (rt) rt.addEventListener('click', function () { window.CTL_resetToken(); });
  }

  /* ── 흐름도 ── */
  var flowAgents = [];
  function renderFlow() {
    flowAgents = D.agents.filter(function (a) { return a.status !== 'off'; });
    $('#leftCol').innerHTML = Object.keys(RUNNERS).map(function (k) {
      var r = RUNNERS[k], list = flowAgents.filter(function (a) { return a.runner === k; });
      if (!list.length) return '';
      return '<div class="grp"><h4><i style="background:var(' + r.color + ')"></i>' + r.label + ' <em>' + list.length + '</em></h4><div class="fchips">' +
        list.map(function (a) {
          return '<div class="node" role="link" tabindex="0" data-id="' + esc(a.id) + '" data-tab="a/' + esc(a.id) + '" title="눌러서 상세 보기"><span class="dot ' + a.status + '"></span>' +
            esc(a.name) + (a.alerts ? ' <span class="al" title="장애 시 소곤소곤으로 알림">⚠</span>' : '') + '</div>';
        }).join('') + '</div></div>';
    }).join('');
    var used = {};
    flowAgents.forEach(function (a) { a.outs.concat(a.outs_auto).forEach(function (k) { used[k] = (used[k] || 0) + 1; }); });
    $('#rightCol').innerHTML = '<div class="grp"><h4>결과가 가는 곳</h4><div class="fchips" style="gap:6px">' +
      D.rooms.filter(function (r) { return used[r.key]; }).map(function (r) {
        return '<div class="room ' + (r.kind || '') + '" tabindex="0" data-room="' + r.key + '">' + esc(r.name) + '<small>' + used[r.key] + '</small></div>';
      }).join('') + '</div></div>';
    draw();
  }
  function draw() {
    var flow = $('#flowEl'); if (!flow || !D || flow.offsetParent === null) return;   // 숨은 탭에선 크기가 0 → 보일 때 다시 그림
    var svg = $('#wires'), box = flow.getBoundingClientRect(), out = '';
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    flowAgents.forEach(function (a) {
      var c = flow.querySelector('.node[data-id="' + CSS.escape(a.id) + '"]'); if (!c) return;
      var cb = c.getBoundingClientRect();
      a.outs.map(function (k) { return [k, '']; }).concat(a.outs_auto.map(function (k) { return [k, 'auto']; })).forEach(function (o) {
        var rEl = flow.querySelector('.room[data-room="' + o[0] + '"]'); if (!rEl) return;
        var rb = rEl.getBoundingClientRect();
        var x1 = cb.right - box.left + 4, y1 = cb.top + cb.height / 2 - box.top;
        var x2 = rb.left - box.left - 4, y2 = rb.top + rb.height / 2 - box.top, mx = (x1 + x2) / 2;
        out += '<path class="' + o[1] + '" data-id="' + esc(a.id) + '" data-room="' + o[0] + '" stroke="var(' + RUNNERS[a.runner].color + ')" d="M' +
          x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2 + '"/>';
      });
    });
    svg.innerHTML = out;
  }
  var pinned = null;
  function hl(sel) {
    var flow = $('#flowEl');
    flow.querySelectorAll('.on').forEach(function (e) { e.classList.remove('on'); });
    if (!sel) { flow.classList.remove('hl'); return; }
    flow.classList.add('hl');
    if (sel.id) {
      flow.querySelector('.node[data-id="' + CSS.escape(sel.id) + '"]').classList.add('on');
      flow.querySelectorAll('path[data-id="' + CSS.escape(sel.id) + '"]').forEach(function (p) {
        p.classList.add('on'); var r = flow.querySelector('.room[data-room="' + p.dataset.room + '"]'); if (r) r.classList.add('on');
      });
    } else {
      flow.querySelector('.room[data-room="' + sel.room + '"]').classList.add('on');
      flow.querySelectorAll('path[data-room="' + sel.room + '"]').forEach(function (p) {
        p.classList.add('on'); var c = flow.querySelector('.node[data-id="' + CSS.escape(p.dataset.id) + '"]'); if (c) c.classList.add('on');
      });
    }
  }
  function pick(e) {
    var c = e.target.closest('.node'), r = e.target.closest('.room');
    return c ? {id: c.dataset.id} : r ? {room: r.dataset.room} : null;
  }
  var fl = $('#flowEl');
  fl.addEventListener('mouseover', function (e) { if (!pinned) { var s = pick(e); if (s) hl(s); } });
  fl.addEventListener('mouseleave', function () { if (!pinned) hl(null); });
  fl.addEventListener('focusin', function (e) { var s = pick(e); if (s) hl(s); });
  fl.addEventListener('keydown', function (e) {           // 키보드: 에이전트에서 Enter → 상세
    var n = e.target.closest('.node'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(n.dataset.tab); }
  });
  fl.addEventListener('click', function (e) {            // 에이전트는 상세로(문서 클릭 처리), 방은 눌러서 고정·다시 누르면 해제
    if (e.target.closest('.node')) return;
    var s = pick(e);
    if (!s || (pinned && JSON.stringify(pinned) === JSON.stringify(s))) { pinned = null; hl(null); return; }
    pinned = s; hl(s);
  });
  if (document.fonts) document.fonts.ready.then(draw);
  if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(fl);

  /* ── 에이전트 목록 ── */
  function renderFilters() {
    var ag = D.agents;
    var F = [['all', '전체', ag.length], ['check', '확인 필요'], ['off', '쉬는 중'], ['retired', '은퇴'], ['orch', '오케스트레이터'], ['sched', '스케줄러'], ['bot', '상시 봇'], ['web', '사이트']];
    $('#filters').innerHTML = F.map(function (f) {
      var n = f[2] != null ? f[2] : ag.filter(function (a) { return STATUS[f[0]] ? st(a) === f[0] : a.runner === f[0]; }).length;
      return '<button type="button" class="chip" data-f="' + f[0] + '" aria-pressed="' + (filt === f[0]) + '">' + f[1] + '<span class="n">' + n + '</span></button>';
    }).join('');
  }
  function setFilter(f) {
    filt = f;
    document.querySelectorAll('#filters .chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.f === f)); });
    renderTable();
  }
  $('#filters').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) setFilter(b.dataset.f); });
  function renderTable() {
    var q = ($('#q').value || '').trim().toLowerCase(), order = {check: 0, ok: 1, off: 2, retired: 3};
    var rows = D.agents.filter(function (a) {
      if (STATUS[filt]) { if (st(a) !== filt) return false; }
      else if (filt !== 'all' && a.runner !== filt) return false;
      if (q) {
        var hay = (a.name + ' ' + a.folder + ' ' + (a.path || '') + ' ' + a.outs.concat(a.outs_auto).map(roomName).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (x, y) { return order[st(x)] - order[st(y)]; });
    renderGrid(rows);
    $('#tbody').innerHTML = rows.map(function (a) {
      var s = st(a);
      var msgs = a.problems.map(function (p) { return '<span class="note">' + esc(p) + '</span>'; })
        .concat(a.notes.map(function (n) { return '<span class="note' + (s === 'check' ? '' : ' soft') + '">' + esc(n) + '</span>'; })).join('');
      var lastRel = a.runner === 'bot' && a.running ? '실행 중' + (a.alive_by ? ' · ' + a.alive_by : '') : rel(a.last);
      var outs = a.outs.map(function (k) { return esc(roomName(k)); })
        .concat(a.outs_auto.map(function (k) { return '<span class="auto" title="config 에서 자동으로 찾음">' + esc(roomName(k)) + '</span>'; }));
      if (a.alerts) outs.push('<span class="al">⚠ 장애 → 소곤소곤</span>');
      return '<tr data-id="' + esc(a.id) + '" data-tab="a/' + esc(a.id) + '" class="go-row' + (s === 'retired' ? ' gone' : '') + '"><td><span class="pill ' + s + '">' + STATUS[s] + '</span></td>' +
        '<td><div class="nm">' + esc(a.name) + '</div><div class="fd' + (/ClaudeCode_Backup/.test(a.path || '') ? ' bk' : '') + '" title="폴더 위치">' +
          esc(a.path || a.folder) + '</div>' + msgs + '</td>' +
        '<td><span class="runner ' + a.runner + '">' + RUNNERS[a.runner].short + '</span></td>' +
        '<td class="when">' + esc(a.when) + '</td>' +
        '<td class="t mono">' + (a.last ? fmt(a.last) : (a.running ? '' : '—')) + '<span class="rel">' + esc(lastRel) + '</span></td>' +
        '<td class="t mono">' + (a.sent ? fmt(a.sent) + '<span class="rel">' + rel(a.sent) + '</span>' : '—') + '</td>' +
        '<td class="outs">' + (outs.length ? outs.join('<br>') : '—') + '</td></tr>';
    }).join('') || '<tr><td colspan="7" style="color:var(--muted);padding:20px">조건에 맞는 에이전트가 없습니다.</td></tr>';
  }
  $('#q').addEventListener('input', renderTable);

  /* ── 에이전트 카드 보기 (12-11) — 카드를 누르면 상세 ── */
  var view = 'card';
  try { view = localStorage.getItem('ctl_view') === 'table' ? 'table' : 'card'; } catch (e) {}
  function setView(v) {
    view = v;
    try { localStorage.setItem('ctl_view', v); } catch (e) {}
    document.querySelectorAll('.seg [data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    $('#agrid').hidden = v !== 'card'; $('#tablebox').hidden = v !== 'table';
  }
  document.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
  setView(view);
  function lastText(a) {
    if (a.runner === 'bot' && a.running) return '실행 중';
    return a.last ? rel(a.last) : '';
  }
  function renderGrid(rows) {
    $('#agrid').innerHTML = rows.map(function (a) {
      var s = st(a), h = a.how || {};
      var prob = a.problems.concat(s === 'check' ? a.notes : [])[0];
      return '<a class="acard ' + s + '" href="#a/' + encodeURIComponent(a.id) + '" data-tab="a/' + esc(a.id) + '">' +
        '<span class="ac-top"><span class="dot ' + (s === 'retired' ? 'off' : s) + '"></span><b>' + esc(a.name) + '</b>' +
        '<span class="runner ' + a.runner + '">' + RUNNERS[a.runner].short + '</span></span>' +
        '<span class="ac-sum">' + esc(h.summary || a.when || '') + '</span>' +
        (prob ? '<span class="note">' + esc(prob) + '</span>' : '') +
        '<span class="ac-meta"><span>' + esc(a.when) + '</span>' + (lastText(a) ? '<span>마지막 ' + esc(lastText(a)) + '</span>' : '') +
        (s !== 'ok' && s !== 'check' ? '<span class="pill ' + s + '">' + STATUS[s] + '</span>' : '') +
        (a.drift ? '<span class="pill doc">설명 확인</span>' : '') + '</span></a>';
    }).join('') || '<p class="empty">조건에 맞는 에이전트가 없습니다.</p>';
  }

  /* ── 에이전트 상세 (#a/<id>) ── */
  function fmtD(t) { return t ? t.slice(5, 10).replace('-', '-') : ''; }
  function renderAgent(id) {
    var a = D.agents.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    var s = st(a), h = a.how || {};
    var n = 0;
    var card = function (title, body, cls) { n++; return '<section class="dcard ' + (cls || '') + '"><h2><span class="no">' + n + '</span>' + title + '</h2>' + body + '</section>'; };
    var muted = function (t) { return '<p class="muted">' + t + '</p>'; };
    var li = function (x) { return '<li>' + esc(x) + '</li>'; };
    // 기능정의서 형식(12-16). 옛 형식(steps·source·entry)도 그대로 읽는다
    var inputs = h.inputs || (h.source ? [{what: h.source, from: '', how: ''}] : []);
    var process = h.process || h.steps || [];
    var features = h.features || [];
    var outputs = h.outputs || [];
    var code = h.code || [];
    var cards = [];

    // 한눈에: 받는 것 → 처리 → 사용자에게
    var strip = (inputs.length || process.length || outputs.length || features.length) ?
      '<div class="fstrip" aria-label="데이터 흐름 요약">' +
        '<div class="fs"><span class="k">받는 데이터</span>' + (inputs.map(function (x) { return '<b>' + esc(x.what) + '</b>'; }).join('') || '<b>—</b>') + '</div>' +
        '<span class="ar" aria-hidden="true">→</span>' +
        '<div class="fs"><span class="k">처리</span><b>' + (process.length ? process.length + '단계' : '—') + '</b>' + (h.entry ? '<span class="mono sm">' + esc(h.entry) + '</span>' : '') + '</div>' +
        '<span class="ar" aria-hidden="true">→</span>' +
        '<div class="fs"><span class="k">사용자에게</span>' + ((features.length ? features.map(function (f) { return '<b>' + esc(f.name) + '</b>'; })
          : outputs.map(function (o) { return '<b>' + esc(o.where) + '</b>'; })).join('') || '<b>—</b>') + '</div>' +
      '</div>' : '';

    cards.push(card('사용자에게 주는 기능', features.length ? '<ul class="feats">' + features.map(function (f) {
      return '<li><div class="fh"><b>' + esc(f.name) + '</b>' + (f.trigger ? '<span class="trig">' + esc(f.trigger) + '</span>' : '') + '</div><p>' + esc(f.desc || '') + '</p></li>';
    }).join('') + '</ul>' : muted('아직 정리되지 않았습니다.'), 'wide'));

    cards.push(card('받는 데이터', inputs.length ? '<div class="rtable"><table class="spec"><thead><tr><th>무엇을</th><th>어디서</th><th>어떻게</th></tr></thead><tbody>' +
      inputs.map(function (x) { return '<tr><td><b>' + esc(x.what) + '</b></td><td>' + esc(x.from || '') + '</td><td>' + esc(x.how || '') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : muted('—'), 'wide'));

    cards.push(card('처리 과정', process.length ? '<ol class="steps">' + process.map(li).join('') + '</ol>' : muted('아직 정리되지 않았습니다.'), 'wide'));

    var rooms = a.outs.map(function (k) { return '<li>' + esc(roomName(k)) + '</li>'; })
      .concat(a.outs_auto.map(function (k) { return '<li>' + esc(roomName(k)) + ' <span class="sub">config 에서 찾음</span></li>'; }));
    if (a.alerts) rooms.push('<li class="al">⚠ 장애가 나면 이슬이와 소곤소곤</li>');
    var sent = (a.sent_list || []).map(function (x) {
      return '<li><span class="mono">' + esc(x.name) + '</span> ' + (x.at ? fmt(x.at) + ' <span class="sub">' + rel(x.at) + '</span>' : '<span class="sub">기록 없음</span>') + '</li>';
    }).join('');
    cards.push(card('결과가 가는 곳',
      (outputs.length ? '<div class="rtable"><table class="spec"><thead><tr><th>어디로</th><th>무엇이 남나</th></tr></thead><tbody>' +
        outputs.map(function (o) { return '<tr><td><b>' + esc(o.where) + '</b></td><td>' + esc(o.what || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      '<div class="outsub">' +
      (rooms.length ? '<div><h3>연결된 텔레그램 방</h3><ul class="rooms">' + rooms.join('') + '</ul></div>' : (outputs.length ? '' : muted('—'))) +
      (sent ? '<div><h3>마지막 발송(출석부)</h3><ul class="plain">' + sent + '</ul></div>' : '') + '</div>', 'wide'));

    var runs = (a.runs || []).map(function (r) {
      var res = r.found === false ? '<span class="pill check">' + (r.kind === 'task' ? '작업 없음' : '등록부에 없음') + '</span>'
        : r.enabled === false ? '<span class="pill off">꺼짐</span>'
        : r.result ? '<span class="pill ' + (r.ok ? 'ok' : 'check') + '">' + esc(r.result) + '</span>' : '';
      return '<tr><td><span class="mono">' + esc(r.name) + '</span><span class="sub">' + (r.kind === 'task' ? '스케줄러' : '오케스트레이터') + '</span></td>' +
        '<td class="mono">' + (r.last ? fmt(r.last) + '<span class="sub">' + rel(r.last) + '</span>' : '—') + '</td>' +
        '<td class="mono">' + (r.next ? fmt(r.next) : '—') + '</td><td>' + res + '</td></tr>';
    }).join('');
    cards.push(card('언제 도나',
      '<p class="big">' + esc(a.when || '—') + '</p>' +
      (runs ? '<div class="rtable"><table><thead><tr><th>회차</th><th>마지막</th><th>다음</th><th>결과</th></tr></thead><tbody>' + runs + '</tbody></table></div>'
        : muted(a.runner === 'web' ? 'GitHub Actions 에서 돕니다. 이 PC 의 기록은 없습니다.' : '연결된 예약 작업이 없습니다.'))));

    var msgs = a.problems.map(function (p) { return '<li class="bad">' + esc(p) + '</li>'; })
      .concat(a.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }));
    var live = a.runner === 'bot' ? (a.running ? '실행 중' + (a.alive_by ? ' · ' + a.alive_by : '') : '꺼져 있음') : '';
    cards.push(card('지금 상태',
      '<p class="big"><span class="pill ' + s + '">' + STATUS[s] + '</span>' + (live ? ' <span class="sub">' + esc(live) + '</span>' : '') + '</p>' +
      (msgs.length ? '<ul class="msgs">' + msgs.join('') + '</ul>' : muted('걸린 문제가 없습니다.')) +
      (a.drift ? '<div class="drift"><b>설명 확인 필요</b> — ' + fmtD(a.drift.since) + '에 설명을 맞춘 뒤 코드가 바뀌었습니다. 이 정의서가 지금과 다를 수 있어요.' +
        '<ul class="plain mono">' + a.drift.files.map(li).join('') + (a.drift.more ? '<li>외 ' + a.drift.more + '개</li>' : '') + '</ul></div>' : '')));

    cards.push(card('실패하면',
      (h.failure ? '<p>' + esc(h.failure) + '</p>' : muted('—')) +
      (h.gotcha ? '<h3>알아둘 점</h3><p>' + esc(h.gotcha) + '</p>' : '')));

    var deps = h.deps || [], storage = h.storage || [];
    cards.push(card('필요한 것 · 남기는 것',
      '<h3 class="first">돌려면 필요한 것</h3>' + (deps.length ? '<ul class="dots">' + deps.map(li).join('') + '</ul>' : muted('—')) +
      '<h3>기억하는 파일</h3>' + (storage.length ? '<ul class="dots">' + storage.map(li).join('') + '</ul>' : muted('—'))));

    cards.push(card('코드 구성',
      (h.entry ? '<p class="entry"><span class="k">실행 순서</span><span class="mono">' + esc(h.entry) + '</span></p>' : '') +
      (code.length ? '<div class="rtable"><table class="spec"><thead><tr><th>파일</th><th>하는 일</th></tr></thead><tbody>' +
        code.map(function (c) { return '<tr><td class="mono">' + esc(c.file) + '</td><td>' + esc(c.role || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : (h.entry ? '' : muted('—'))), 'wide'));

    $('#pane-agent').innerHTML =
      '<button type="button" class="back" id="backBtn">← 에이전트 목록</button>' +
      '<div class="pane-hd"><h1>' + esc(a.name) + '</h1><span class="runner ' + a.runner + '">' + RUNNERS[a.runner].label + '</span>' +
        (s === 'retired' || s === 'off' ? '<span class="pill ' + s + '">' + STATUS[s] + '</span>' : '') + '</div>' +
      '<p class="path mono">' + esc(a.path || a.folder) + '</p>' +
      (s === 'retired' ? '<p class="retired-note">은퇴한 에이전트입니다. 아래는 기록용으로 남긴 설명입니다.</p>' : '') +
      (h.summary ? '<p class="lead">' + esc(h.summary.replace(/^\(은퇴\)\s*/, '')) + '</p>' : '') +
      (h.purpose ? '<p class="purpose"><span class="k">왜 만들었나</span>' + esc(h.purpose) + '</p>' : '') +
      strip +
      '<div class="dgrid">' + cards.join('') + '</div>' +
      (s !== 'retired' && s !== 'off' ? '<p class="dfoot"><button type="button" class="go" id="toFlow">흐름도에서 이 에이전트 보기 →</button></p>' : '');
    $('#backBtn').addEventListener('click', function () {
      if (pushedDetail) { pushedDetail = false; history.back(); } else show('list');   // 주소로 바로 들어왔으면 사이트 밖으로 나가지 않게
    });
    var tf = $('#toFlow');
    if (tf) tf.addEventListener('click', function () { show('flow'); setTimeout(function () { pinned = {id: a.id}; hl(pinned); }, 60); });
    document.title = a.name + ' · Control Log';
  }

  /* ── 정리 후보 · 감시망 ── */
  function renderCands() {
    $('#cands').innerHTML = D.cleanup.length ? D.cleanup.map(function (c) {
      return '<div class="cand"><h3>' + esc(c.title) + ' <span class="tn">' + c.items.length + '</span></h3><p class="why">' + esc(c.why) + '</p><ul>' +
        c.items.map(function (it) { return '<li><b>' + esc(it[0]) + '</b><span>' + esc(it[1]) + '</span></li>'; }).join('') + '</ul></div>';
    }).join('') : '<p class="empty">지금은 정리할 것이 없습니다.</p>';
  }
  function renderWatch() {
    $('#watchEl').innerHTML = D.watch.map(function (w) {
      return '<div class="w"><span class="n">' + esc(w.name) + '</span><span class="pill ' + w.status + '">' + STATUS[w.status] + '</span>' +
        '<span class="d">' + esc(w.desc) + '</span>' +
        '<span class="c">' + esc(w.cadence) + (w.at ? ' · 마지막 ' + fmt(w.at) + ' (' + rel(w.at) + ')' : '') + '</span>' +
        (w.note ? '<span class="note">' + esc(w.note) + '</span>' : '') + '</div>';
    }).join('');
  }
})();
