/* Control Log 화면 (2026-12-10). data/inventory.json(tools/collect.py 가 만듦)을 읽어 그린다.
   이 파일은 읽기만 한다 — 저장소에 쓰는 기능은 아직 없다. */
(function () {
  'use strict';
  var RUNNERS = {
    orch: {label: '오케스트레이터', sub: '30초마다 큐 확인 · 크롬 동시 2개', color: '--r-orch'},
    sched: {label: '윈도우 스케줄러', sub: '정해진 시각에 직접 실행', color: '--r-sched'},
    bot: {label: '상시 봇', sub: '켜져서 메시지를 기다림', color: '--r-bot'},
    web: {label: 'GitHub Actions · 사이트', sub: '클라우드에서 돌거나 정적 사이트', color: '--r-web'}
  };
  var STATUS = {ok: '정상', check: '확인 필요', off: '쉬는 중'};
  var D, ROOMS = {}, filt = 'all';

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
    var cur = document.documentElement.getAttribute('data-theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var nx = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nx);
    try { localStorage.setItem('theme', nx); } catch (e) {}
    draw();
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
  }).catch(function (e) {
    var l = $('#loading'); l.textContent = e.message + ' 잠시 뒤 새로고침해 주세요.'; l.className = 'loading err';
  });

  function render() {
    var ag = D.agents;
    $('#snap').textContent = '갱신 ' + fmt(D.generated) + ' (' + rel(D.generated) + ')';
    var live = ag.filter(function (a) { return a.status !== 'off'; });
    function cnt(r) { return live.filter(function (a) { return a.runner === r; }).length; }
    var tiles = [
      ['r-orch', cnt('orch'), '오케스트레이터 작업', '#flow'], ['r-sched', cnt('sched'), '스케줄러 작업 묶음', '#flow'],
      ['r-bot', cnt('bot'), '상시 봇', '#flow'], ['r-web', cnt('web'), '사이트 · Actions', '#flow'],
      ['', D.rooms.filter(function (r) { return r.kind !== 'out' && ag.some(function (a) { return a.status !== 'off' && a.outs.concat(a.outs_auto).indexOf(r.key) >= 0; }); }).length, '쓰는 텔레그램 방', '#flow'],
      ['warn', ag.filter(function (a) { return a.status === 'check'; }).length + D.watch.filter(function (w) { return w.status === 'check'; }).length, '확인 필요', '#cleanup'],
      ['', ag.filter(function (a) { return a.status === 'off'; }).length, '쉬는 중 · 은퇴', '#list']
    ];
    $('#summary').innerHTML = tiles.map(function (t) {
      return '<a class="tile ' + t[0] + '" href="' + t[3] + '"><b>' + t[1] + '</b><span>' + t[2] + '</span></a>';
    }).join('');
    renderFlow(); renderTable(); renderCands(); renderWatch();
    var s = D.sources;
    $('#foot').innerHTML = '출처: 작업 스케줄러 ' + s.tasks + '개 · 오케스트레이터 등록부 ' + s.registry + '개 · 출석부 ' + s.sent +
      '개 · 폴더 ' + s.folders + '개 · catalog/agents.json. PC 가 2시간마다 갱신합니다. 비밀값과 chat_id 는 싣지 않습니다. ' +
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
      return '<div class="grp"><h4><i style="background:var(' + r.color + ')"></i>' + r.label + ' <em>' + list.length + '</em></h4><div class="chips">' +
        list.map(function (a) {
          return '<div class="chip" tabindex="0" data-id="' + esc(a.id) + '" title="' + esc(a.folder) + '"><span class="dot ' + a.status + '"></span>' +
            esc(a.name) + (a.alerts ? ' <span class="al" title="장애 시 소곤소곤으로 알림">⚠</span>' : '') + '</div>';
        }).join('') + '</div></div>';
    }).join('');
    var used = {};
    flowAgents.forEach(function (a) { a.outs.concat(a.outs_auto).forEach(function (k) { used[k] = (used[k] || 0) + 1; }); });
    $('#rightCol').innerHTML = '<div class="grp"><h4>결과가 가는 곳</h4><div class="chips" style="gap:5px">' +
      D.rooms.filter(function (r) { return used[r.key]; }).map(function (r) {
        return '<div class="room ' + (r.kind || '') + '" tabindex="0" data-room="' + r.key + '">' + esc(r.name) + '<small>' + used[r.key] + '</small></div>';
      }).join('') + '</div></div>';
    draw();
  }
  function draw() {
    var flow = $('#flowEl'); if (!flow || !D) return;
    var svg = $('#wires'), box = flow.getBoundingClientRect(), out = '';
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    flowAgents.forEach(function (a) {
      var c = flow.querySelector('.chip[data-id="' + CSS.escape(a.id) + '"]'); if (!c) return;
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
      flow.querySelector('.chip[data-id="' + CSS.escape(sel.id) + '"]').classList.add('on');
      flow.querySelectorAll('path[data-id="' + CSS.escape(sel.id) + '"]').forEach(function (p) {
        p.classList.add('on'); var r = flow.querySelector('.room[data-room="' + p.dataset.room + '"]'); if (r) r.classList.add('on');
      });
    } else {
      flow.querySelector('.room[data-room="' + sel.room + '"]').classList.add('on');
      flow.querySelectorAll('path[data-room="' + sel.room + '"]').forEach(function (p) {
        p.classList.add('on'); var c = flow.querySelector('.chip[data-id="' + CSS.escape(p.dataset.id) + '"]'); if (c) c.classList.add('on');
      });
    }
  }
  function pick(e) {
    var c = e.target.closest('.chip'), r = e.target.closest('.room');
    return c ? {id: c.dataset.id} : r ? {room: r.dataset.room} : null;
  }
  var fl = $('#flowEl');
  fl.addEventListener('mouseover', function (e) { if (!pinned) { var s = pick(e); if (s) hl(s); } });
  fl.addEventListener('mouseleave', function () { if (!pinned) hl(null); });
  fl.addEventListener('focusin', function (e) { var s = pick(e); if (s) hl(s); });
  fl.addEventListener('click', function (e) {            // 휴대폰: 눌러서 고정, 같은 걸 다시 누르면 해제
    var s = pick(e);
    if (!s || (pinned && JSON.stringify(pinned) === JSON.stringify(s))) { pinned = null; hl(null); return; }
    pinned = s; hl(s);
  });
  if (document.fonts) document.fonts.ready.then(draw);
  if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(fl);

  /* ── 목록 ── */
  function renderTable() {
    var q = ($('#q').value || '').trim().toLowerCase(), order = {check: 0, ok: 1, off: 2};
    var rows = D.agents.filter(function (a) {
      if (filt === 'check' || filt === 'off') { if (a.status !== filt) return false; }
      else if (filt !== 'all' && a.runner !== filt) return false;
      if (q) {
        var hay = (a.name + ' ' + a.folder + ' ' + a.outs.concat(a.outs_auto).map(roomName).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (x, y) { return order[x.status] - order[y.status]; });
    $('#tbody').innerHTML = rows.map(function (a) {
      var msgs = a.problems.map(function (p) { return '<span class="note">' + esc(p) + '</span>'; })
        .concat(a.notes.map(function (n) { return '<span class="note' + (a.status === 'ok' ? ' soft' : '') + '">' + esc(n) + '</span>'; })).join('');
      var lastRel = a.runner === 'bot' && a.running ? '실행 중' + (a.alive_by ? ' · ' + a.alive_by : '') : rel(a.last);
      var outs = a.outs.map(function (k) { return esc(roomName(k)); })
        .concat(a.outs_auto.map(function (k) { return '<span class="auto" title="config 에서 자동으로 찾음">' + esc(roomName(k)) + '</span>'; }));
      if (a.alerts) outs.push('<span class="al">⚠ 장애 → 소곤소곤</span>');
      return '<tr data-id="' + esc(a.id) + '"><td><span class="pill ' + a.status + '">' + STATUS[a.status] + '</span></td>' +
        '<td><div class="nm">' + esc(a.name) + '</div><div class="fd">' + esc(a.folder) + '</div>' + msgs + '</td>' +
        '<td><span class="runner ' + a.runner + '">' + RUNNERS[a.runner].label + '</span></td>' +
        '<td class="when">' + esc(a.when) + '</td>' +
        '<td class="t mono">' + (a.last ? fmt(a.last) : (a.running ? '' : '—')) + '<span class="rel">' + esc(lastRel) + '</span></td>' +
        '<td class="t mono">' + (a.sent ? fmt(a.sent) + '<span class="rel">' + rel(a.sent) + '</span>' : '—') + '</td>' +
        '<td class="outs">' + (outs.length ? outs.join('<br>') : '—') + '</td></tr>';
    }).join('') || '<tr><td colspan="7" style="color:var(--muted);padding:20px">조건에 맞는 에이전트가 없습니다.</td></tr>';
  }
  document.querySelectorAll('.bar button').forEach(function (b) {
    b.addEventListener('click', function () {
      filt = b.dataset.f;
      document.querySelectorAll('.bar button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      renderTable();
    });
  });
  $('#q').addEventListener('input', renderTable);

  /* ── 정리 후보 · 감시망 ── */
  function renderCands() {
    $('#cands').innerHTML = D.cleanup.length ? D.cleanup.map(function (c) {
      return '<div class="cand"><h3>' + esc(c.title) + ' <small>' + c.items.length + '</small></h3><p class="why">' + esc(c.why) + '</p><ul>' +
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
