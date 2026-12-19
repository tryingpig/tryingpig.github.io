// 이동평균선 대순환 탭 (사용자 결정 12-02) — data/stage.json (tools/extband.py → stage.py, 저녁 정규 실행).
// 맨 위 지수 2개 · 6단계 원(누르면 그 스테이지만) · 날짜별 스테이지 분포 · 조건 칩 · 목록. 신호가 아니라 '지금 흐름의 자리' 지도.
(function () {
  const C = window.CYCLE;
  let D = null, drawn = false, sel = 0, cond = 'all', mkt = '', only = '', sort = 'new', shown = 50;
  const $ = id => document.getElementById(id);
  const md = d => d ? d.slice(5).replace('-', '.') : '';
  const esc2 = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const DIR = {1: '순행', [-1]: '역행', 0: '건너뜀'};
  const AR = {1: '→', [-1]: '↩', 0: '⇢'};
  const strip = (h, n, w = 120, hh = 10) => {          // 최근 n일 스테이지 띠 (작은 SVG)
    const s = (h || '').slice(-n), bw = w / n;
    return `<svg class="cyp-strip" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" aria-hidden="true">${[...s].map((x, i) =>
      `<rect x="${(i * bw).toFixed(1)}" width="${(bw + 0.4).toFixed(1)}" height="${hh}" fill="${x === '0' ? 'var(--line)' : `var(--cy${x})`}"/>`).join('')}</svg>`;
  };
  const MK = s => String(s);   // 동그라미 숫자는 작아 안 보여 평문 숫자로 (사용자 요청 12-05) — 종목 화면은 C.MARK 그대로
  const badge = (s, txt) => `<span class="cyp-b" style="--c:var(--cy${s})">${MK(s)}${txt ? '. ' + txt : ''}</span>`;

  fetch('data/stage.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(d => {
    D = d; if (!d) return;
    const recent = recentCut(), n61 = Object.values(d.items).filter(x => x.s === 1 && x.prev === 6 && x.since >= recent).length;   // 지금 ①, ⑥에서 최근 5거래일 안 (12-02)
    const tn = $('tnCycle'); if (tn && n61) { tn.textContent = n61; tn.title = '최근 5거래일 6 → 1 진입 종목 수'; }
    if (!$('pane-cycle').hidden) render();
  }).catch(() => {});

  function recentCut() { const ds = D?.dist?.d || []; return ds[Math.max(0, ds.length - 5)] || ''; }

  window.cyRender = function () { if (D && !drawn) render(); };

  function render() {
    drawn = true;
    $('cypSub').textContent = `${md(D.d)} 종가 기준 · ${Object.keys(D.items).length.toLocaleString('ko-KR')}종목 · ${D.upd.slice(5).replace('-', '.')} 갱신`;
    // 지수
    $('cypIdx').innerHTML = [['KOSPI', '코스피'], ['KOSDAQ', '코스닥']].map(([k, nm]) => {
      const x = D.idx[k]; if (!x) return '';
      return `<a class="cyp-ix" href="stock.html?code=${k}" title="${nm} 지수 차트 보기"><div class="cyp-ixh"><b>${nm}</b> <span class="cyp-go" aria-hidden="true">차트 ›</span> <span class="mut">${x.close.toLocaleString('ko-KR', {maximumFractionDigits: 2})}</span></div>
        <div>${badge(x.s, C.NAME[x.s])} <span class="cyp-run">${x.run}일째</span>${x.prev ? ` <span class="mut">· 직전 ${MK(x.prev)}에서 ${DIR[x.dir]} (${md(x.since)})</span>` : ''}</div>
        ${strip(x.h, 130, 260, 12)}<div class="cyp-ixf mut">최근 6개월 · 흐름 ${x.path.map(p => MK(p[1])).concat(x.path.length ? [MK(x.path[x.path.length - 1][2])] : []).join(' → ')}</div></a>`;
    }).join('');
    drawWheel(); drawDist(); drawAna(); bindOnce(); list();
  }

  // 6단계 원 (책 그림과 같은 배치: ① 위, 시계 방향)
  function drawWheel() {
    const cnt = [0, 0, 0, 0, 0, 0, 0], nw = [0, 0, 0, 0, 0, 0, 0];
    Object.values(D.items).forEach(x => { cnt[x.s]++; if (x.since === D.d) nw[x.s]++; });
    const P = {1: [190, 52], 2: [318, 122], 3: [318, 238], 4: [190, 308], 5: [62, 238], 6: [62, 122]}, R = 46;
    const arrow = (a, b) => {
      const [x1, y1] = P[a], [x2, y2] = P[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      return `<line x1="${x1 + ux * (R + 6)}" y1="${y1 + uy * (R + 6)}" x2="${x2 - ux * (R + 10)}" y2="${y2 - uy * (R + 10)}" class="cyp-arw" marker-end="url(#cypHead)"/>`;
    };
    let s = `<defs><marker id="cypHead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>`;
    for (let i = 1; i <= 6; i++) s += arrow(i, i % 6 + 1);
    s += `<text x="190" y="176" class="cyp-ct">대순환</text><text x="190" y="196" class="cyp-cs">${sel ? `${MK(sel)}. ${C.NAME[sel]}만 보는 중 · 다시 누르면 전체` : '원을 누르면 그 스테이지만'}</text>`;
    for (let i = 1; i <= 6; i++) {
      const [x, y] = P[i];
      s += `<g class="cyp-node${sel === i ? ' on' : ''}" data-s="${i}" tabindex="0" role="button" aria-pressed="${sel === i}" aria-label="${MK(i)}. ${C.NAME[i]} ${cnt[i]}종목" style="--c:var(--cy${i})">
        <circle cx="${x}" cy="${y}" r="${R}"/>
        <text x="${x}" y="${y - 16}" class="cyp-nm">${MK(i)}. ${C.NAME[i]}</text>
        <text x="${x}" y="${y + 8}" class="cyp-n">${cnt[i].toLocaleString('ko-KR')}</text>
        <text x="${x}" y="${y + 26}" class="cyp-l">${nw[i] ? `오늘 +${nw[i]}` : C.LINE[i].replace(/ /g, '')}</text><title>${MK(i)}. ${C.NAME[i]} · ${C.LINE[i]} · ${cnt[i]}종목${nw[i] ? ` (오늘 들어옴 ${nw[i]})` : ''}</title></g>`;
    }
    $('cypWheel').innerHTML = `<svg viewBox="0 0 380 360" role="group" aria-label="대순환 스테이지별 종목 수">${s}</svg>`;
  }

  // 날짜별 스테이지 분포 (100% 누적 막대) — 사용자 결정 12-15: 순환 순서대로 아래부터 ⑤→⑥→①(상승 쪽) → ②→③→④(하락 쪽),
  // 흰 선 = 상승 쪽 비중, 바로 아래 같은 날짜 폭으로 지수(6개월 첫날 = 0%), 그 아래 읽기(숫자 규칙, AI 아님)
  // 메인 탭 = 전체 종목 + 코스피·코스닥 / [스테이지 분포·해석] 탭 = 코스피 종목+코스피 지수 · 코스닥 종목+코스닥 지수 따로 (12-15)
  let IXS = null;   // {KOSPI: {날짜: 종가}, KOSDAQ: {...}} — data/idx (12KB씩)
  const KO = {KOSPI: '코스피', KOSDAQ: '코스닥'};
  function withIx(cb) {
    if (!IXS) {
      IXS = {};
      Promise.all(['KOSPI', 'KOSDAQ'].map(m => fetch(`data/idx/${m}.json`, {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null)))
        .then(([k, q]) => { IXS = {KOSPI: Object.fromEntries((k?.prices || []).map(p => [p.d, p.c])), KOSDAQ: Object.fromEntries((q?.prices || []).map(p => [p.d, p.c]))}; drawDist(); drawAna(); });
    }
    cb();
  }
  const tot = n => n.reduce((a, b) => a + b, 0) || 1;
  const sg1 = v => v == null ? '-' : `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
  const ixOf = m => D.dist.d.map(d => IXS?.[m]?.[d] ?? null);
  // 시장별 분포 — 종목마다 h(날짜마다 스테이지 한 글자, 오른쪽 끝 = 오늘)로 다시 셈
  function mDist(m) {
    const N = D.dist.d.length, out = D.dist.d.map(() => [0, 0, 0, 0, 0, 0]);
    Object.values(D.items).forEach(x => { if (x.mk !== m) return; const h = (x.h || '').padStart(N, '0').slice(-N);
      for (let j = 0; j < N; j++) { const c = h.charCodeAt(j) - 48; if (c >= 1 && c <= 6) out[j][c - 1]++; } });
    return out;
  }
  // 마우스를 따라가는 세로선 + 그날 숫자 상자 (사용자 요청 12-19) — 막대·지수 칸 어디서든, 손가락은 누르거나 끌면
  const HV = {}; let hvN = 0;
  const WK = '일월화수목금토';
  function hvTip(H, i) {
    const d = H.ds[i], n = H.ns[i], t = tot(n);
    const row = k => `<span class="cyp-tr"><i style="background:var(--cy${k})"></i>${MK(k)}. ${C.NAME[k]}<b>${n[k - 1].toLocaleString('ko-KR')}</b></span>`;
    const ix = H.ps.map(x => x.v[i] == null ? '' : `<span class="cyp-tx">${x.nm} <b>${x.v[i].toLocaleString('ko-KR', {maximumFractionDigits: 2})}</b>${x.p[i] != null ? ` <em class="${x.p[i] >= 0 ? 'pos' : 'neg'}">${sg1(x.p[i])}</em>` : ''}</span>`).join('');
    return `<div class="cyp-th"><b>${md(d)} (${WK[new Date(d + 'T00:00:00').getDay()]})</b><span>${t.toLocaleString('ko-KR')}종목</span></div>
      <div class="cyp-tu">상승 국면 <b>${H.up[i].toFixed(0)}%</b> <span class="mut">· 하락 국면 ${(100 - H.up[i]).toFixed(0)}%</span></div>
      <div class="cyp-tg"><span class="cyp-tl">상승 쪽</span>${[5, 6, 1].map(row).join('')}<span class="cyp-tl">하락 쪽</span>${[2, 3, 4].map(row).join('')}</div>
      ${ix ? `<div class="cyp-ti">${ix}<span class="mut cyp-tn">(6개월 첫날 대비)</span></div>` : ''}`;
  }
  function hvMove(e) {
    const w = e.currentTarget, H = HV[w.dataset.k], sv = w.querySelector('.cyp-dsv'); if (!H || !sv) return;
    const r = sv.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width;
    if (fx < 0 || fx > 1) return hvOut(e);
    const N = H.ds.length, i = Math.min(N - 1, Math.max(0, Math.floor(fx * N))), px = (i + 0.5) / N * 100;
    w.querySelectorAll('.cyp-vl').forEach(l => { l.style.left = px + '%'; l.hidden = false; });
    const tp = w.querySelector('.cyp-tip');
    if (tp.dataset.i !== String(i)) { tp.innerHTML = hvTip(H, i); tp.dataset.i = i; }
    tp.hidden = false;
    const wr = w.getBoundingClientRect(), right = px > 55;
    tp.style.left = right ? '' : `calc(${px}% + 12px)`;
    tp.style.right = right ? `calc(${100 - px}% + 12px)` : '';
    tp.style.top = Math.max(0, Math.min(wr.height - tp.offsetHeight, e.clientY - wr.top - tp.offsetHeight / 2)) + 'px';
  }
  function hvOut(e) {
    const w = e.currentTarget;
    w.querySelectorAll('.cyp-vl').forEach(l => { l.hidden = true; });
    const tp = w.querySelector('.cyp-tip'); if (tp) tp.hidden = true;
  }
  function hvBind(root) {
    root.querySelectorAll('.cyp-hv:not([data-b])').forEach(w => {
      w.dataset.b = 1;
      w.addEventListener('pointermove', hvMove);
      w.addEventListener('pointerdown', hvMove);
      w.addEventListener('pointerleave', hvOut);
    });
  }
  // 막대 + 흰 선 + 지수 칸 + 날짜 축 → [html, up]
  function distBlock(ns, series, H = 120) {
    const ds = D.dist.d, W = 640, bw = W / ds.length, ORD = [4, 3, 2, 1, 6, 5];   // 위 → 아래
    const up = ns.map(n => (n[4] + n[5] + n[0]) / tot(n) * 100);          // ⑤⑥① 비중 %
    const nf = v => v == null ? '-' : v.toLocaleString('ko-KR', {maximumFractionDigits: 2});
    let s = '';
    ds.forEach((d, i) => {
      const n = ns[i], t = tot(n);
      let y = 0;
      s += `<g>`;
      ORD.forEach(k => { const h = n[k - 1] / t * H; if (h > 0) s += `<rect x="${(i * bw).toFixed(2)}" y="${y.toFixed(2)}" width="${Math.max(0.6, bw - 0.6).toFixed(2)}" height="${h.toFixed(2)}" fill="var(--cy${k})"/>`; y += h; });
      s += `</g>`;
    });
    const upLine = up.map((u, i) => `${(i * bw + bw / 2).toFixed(1)},${(H - u / 100 * H).toFixed(2)}`).join(' ');
    const ps = series.map(x => { const b0 = x.v.find(v => v != null); return {...x, p: x.v.map(v => v == null || !b0 ? null : (v / b0 - 1) * 100)}; });
    const all = ps.flatMap(x => x.p).filter(x => x != null), H2 = 60;
    let ix = '';
    if (all.length) {
      const lo = Math.min(...all, 0), hi = Math.max(...all, 0), Y = v => (H2 - (v - lo) / ((hi - lo) || 1) * (H2 - 4) - 2).toFixed(2);
      const pl = x => `<polyline points="${x.p.map((v, i) => v == null ? null : `${(i * bw + bw / 2).toFixed(1)},${Y(v)}`).filter(Boolean).join(' ')}" class="${x.dash ? 'cyp-iq' : 'cyp-ik'}"/>`;
      ix = `<div class="cyp-ixh2"><b>지수</b> <span class="mut">6개월 수익률</span> ${ps.map(x => { const l = x.p.filter(v => v != null).at(-1);
          return `<span class="cyp-lk">${ps.length > 1 ? `<i class="${x.dash ? 'q' : ''}"></i>` : ''}${x.nm} <b class="${l >= 0 ? 'pos' : 'neg'}">${sg1(l)}</b></span>`; }).join(' ')}</div>
        <div class="cyp-hz"><svg viewBox="0 0 ${W} ${H2}" preserveAspectRatio="none" class="cyp-isv"><line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" class="cyp-i0"/>${ps.map(pl).join('')}</svg><i class="cyp-vl" hidden></i></div>`;
    }
    const k = 'h' + (++hvN); HV[k] = {ds, ns, up, ps};
    return [`<div class="cyp-hv" data-k="${k}"><div class="cyp-hz"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="cyp-dsv">${s}<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" class="cyp-mid"/><polyline points="${upLine}" class="cyp-upl"/></svg><i class="cyp-vl" hidden></i></div>
      ${ix}<div class="cyp-tip" hidden></div></div><div class="cyp-dax"><span>${md(ds[0])}</span><span>아래 5·6·1단계 = 상승 국면(흰 선) · 위 2·3·4단계 = 하락 국면 · 상승 국면 비중 지금 <b>${up.at(-1).toFixed(0)}%</b> · 점선 50%</span><span>${md(ds[ds.length - 1])}</span></div>`, up];
  }
  function drawDist() {
    withIx(() => {
      const sr = [{nm: '코스피', v: ixOf('KOSPI')}, {nm: '코스닥', v: ixOf('KOSDAQ'), dash: 1}];
      const [h, up] = distBlock(D.dist.n, sr);
      $('cypDist').innerHTML = h + readDist(up, sr, '코스피·코스닥 평균'); hvBind($('cypDist'));
    });
  }
  // [스테이지 분포·해석] 탭 — 시장마다 자기 종목 + 자기 지수 + 자기 읽기
  function drawAna() {
    const el = $('cypAna'); if (!el || !D) return;
    withIx(() => {
      el.innerHTML = `<div class="cyp-ana">${['KOSPI', 'KOSDAQ'].map(m => {
        const ns = mDist(m), n = tot(ns.at(-1)), sr = [{nm: `${KO[m]} 지수`, v: ixOf(m)}];
        const [h, up] = distBlock(ns, sr, 150);
        return `<section class="cyp-am"><h3 class="cyp-amh">${KO[m]} 종목 <span class="mut">${n.toLocaleString('ko-KR')}종목 · ${KO[m]} 지수와 비교</span></h3>${h}${readDist(up, sr, `${KO[m]} 지수`, true)}</section>`;
      }).join('')}</div>
      <p class="mut cyp-an">시장별로 그 시장 종목만 다시 센 분포예요(같은 대순환 데이터) · 해석은 매일 숫자로 자동 계산(AI 아님) — 상승 국면 비중이 5%p 이상 바뀌면 늘어남·줄어듦(15%p 이상은 「크게」), 지수 ±3% 이상이면 상승·하락, 그 안은 보합</p>`;
      hvBind(el);
    });
  }

  // 그림 읽기 — 달마다 상승 쪽 비중이 얼마나 바뀌었나 vs 지수 (규칙: ±5%p·±15%p, 지수 ±3%)
  function readDist(up, series, ixNm, open) {
    const ds = D.dist.d;
    const pct = (v, i, j) => v[i] != null && v[j] != null ? (v[j] / v[i] - 1) * 100 : null;
    const uw = d => d >= 15 ? '크게 늘어남' : d >= 5 ? '늘어남' : d > -5 ? '비슷' : d > -15 ? '줄어듦' : '크게 줄어듦';
    const iw = d => d == null ? '' : d >= 3 ? '상승' : d <= -3 ? '하락' : '보합';
    const note = (du, di) => di == null ? '' : du >= 5 && di < 3 ? '종목이 지수보다 먼저 좋아짐' : du <= -5 && di > -3 ? '종목이 지수보다 먼저 나빠짐' : du >= 5 && di >= 3 ? '종목·지수 같이 좋아짐' : du <= -5 && di <= -3 ? '종목·지수 같이 나빠짐' : '';
    const ixs = (i, j) => { const v = series.map(x => pct(x.v, i, j)), ok = v.filter(x => x != null); return {v, di: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null}; };
    const ixTxt = (i, j) => { const {v} = ixs(i, j); return series.map((x, k) => v[k] == null ? '' : `${series.length > 1 ? x.nm + ' ' : ''}<span class="${v[k] >= 0 ? 'pos' : 'neg'}">${sg1(v[k])}</span>`).filter(Boolean).join(' · ') || '-'; };
    const cell = (i, j) => { const du = up[j] - up[i], {di} = ixs(i, j);
      return {du, di, t: `<td>${up[i].toFixed(0)}% → ${up[j].toFixed(0)}% <small>(${du > 0 ? '+' : ''}${du.toFixed(0)}%p)</small> <b>${uw(du)}</b></td>
        <td>${ixTxt(i, j)} <b>${iw(di)}</b></td><td class="cyp-rn">${note(du, di)}</td>`}; };
    const L = ds.length - 1, i10 = Math.max(0, L - 10), now = cell(i10, L);
    const ms = []; ds.forEach((d, i) => { const m = d.slice(0, 7); if (!ms.length || ms.at(-1).m !== m) ms.push({m, a: Math.max(0, i - 1), b: i}); else ms.at(-1).b = i; });
    const rows = ms.map(x => `<tr><th>${+x.m.slice(5)}월${x.b === L ? ` <small>(${+ds[L].slice(8)}일까지)</small>` : ''}</th>${cell(x.a, x.b).t}</tr>`).join('');
    return `<div class="cyp-read"><p class="cyp-now"><b>최근 10거래일</b> 상승 국면 비중 ${up[i10].toFixed(0)}% → ${up[L].toFixed(0)}% <b>${uw(now.du)}</b>${now.di == null ? '' : ` · ${ixNm} <b>${iw(now.di)}</b> (${ixTxt(i10, L)})`}${note(now.du, now.di) ? ` → <b>${note(now.du, now.di)}</b>` : ''}</p>
      <details class="cyp-rd"${open ? ' open' : ''}><summary>월별 정리 — 상승 국면 비중(흰 선)과 ${ixNm}</summary><table><thead><tr><th>월</th><th>상승 국면 비중(흰 선)</th><th>${ixNm}</th><th></th></tr></thead><tbody>${rows}</tbody></table>
      ${open ? '' : `<p class="mut">매일 숫자로 자동 계산(AI 아님) · 상승 국면 비중이 5%p 이상 바뀌면 늘어남·줄어듦(15%p 이상은 「크게」) · ${ixNm} ±3% 이상이면 상승·하락, 그 안은 보합 · 시장별로 따로 보려면 위 [스테이지 분포 · 해석]</p>`}</details></div>`;
  }

  let bound = false;
  function bindOnce() {
    if (bound) return; bound = true;
    $('cypSubTabs')?.addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (!b) return;   // [메인 | 스테이지 분포·해석] (12-15)
      const ana = b.dataset.v === 'ana'; $('pane-cycle').classList.toggle('ana', ana); $('cypAna').hidden = !ana;
      $('cypSubTabs').querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); });
    const pick = e => { const g = e.target.closest('.cyp-node'); if (!g) return; const s = +g.dataset.s; sel = sel === s ? 0 : s; shown = 50; drawWheel(); list(); };
    $('cypWheel').addEventListener('click', pick);
    $('cypWheel').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
    $('cypCond').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cond = b.dataset.v; shown = 50; seg('cypCond', cond); list(); });
    $('cypSort').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sort = b.dataset.v; seg('cypSort', sort); list(); });
    $('cypChips').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const f = b.dataset.f;
      if (f === 'KOSPI' || f === 'KOSDAQ') mkt = mkt === f ? '' : f; else only = only === f ? '' : f;
      $('cypChips').querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === mkt || x.dataset.f === only));
      shown = 50; list();
    });
    $('cypMore').addEventListener('click', () => { shown += 50; list(); });
  }
  const seg = (id, v) => $(id).querySelectorAll('button').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });

  function rows() {
    const cut = recentCut(), W = typeof WATCH !== 'undefined' ? WATCH : new Set(), IW = typeof INTEREST !== 'undefined' ? INTEREST : new Set();   // index.html 의 let 전역(편입·관심 종목, 12-07)
    // 지금 상태 기준 (사용자 지적 12-02): 지금 b 인데 a 에서 들어왔고, 들어온 날이 최근 5거래일 안 — 지나간 전환은 안 셈
    const now = (x, a, b) => x.s === b && x.prev === a && x.since >= cut;
    return Object.entries(D.items).map(([code, x]) => ({code, ...x, cap: (typeof CAP !== 'undefined' && CAP[code]) || 0})).filter(x => {
      if (sel && x.s !== sel) return false;
      if (mkt && x.mk !== mkt) return false;
      if (only === 'watch' && !W.has(x.code)) return false;
      if (only === 'int' && !IW.has(x.code)) return false;
      if (only === 'rep' && !x.rep) return false;
      switch (cond) {
        case 'today': return x.since === D.d;
        case '61': return now(x, 6, 1);
        case '56': return now(x, 5, 6);
        case 'rev': return x.dir === -1 && x.since >= cut;
        case 'fast': return !!x.fast;
        case 'long': return !!x.long;
        case 'box': return !x.long && x.share != null && x.share >= 0.6;
      }
      return true;
    });
  }

  function list() {
    const rs = rows();
    const key = {new: (a, b) => b.since.localeCompare(a.since) || b.cap - a.cap, run: (a, b) => b.run - a.run || b.cap - a.cap,
                 cap: (a, b) => b.cap - a.cap, gap: (a, b) => Math.abs(b.gap || 0) - Math.abs(a.gap || 0)}[sort];
    rs.sort(key);
    $('cypCount').textContent = `${rs.length.toLocaleString('ko-KR')}종목`;
    $('cypFsel').textContent = [sel ? `${MK(sel)}. ${C.NAME[sel]}` : '', mkt === 'KOSPI' ? '코스피' : mkt === 'KOSDAQ' ? '코스닥' : '', only === 'watch' ? '편입 종목' : only === 'int' ? '관심 종목' : only === 'rep' ? '리포트 있는 종목' : ''].filter(Boolean).join(' · ');
    const eokT = v => v >= 10000 ? `${Math.floor(v / 10000)}조${Math.round(v % 10000) ? ' ' + Math.round(v % 10000).toLocaleString('ko-KR') + '억' : ''}` : `${Math.round(v).toLocaleString('ko-KR')}억`;
    // 칸 이름 줄 (사용자 요청 12-02 — 마우스를 대야 뜻을 알던 것)
    const HD = `<li class="cyp-hd" aria-hidden="true"><span>종목</span><span>스테이지 · 머문 날</span><span>직전 → 지금 · 바뀐 날</span><span>최근 60일 흐름</span>
      <span class="r">간격 <small>${cond === '56' ? '6에 들어온 날 · 2%↑ 주의' : '10일선 − 60일선 (%)'}</small></span></li>`;
    $('cypList').innerHTML = HD + (rs.length ? rs.slice(0, shown).map(x => {
      const lp = x.path[x.path.length - 1];
      const flags = (x.fast ? `<span class="edgec cy-fast" title="4→1을 5·6 합쳐 ${x.fast}일 만에 — 검증 12-02: 이렇게 빨리 넘어온 경우 60일 뒤 이김 39~41%(평소 46%), 급반등 뒤 되돌림이 잦았음">⚡ 급통과 ${x.fast}일</span>` : '') + (x.long ? `<span class="edgec mut">이행기 ${x.run}일째</span>` : '') + (!x.long && x.share != null && x.share >= 0.6 ? `<span class="edgec mut" title="최근 60거래일 중 이행기(2·3·5·6) ${Math.round(x.share * 100)}% (보통 4할)${x.rev60 ? ` · 역행 ${x.rev60}번` : ''}">박스권?</span>` : '');
      return `<li class="cyp-row"><a href="stock.html?code=${x.code}" class="cyp-a">
        <span class="cyp-nmc"><b>${esc2(x.nm || x.code)}</b><span class="mut">${x.mk === 'KOSPI' ? '코스피' : x.mk === 'KOSDAQ' ? '코스닥' : ''}${x.cap ? ' · ' + eokT(x.cap) : ''}</span></span>
        <span class="cyp-st">${badge(x.s, C.NAME[x.s])}<span class="cyp-run">${x.run}일${x.open ? '+' : ''}째</span>${flags}</span>
        <span class="cyp-pv mut">${lp ? `${MK(lp[1])} <span class="cyp-ar${lp[1] && C.dirOf(lp[1], lp[2]) === '역행' ? ' rev' : ''}">${AR[x.dir ?? 0]}</span> ${MK(lp[2])} ${DIR[x.dir ?? 0]} · ${md(x.since)}` : ''}</span>
        <span class="cyp-sp">${strip(x.h, 60)}</span>
        ${(() => {   // 5→6 에서 간격 2%↑ = 이미 급하게 벌어짐 → 주의 색 (검증 12-05: 60일 뒤 시장 이김 33%, 중앙 -12%p · 평소 48%)
          const hot = cond === '56' && x.gap0 != null && x.gap0 >= 2;   // 들어온 날 간격 (지금 간격은 들어온 뒤 저절로 벌어져 과하게 잡힘)
          const g = cond === '56' && x.gap0 != null ? x.gap0 : x.gap;   // 5→6 에서는 들어온 날 간격을 보여 줌 (색과 숫자가 같은 기준)
          return `<span class="cyp-gp${hot ? ' hot' : ' mut'}" title="${hot ? `6에 들어온 날 간격이 벌써 +${x.gap0}% — 주의: 검증(12-05)에서 들어온 날 2% 넘게 벌어진 종목은 60일 뒤 시장을 이긴 비율 33%(전체 48%) · 지금 간격 ${x.gap > 0 ? '+' : ''}${x.gap}%` : (cond === '56' && x.gap0 != null ? `6에 들어온 날 간격 · 지금은 ${x.gap > 0 ? '+' : ''}${x.gap}%` : '10일선이 60일선보다 몇 % 위(+)·아래(−)')}">${g != null ? `${g > 0 ? '+' : ''}${g.toFixed(1)}%` : ''}</span>`;
        })()}
      </a></li>`;
    }).join('') : '<li class="cyp-empty mut">조건에 맞는 종목이 없어요</li>');
    $('cypBtns').hidden = rs.length <= shown;
  }
})();
