// 의견 전환 상자 '산정 근거' — 직전 같은 증권사 리포트 vs 이번 (사용자 요청 12-01)
// 요약 줄 중 산정 방식 + 숫자(배·x·%) + 산정 표현(적용·기준…)이 다 있는 줄만 고르고,
// 방식·배수·기준 연도·기준 이익(EPS·BPS 등)을 뽑아 바뀐 것을 위에 한 줄로. 요약 본문은 그대로 둔다.
(function () {
  const M = /(SOTP|DCF|RIM|NAV|WACC|NOPLAT|PER|P\/E|PBR|P\/B|PSR|P\/S|EV\/EBITDA|EV\/EBIT|멀티플|multiple|배수|\d\s*%\s*(?:할인|할증))/i;
  const N = /\d[\d,.]*\s*(배|x|%)|SOTP|DCF|RIM/i, V = /(적용|기준|산정|합산|방식|사용|valuation|밸류에이션)/i;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

  // 요약(줄) + 네이버 본문 요약(문장) 둘 다에서 찾음 — 요약에 없어도 본문 요약엔 있는 경우가 있어서
  function lines(r) {
    const seen = new Set();
    const src = (r?.summary || '').split('\n').concat((r?.nsum || '').split(/\n|(?<=[다요음함])\.\s+/));
    return src.map(l => l.replace(/^\s*[-·•]\s*/, '').trim())
      .filter(l => l && M.test(l) && N.test(l) && V.test(l) && !seen.has(l) && seen.add(l)).slice(0, 3);
  }

  // 줄들에서 비교할 값 뽑기 (못 찾으면 그 칸은 비교 안 함)
  function parse(ls) {
    const t = ls.join(' ');
    const o = {};
    const m = t.match(/SOTP|가치합산|DCF|RIM|NAV|EV\/EBITDA|EV\/EBIT|PBR|P\/B|PER|P\/E|PSR|P\/S/i);
    if (m) o.m = ({'P/E': 'PER', 'P/B': 'PBR', 'P/S': 'PSR', '가치합산': 'SOTP'})[m[0].toUpperCase()] || m[0].toUpperCase();
    // 배수: '적용' 있는 줄에서 '적용' 바로 앞의 배수 우선 (현재 P/E 19.3배 같은 설명 숫자 피하기)
    const X = /(\d+(?:\.\d+)?)\s*(?:배|x)(?![가-힣]*\s*원)/gi;
    const ln = ls.find(l => /적용/.test(l) && X.test(l) && !(X.lastIndex = 0)) || ls.find(l => (X.lastIndex = 0, X.test(l)));
    if (ln) {
      const cut = ln.indexOf('적용') > 0 ? ln.slice(0, ln.indexOf('적용')) : ln;
      const all = [...cut.matchAll(X)];
      const pick = all.length ? all[all.length - 1] : [...ln.matchAll(X)][0];
      if (pick) o.x = +pick[1];
    }
    const w = t.match(/WACC\s*\(?\s*(\d+(?:\.\d+)?)\s*%/i);
    if (w) o.w = +w[1];
    let y = t.match(/12\s*M\s*F(?:wd|WD)?|12MF|FW\s*12|12개월\s*(?:선행|forward)|T12M/i);
    if (y) o.y = /T12M/i.test(y[0]) ? '최근 12개월' : '12개월 선행';
    else if ((y = t.match(/(?:20)?'?(2\d)\s*(?:년|E|F|\(E\)|\(F\))/))) o.y = `${y[1]}년`;
    const b = t.match(/(EPS|BPS|BVPS|주당순이익|주당순자산)[^\d-]{0,12}(-?[\d,]{3,})\s*원/);
    if (b) o.b = {k: ({'주당순이익': 'EPS', '주당순자산': 'BPS', 'BVPS': 'BPS'})[b[1]] || b[1], v: +b[2].replace(/,/g, '')};
    const d = t.match(/(\d+(?:\.\d+)?)\s*%\s*(할인|할증)/) || t.match(/(할인|할증)(?:율)?\s*(\d+(?:\.\d+)?)\s*%/);
    if (d) o.d = isNaN(+d[1]) ? `${d[1]} ${d[2]}%` : `${d[2]} ${d[1]}%`;
    return o;
  }

  const n = v => v.toLocaleString('ko-KR');
  function diff(a, b) {
    const out = [];
    const ch = (k, fa, fb) => out.push(`<span class="fv-c">${k} ${fa} → <b>${fb}</b></span>`);
    const same = k => out.push(`<span class="fv-c same">${k} 그대로</span>`);
    if (a.m && b.m) a.m === b.m ? same(b.m) : ch('방식', a.m, b.m);
    if (a.x != null && b.x != null) a.x === b.x ? same(`배수 ${b.x}배`) : ch('배수', `${a.x}배`, `${b.x}배 ${b.x > a.x ? '▲' : '▼'}`);
    if (a.w != null && b.w != null && a.w !== b.w) ch('WACC', `${a.w}%`, `${b.w}% ${b.w > a.w ? '▲' : '▼'}`);
    if (a.y && b.y && a.y !== b.y) ch('기준', a.y, b.y);
    if (a.b && b.b && a.b.k === b.b.k && a.b.v !== b.b.v)
      ch(b.b.k, `${n(a.b.v)}원`, `${n(b.b.v)}원 ${b.b.v > a.b.v ? '▲' : '▼'}`);
    if ((a.d || b.d) && a.d !== b.d) ch('할인·할증', a.d || '없음', b.d || '없음');
    else if (a.d && a.d === b.d) same(a.d);
    return out;
  }

  // 의견 전환 상자 본문 (사용자 요청 12-01): data/flipcmp 의 '직전 → 이번' 비교가 있으면 그것만,
  // 아직 없으면(오래된 전환·만들기 전) 옛 사유 한 문장 + 요약에서 고른 산정 근거
  const fmtW = v => v == null ? '없음' : `${Number(v).toLocaleString('ko-KR')}원`;
  const dk = d => ({up: '상향', down: '하향', keep: '유지', nr: '목표가 없음'})[d] || d || '';
  window.flipBody = function (r, reports, cmp, note) {
    const c = cmp && cmp[String(r.id)];
    if (!c) return (note ? `<div class="flip-note">${esc(note)}</div>` : '') + window.valBox(r, reports);
    const pr = (reports || []).find(x => x !== r && x.broker === r.broker && String(x.date).slice(0, 10) === String(r.prev_date || '').slice(0, 10));
    const row = (k, sub, t, cls) => t ? `<div class="fc-r${cls ? ' ' + cls : ''}"><span class="fc-h">${k}${sub ? `<small>${sub}</small>` : ''}</span><span class="fc-t">${esc(t)}</span></div>` : '';
    return `<div class="flip-cmp">`
      + row(`직전 ${String(r.prev_date || '').slice(5, 10).replace('-', '.')}`, pr ? `${fmtW(pr.to)} ${dk(pr.dir)}` : '', c.was, 'was')
      + row(`이번 ${String(r.date).slice(5, 10).replace('-', '.')}`, `${fmtW(r.to)} ${dk(r.dir)}`, c.now, 'now')
      + row('산정 근거', '', c.val, 'val') + `</div>`;
  };

  // r = 이번 리포트, reports = 같은 종목 리포트 목록 (직전 같은 증권사 리포트를 여기서 찾음)
  window.valBox = function (r, reports) {
    const now = lines(r);
    const pr = r.prev_date && (reports || []).find(x => x !== r && x.broker === r.broker && String(x.date).slice(0, 10) === String(r.prev_date).slice(0, 10));
    const was = pr ? lines(pr) : [];
    if (!now.length && !was.length) return '';
    const pd = String(r.prev_date || '').slice(5, 10);
    const row = (k, ls, empty) => `<div class="fv-r"><span class="fv-h">${k}</span><span class="fv-b">${ls.length ? ls.map(l => `<span class="fv-l">${esc(l)}</span>`).join('') : `<span class="fv-l none">${empty}</span>`}</span></div>`;
    const ch = now.length && was.length ? diff(parse(was), parse(now)) : [];
    return `<div class="flip-val"><span class="fv-k">산정 근거 비교</span>`
      + (ch.length ? `<div class="fv-cs">${ch.join('')}</div>` : '')
      + row(`직전${pd ? ` ${pd}` : ''}`, was, pr ? '요약에 산정 근거 없음' : '직전 리포트 없음')
      + row('이번', now, '요약에 산정 근거 없음') + `</div>`;
  };
})();
