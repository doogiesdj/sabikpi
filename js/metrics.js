// 지표 계산: 달성률, 상태, 분야 요약, 개선 지수. 화면 코드와 분리해 두어 기준을 한곳에서 바꾼다.
(function () {
  const THRESHOLD = Object.freeze({ met: 100, near: 95 });
  const DOMAINS = Object.freeze([
    { id: 'pop', name: '인구·정주', short: '인구', icon: 'people',
      tagline: '지방소멸 대응',
      desc: '인구감소지역으로 지정된 부여군의 첫 번째 과제입니다. 등록인구를 지키는 지표와 함께 귀농·귀촌, 생활인구처럼 부여에 머무는 사람을 늘리는 지표를 함께 봅니다.' },
    { id: 'tour', name: '관광·역사문화', short: '관광', icon: 'pagoda',
      tagline: '세계유산 역사문화도시',
      desc: '백제역사유적지구(유네스코 세계유산)와 백제문화제를 가진 부여의 성장 동력입니다. 방문객 수보다 숙박과 소비처럼 지역에 남는 가치를 중시합니다.' },
    { id: 'agri', name: '농업·농촌', short: '농업', icon: 'sprout',
      tagline: '굿뜨래 농업',
      desc: '굿뜨래 공동브랜드와 수박, 방울토마토, 양송이 같은 특화작목이 강점입니다. 고령화와 일손 부족에 대응하는 스마트팜과 청년농 확보가 관건입니다.' },
    { id: 'econ', name: '경제·일자리·재정', short: '경제', icon: 'bars',
      tagline: '지역경제',
      desc: '일자리, 지역 안에서 도는 소비, 자주재원을 봅니다. 재정자립도가 낮은 군 단위의 현실을 반영해 목표를 단계적으로 잡았습니다.' },
    { id: 'care', name: '복지·보건', short: '복지', icon: 'heart',
      tagline: '초고령 사회 돌봄',
      desc: '고령 인구 비중이 높은 농촌 지역에 맞춰 노인 일자리, 지역사회 통합돌봄, 응급의료 접근성을 핵심으로 둡니다.' },
    { id: 'env', name: '환경·안전', short: '환경', icon: 'leaf',
      tagline: '탄소중립과 생활안전',
      desc: '탄소중립, 영농형 태양광 같은 농촌형 에너지 전환, 고령 보행자 교통안전을 봅니다. 배출량, 사망자, 안전등급은 낮을수록 좋은 지표입니다.' },
  ]);

  const round1 = (v) => Math.round(v * 10) / 10;

  function rateOf(kpi) {
    const { actual_2025: actual, target_2025: target, direction } = kpi;
    if (!Number.isFinite(actual) || !Number.isFinite(target) || actual === 0 || target === 0) return null;
    return round1(direction === 'down' ? (target / actual) * 100 : (actual / target) * 100);
  }

  function statusOf(rate) {
    if (rate == null) return 'none';
    if (rate >= THRESHOLD.met) return 'met';
    if (rate >= THRESHOLD.near) return 'near';
    return 'poor';
  }

  // 2021년을 100으로 둔 개선 지수. 낮을수록 좋은 지표는 뒤집어 '높을수록 개선'으로 맞춘다.
  function improvementIndex(value, base, direction) {
    if (!base || !value) return null;
    return round1(direction === 'down' ? (base / value) * 100 : (value / base) * 100);
  }

  // 관광지별 KPI: { 관광지명: { name, kpis, avg, status } }
  function buildPoiSites(rows) {
    const names = [...new Set(rows.map((r) => r.poi))];
    return Object.freeze(Object.fromEntries(names.map((name) => {
      const kpis = rows.filter((r) => r.poi === name).map((r) => {
        const rate = rateOf(r);
        return Object.freeze({ ...r, rate, status: statusOf(rate) });
      });
      const rates = kpis.map((k) => k.rate).filter((r) => r != null);
      const avg = rates.length ? round1(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
      return [name, Object.freeze({ name, kpis, avg, status: statusOf(avg), met: kpis.filter((k) => k.status === 'met').length })];
    })));
  }

  function build(raw) {
    const trendById = raw.trend.reduce((acc, t) => {
      const list = acc[t.kpi_id] || [];
      return { ...acc, [t.kpi_id]: [...list, t].sort((a, b) => a.year - b.year) };
    }, {});

    const kpis = raw.kpi.map((k) => {
      const rate = rateOf(k);
      const trend = trendById[k.kpi_id] || [];
      // 실제 통계는 연도가 빌 수 있다: 값이 있는 연도만으로 직전 값·출발점을 잡는다.
      const known = trend.filter((t) => t.value != null);
      const first = known[0] || null;
      const prevPoint = known.length > 1 ? known[known.length - 2] : null;
      const prev = prevPoint ? prevPoint.value : null;
      const improved = prev == null ? null
        : k.direction === 'down' ? k.actual_2025 < prev : k.actual_2025 > prev;
      const start = first ? first.value : k.actual_2025;
      const span = k.target_2030 - start;
      const roadmap = span === 0 ? 100 : round1(((k.actual_2025 - start) / span) * 100);
      // 개선 지수는 2021년 값이 있을 때만 그린다(기준 연도가 섞이면 비교가 틀어진다).
      const base = trend.length && trend[0].year === 2021 ? trend[0].value : null;
      return Object.freeze({
        ...k, rate, status: statusOf(rate), trend, base, prev, prevYear: prevPoint ? prevPoint.year : null,
        dataYear: k.data_year ?? 2025, isReal: Boolean(k.is_real), improved, roadmap,
        index: trend.map((t) => ({ year: t.year, value: improvementIndex(t.value, base, k.direction) })),
      });
    });

    const domains = DOMAINS.map((d) => {
      const list = kpis.filter((k) => k.domain === d.name);
      const rates = list.map((k) => k.rate).filter((r) => r != null);
      const count = (s) => list.filter((k) => k.status === s).length;
      return Object.freeze({
        ...d, kpis: list,
        avg: rates.length ? round1(rates.reduce((a, b) => a + b, 0) / rates.length) : null,
        met: count('met'), near: count('near'), poor: count('poor'),
        improved: list.filter((k) => k.improved).length,
      });
    });

    const rates = kpis.map((k) => k.rate).filter((r) => r != null);
    const overall = Object.freeze({
      avg: rates.length ? round1(rates.reduce((a, b) => a + b, 0) / rates.length) : null,
      total: kpis.length,
      met: kpis.filter((k) => k.status === 'met').length,
      near: kpis.filter((k) => k.status === 'near').length,
      poor: kpis.filter((k) => k.status === 'poor').length,
      improved: kpis.filter((k) => k.improved).length,
      real: kpis.filter((k) => k.isReal).length,
    });

    const poiSites = buildPoiSites(raw.poiKpi || []);

    const pop = raw.eupmyeon.reduce((s, e) => s + e.population, 0);
    const aged = raw.eupmyeon.reduce((s, e) => s + (e.population * e.aged_pct) / 100, 0);

    return Object.freeze({
      kpis, domains, overall,
      agingRate: pop ? round1((aged / pop) * 100) : null,
      eupmyeon: raw.eupmyeon, tourism: raw.tourism, crops: raw.crops, poiSites,
    });
  }

  window.BK_METRICS = Object.freeze({ THRESHOLD, DOMAINS, build, statusOf });
})();
