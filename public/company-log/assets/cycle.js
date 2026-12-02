// 이동평균선 대순환 (사용자 결정 12-02) — 10·20·60일 단순이평의 위→아래 순서로 스테이지 ①~⑥.
//   ① 10>20>60 안정 상승  ② 20>10>60 상승의 끝  ③ 20>60>10 하락의 시작
//   ④ 60>20>10 안정 하락  ⑤ 60>10>20 하락의 끝  ⑥ 10>60>20 상승의 시작
// 순행 = ①→②→…→⑥→①, 역행 = 거꾸로(②→①, ⑥→⑤ …). 하루에 두 칸 이상 바뀌면 건너뜀.
// 검증(12-02, 전 보통주 2년): ①④는 오래(중앙값 13·15일), ②③⑤⑥은 짧게(5~7일) 머문다 — 책 내용 그대로.
//   다만 스테이지·전환이 20·60일 뒤 성과를 가르지는 못했다(이김 45~50%) → 신호가 아니라 '지금 흐름의 자리' 지도로만 쓴다.
// 종목 화면(stock.html)과 대순환 페이지가 같이 쓴다. tools/stage.py 가 같은 정의로 전 종목을 계산한다.
(function () {
  const N = [10, 20, 60];
  const ORDER = {'012': 1, '102': 2, '120': 3, '210': 4, '201': 5, '021': 6};
  const NAME = {1: '안정 상승', 2: '상승의 끝', 3: '하락의 시작', 4: '안정 하락', 5: '하락의 끝', 6: '상승의 시작'};
  const LINE = {1: '10 > 20 > 60', 2: '20 > 10 > 60', 3: '20 > 60 > 10', 4: '60 > 20 > 10', 5: '60 > 10 > 20', 6: '10 > 60 > 20'};
  const MARK = {1: '①', 2: '②', 3: '③', 4: '④', 5: '⑤', 6: '⑥'};
  const TRANSIT = new Set([2, 3, 5, 6]);
  const LONG = 10;                 // 이행기(②③⑤⑥)가 이만큼(거래일) 넘게 이어지면 '길어짐' — 보통 5~7일
  const SHORT = 2;                 // 이행기를 이만큼 이하로 지나간 칸은 흐름 줄·띠에서 강조 (12-02)
  const FAST = 5;                  // ④→① 을 ⑤⑥ 합쳐 이만큼 안에 지나가면 '급통과'

  // closes: 종가 배열(오래된 → 최근). 반환: 같은 길이의 스테이지 배열(60일 전은 0)
  function stages(closes) {
    const n = closes.length, out = new Array(n).fill(0);
    const sum = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      N.forEach((k, j) => { sum[j] += closes[i]; if (i >= k) sum[j] -= closes[i - k]; });
      if (i < N[2] - 1) continue;
      const m = N.map((k, j) => sum[j] / k);
      const key = [0, 1, 2].sort((a, b) => m[b] - m[a]).join('');
      out[i] = ORDER[key] || 0;
    }
    return out;
  }

  function dirOf(a, b) {
    const d = ((b - a) % 6 + 6) % 6;
    return d === 1 ? '순행' : d === 5 ? '역행' : '건너뜀';
  }

  // 지금 상태 요약: 지금 스테이지·며칠째(시작이 계산 구간 첫날이면 '이상')·직전·바뀐 날·최근 흐름·이행기 비중·간격
  function summary(dates, closes) {
    const st = stages(closes), n = st.length, cur = st[n - 1];
    if (!cur) return null;
    let i = n - 1;
    while (i > 0 && st[i - 1] === cur) i--;
    const first = st.indexOf(st.find(x => x));
    const run = n - i, open = i <= first;
    const prev = i > 0 && st[i - 1] ? st[i - 1] : null;
    // 최근 흐름: 바뀐 지점들(최근 5칸)
    const path = [];
    for (let j = n - 1; j > first && path.length < 6; j--) if (st[j] !== st[j - 1] && st[j - 1]) path.unshift({d: dates[j], from: st[j - 1], to: st[j]});
    // 최근 60거래일 중 이행기(②③⑤⑥) 날 비중 — 보통 약 4할(검증 표본 37%)
    const w = st.slice(Math.max(first, n - 60)).filter(Boolean);
    const transitShare = w.length >= 40 ? w.filter(x => TRANSIT.has(x)).length / w.length : null;
    const rev60 = path.filter(p => dirOf(p.from, p.to) === '역행' && p.d >= dates[Math.max(0, n - 60)]).length;
    // 선 간격: 10일선과 60일선 차이(60일선 대비 %)가 5일 전보다 벌어졌나
    const ma = (k, end) => closes.slice(end - k + 1, end + 1).reduce((s, v) => s + v, 0) / k;
    let gap = null, gap5 = null;
    if (n >= 66) { gap = (ma(10, n - 1) / ma(60, n - 1) - 1) * 100; gap5 = (ma(10, n - 6) / ma(60, n - 6) - 1) * 100; }
    // 머문 칸(같은 스테이지가 이어진 구간) — 흐름 줄에 머문 날 수 (12-02)
    const runs = [];
    for (let j = first; j < n; j++) {
      const l = runs[runs.length - 1];
      if (l && l.s === st[j]) { l.n++; l.e = j; } else runs.push({s: st[j], n: 1, b: j, e: j, d: dates[j]});
    }
    // 급통과: 지금 ①인데, ④를 떠나 ⑤⑥을 FAST일 안에 지나 들어왔나 (검증 12-02: 60일 뒤 이김 39~41%, 평소 46%)
    let fast = null;
    if (cur === 1 && runs.length >= 3 && runs[runs.length - 2].s === 6) {   // 검증과 같은 정의: ⑥ → ① 로 들어옴
      let k = runs.length - 2, days = 0;
      while (k >= 0 && (runs[k].s === 5 || runs[k].s === 6)) { days += runs[k].n; k--; }
      if (k >= 0 && runs[k].s === 4 && days >= 1 && days <= FAST && k < runs.length - 2) fast = days;
    }
    // 지난 급통과까지: ④ → ⑤⑥(합쳐 FAST일 안) → ① 이었던 ⑤⑥ 칸들 — 흐름 줄·띠에서 이 칸만 진하게 (사용자 결정 12-02, 검증된 경우만)
    const fastRuns = new Set();
    for (let k = 1; k < runs.length; k++) {
      if (runs[k].s !== 1 || runs[k - 1].s !== 6) continue;
      let j = k - 1, days = 0; const mid = [];
      while (j >= 0 && (runs[j].s === 5 || runs[j].s === 6)) { days += runs[j].n; mid.push(runs[j]); j--; }
      if (j >= 0 && runs[j].s === 4 && days <= FAST) mid.forEach(r => fastRuns.add(r));
    }
    return {st, cur, run, open, prev, since: dates[i], dir: prev ? dirOf(prev, cur) : null, path, transitShare, rev60, runs, fast, fastRuns,
            gap, widen: gap != null ? Math.abs(gap) > Math.abs(gap5) + 0.3 ? 1 : Math.abs(gap) < Math.abs(gap5) - 0.3 ? -1 : 0 : null,
            long: TRANSIT.has(cur) && run > LONG};
  }

  window.CYCLE = {stages, summary, dirOf, NAME, LINE, MARK, TRANSIT, LONG, SHORT, FAST};
})();
