/* 주제별 픽셀 아이콘 매핑 — 기존 index.html 의 TOPIC_ICONS 표를 그대로 옮겼다.
   파일명으로 주제를 찾는다. 위에서부터 먼저 걸리는 규칙이 이김.
   새 주제 추가: pixel-icon 스킬로 public/assets/px/<이름>.svg 를 뽑고 여기 한 줄 추가.
   차이점 — 이 표는 이제 브라우저로 내려가지 않는다. 빌드할 때만 쓰인다. */
export const TOPIC_ICONS: [RegExp, string][] = [
  [/보툴리눔톡신/, 'toxin'],
  [/휴젤/, 'hugel'],
  [/인텍플러스/, 'intekplus'],
  [/전력공조냉각/, 'cooling'],
  [/FCBGA/i, 'fcbga'],
  [/유리기판/, 'glass'],
  [/MLCC/i, 'mlcc'],
  [/삼성전기/, 'samsungsem'],
  [/SKT|데이터센터/i, 'datacenter'],
  [/효성중공업|SST/i, 'transformer'],
  [/메가프로젝트/, 'mega'],
  [/리밸런싱/, 'rebalance'],
  [/800VDC/i, 'vdc800'],
  [/_hbs_/i, 'hbs'],
  [/_hbf_/i, 'hbf'],
  [/_cpo_/i, 'cpo'],
  [/지스케일러|zscaler/i, 'zscaler'],
  [/AI에이전트/, 'aiagent'],
  [/대덕전자/, 'daeduk'],
  [/AI반도체|DSP|NPU/i, 'npu'],
  [/동국제약|마데카솔|더마코스메틱/, 'dongkook'],
  [/행동주의|타깃스크리닝|월가의암살자|위임장/i, 'proxycard'],
  [/클라우드스트라이크|크라우드스트라이크|crowdstrike/i, 'crowdstrike'],
  [/팔로알토|palo\s*alto|PANW/i, 'paloalto'],
  [/AIRAN|AI[_ ]?RAN/i, 'celltower'],
  [/에치에프알|HFR/i, 'opticalfiber'],
  [/OCI|태양광|폴리실리콘/i, 'solarpanel'],
  [/SK이터닉스|이터닉스/i, 'windturbine'],
  [/삼성E&A|삼성ENA|삼성엔지니어링/i, 'distillationtower'],
  [/ABF/i, 'abffilm'],
  [/기가비스/, 'gigavis'],
  [/KKR/i, 'cashbundle'],
  [/SK신재생|신재생통합법인|울산DC|전력|송전/i, 'powerpylon'],
  [/SOCAMM|소캠/i, 'socamm'],
  [/미국로봇금지|국내로봇수혜|유니트리|로봇/i, 'humanoidrobot'],
  [/철강3사|철강.?3|비교분석/i, 'steelcoil'],
  [/포스코홀딩스|포스코|005490/i, 'moltenladle'],
  [/고려아연|010130/i, 'bullionbars'],
  [/SK텔레콤|SKT|017670|유심/i, 'usimcard'],
  [/팔란티어|palantir|PLTR/i, 'palantir'],
  [/음식료|K-?Food|kfood/i, 'cupnoodle'],
  [/원화강세|환율/, 'wonnote'],
  [/항공|여행/, 'airplane'],
  [/건설|EPC|epc/i, 'towercrane'],
  [/광통신|네트워크/, 'networkswitch'],
  [/클라우드플레어/, 'cloudflare'],
  [/에이전트커머스|커머스결제/, 'creditcard'],
  [/시멘트|턴어라운드|아세아|한일|성신/i, 'cementbag'],
  [/비나텍|126340/, 'supercapacitor'],
  [/삼화콘덴서|001820/i, 'samhwacon'],
  [/성문전자|014910/i, 'metfilmroll'],
  [/뉴인텍|012340/i, 'dclinkbox'],
  [/지엔씨에너지|119850|지엔씨/i, 'dieselgenerator'],
  [/SGC에너지|005090|SGC/i, 'smokestack'],
  [/가스난|유럽가스|국내LNG|수혜리포트/i, 'lngcarrier'],
  [/SK이노베이션|096770|이노베이션/i, 'fuelpump'],
  [/두산에너빌리티|034020/, 'reactordome'],
  [/HD현대마린엔진|071970/i, 'marineengine'],
  [/비에이치아이|083650/, 'hrsgboiler'],
  [/신화인터텍|056700/i, 'opticalfilmstack'],
  [/블룸에너지|블룸|bloomenergy/i, 'fuelcellstack'],
  [/마벨|marvell|mrvl/i, 'opticaltransceiver'],
  [/가온전선|버스덕트|000500/i, 'busduct'],
  [/3D낸드|낸드|3D.?NAND/i, 'nandstack'],
  [/명신산업|009900|명신/, 'cybercab'],
  [/스페이스X|스페이스엑스|SPCX/i, 'falcon9'],
  [/앱로빈|applovin/i, 'applovin'],
  [/나노신소재|121600|CNT|nanotube/i, 'carbonnanotube'],
  [/한선엔지니어링|452280|hanseon/i, 'ballvalve'],
  [/파라다이스|카지노|034230/i, 'casinochip'],
  [/디어유|dear_?u|376300/i, 'bubblephone'],
  [/하이트진로|하이트|진로|참이슬|소주/i, 'sojubottle'],
  [/신세계|백화점|shinsegae/i, 'shoppingbag'],
  [/CJ제일제당|제일제당|비비고|햇반/i, 'mandu'],
  [/현대오토에버|오토에버|autoever/i, 'carnavi'],
  [/RFHIC|알에프에이치아이씨|GaN.?트랜지스터/i, 'rftransistor'],
  [/쎄트렉아이|세트렉아이|satrec|099320/i, 'satellite'],
  [/셀트리온제약|068760/i, 'pillbottle'],
  [/케이엠더블유|KMW|032500/i, 'cavityfilter'],
  [/에이피알|메디큐브|에이지알|AGE-?R/i, 'beautydevice'],
  [/KH바텍|폴더블|힌지/i, 'foldhinge'],
  [/리브스메드|livsmed|artisential|아티센셜/i, 'artisential'],
  [/원정도박|도박규제/, 'dicepair'],
  [/이수스페셜티|황화리튬|Li2S/i, 'chemdrum'],
  [/삼성중공업|드릴십|drillship/i, 'drillship'],
  [/한온시스템|한온|hanon/i, 'radiator'],
  [/탄소섬유|carbon[_-]?fib(er|re)|카본파이버/i, 'carbonfiberspool'],
  [/하나마이크론|067310/i, 'tsopchip'],
  [/클래시스|classys|볼뉴머|슈링크/i, 'hifuconsole'],
  [/미중한증시상관|미중한|증시상관/i, 'threeflags'],
  [/CJ대한통운|대한통운|택배/i, 'deliverytruck'],
  [/제이앤티씨|JNTC|204270/i, 'tgvsubstrate'],
  [/세아제강|세아윈드|강관/i, 'steelpipes'],
];

/* 매칭되는 주제가 없을 때 — 파일명 해시로 색과 무늬가 정해지는 픽셀 타일.
   좌우 대칭이라 아이덴티콘처럼 보이고, 글마다 색이 달라 회색 문서가 줄줄이 서지 않는다.
   기존과 동일한 해시(FNV-1a + xorshift)라 같은 파일명이면 같은 그림이 나온다. */
export function autoIconSvg(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let r = h >>> 0;
  const rnd = () => (r = Math.imul(r ^ (r >>> 15), 2246822507) >>> 0) / 4294967296;
  const hue = (h >>> 0) % 360;
  const fg = `hsl(${(hue + 8) % 360},70%,70%)`;

  let cells = '';
  for (let y = 3; y <= 12; y++) {
    for (let x = 3; x <= 7; x++) {
      if (rnd() > 0.45) {
        cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`
              +  `<rect x="${15 - x}" y="${y}" width="1" height="1"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">`
    + `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1">`
    + `<stop offset="0" stop-color="hsl(${hue},42%,13%)"/>`
    + `<stop offset="1" stop-color="hsl(${(hue + 28) % 360},46%,26%)"/></linearGradient></defs>`
    + `<rect width="16" height="16" fill="url(#b)"/><g fill="${fg}">${cells}</g></svg>`;
}
