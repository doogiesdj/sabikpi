// 화면(view) 구성: 각 함수는 { title, html, charts } 를 돌려준다. charts 는 app.js 가 마운트한다.
(function () {
  const { fmt, STATUS_LABEL } = window.BK_CHARTS;
  const CH = window.BK_CHARTS;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = Object.freeze({
    overview: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    people: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
    pagoda: '<path d="M3 9h18L12 4z"/><path d="M6 9v3h12V9"/><path d="M8 12v4M16 12v4"/><path d="M5 16h14l-2 2H7z"/><path d="M9 18v3M15 18v3"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5z"/><path d="M12 10c0-3.5 2.5-5.5 6.5-5.5 0 3.5-2.5 5.5-6.5 5.5z"/>',
    bars: '<path d="M4 20h16"/><path d="M6 20v-6M10.5 20V9M15 20v-8M19.5 20V5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
    leaf: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z"/><path d="M5 19l8-8"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/><path d="M9 7h6"/>',
  });
  const icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  // 자료 구분 표시: 실제 통계(연도)인지 예시 값인지 항상 함께 보여준다.
  const dataTag = (k) => (k.isReal
    ? `<span class="src-tag real" title="${esc(k.real_note || '')}">실제 ${esc(k.dataYear)}</span>`
    : '<span class="src-tag mock">예시 값</span>');
  const srcLink = (k) => (k.isReal && /^https:\/\//.test(k.source_url || '')
    ? `<a href="${esc(k.source_url)}" target="_blank" rel="noopener noreferrer">${esc(k.source)}</a>` : esc(k.source));

  const pill = (status) => `<span class="pill ${status}"><i></i>${STATUS_LABEL[status]}</span>`;

  // 차트 카드: 제목은 무엇을 보여주는지, 부제는 읽는 법만 말한다.
  function card(id, span, title, sub, height, body = '') {
    return `<article class="card span-${span}" id="card-${id}">
      <header class="card-h"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</header>
      ${body}<div class="chart" data-chart="${id}" style="height:${height}px"></div></article>`;
  }

  function overview(m) {
    const o = m.overall;
    const sorted = [...m.domains].sort((a, b) => b.avg - a.avg);
    const best = sorted[0]; const worst = sorted[sorted.length - 1];
    const html = `
    <section class="hero">
      <div class="hero-text">
        <p class="hero-meta">충청남도 부여군 2025년 성과 점검</p>
        <h1>부여의 2025년,<br>지표로 읽다</h1>
        <p class="insight">6개 분야 <b>${o.total}</b>개 핵심지표 가운데 <b>${o.met}</b>개가 목표를 넘었고 <b>${o.poor}</b>개는 목표의 95%에 못 미쳤습니다.
        가장 앞선 분야는 <b>${esc(best.name)}</b>(${fmt(best.avg)}%), 가장 뒤처진 분야는 <b>${esc(worst.name)}</b>(${fmt(worst.avg)}%)입니다.</p>
        <dl class="hero-stats">
          <div><dt>${pill('met')}</dt><dd>${o.met}<small>개</small></dd></div>
          <div><dt>${pill('near')}</dt><dd>${o.near}<small>개</small></dd></div>
          <div><dt>${pill('poor')}</dt><dd>${o.poor}<small>개</small></dd></div>
          <div><dt><span class="pill up"><i></i>전년보다 개선</span></dt><dd>${o.improved}<small>개</small></dd></div>
        </dl>
      </div>
      <div class="hero-gauge"><div class="chart" data-chart="gauge" style="height:300px"></div>
        <p class="hero-gauge-note">금색 눈금이 목표 100%입니다</p></div>
    </section>
    <div class="grid">
      ${card('donut', 4, '상태별 지표 분포', '달성 100% 이상, 근접 95% 이상, 미흡 95% 미만', 300)}
      ${card('rose', 8, '30개 지표의 달성률', '막대 길이가 달성률, 금색 점선이 목표 100%', 300)}
      ${card('radar', 5, '분야별 평균 달성률', '바깥으로 갈수록 높음', 360)}
      ${card('stack', 7, '분야별 달성 현황', '분야마다 5개 지표의 상태', 360)}
      ${card('gap', 6, '목표 대비 초과·미달', '달성률에서 100을 뺀 값(%p), 높은 순', 720)}
      ${card('heat', 6, '2021년 대비 개선 지수', '2021년 = 100, 낮을수록 좋은 지표는 뒤집어 계산. 빈 줄은 2021년 실제 값을 아직 못 찾은 지표', 720)}
    </div>`;
    return {
      title: '종합 현황', html,
      charts: {
        gauge: CH.gaugeOverall(o.avg), donut: CH.statusDonut(o), rose: CH.kpiRose(m.kpis), radar: CH.domainRadar(m.domains),
        stack: CH.statusStack(m.domains), gap: CH.gapBars(m.kpis), heat: CH.improvementHeatmap(m.kpis),
      },
    };
  }

  const hasTrend = (k) => k.trend.filter((t) => t.value != null).length > 1;

  function kpiCard(k) {
    const prev = k.prev;
    const delta = prev == null ? null : k.actual_2025 - prev;
    const vsLabel = k.prevYear != null && k.prevYear !== k.dataYear - 1 ? `${k.prevYear}년 대비` : '전년 대비';
    const good = k.improved;
    return `<article class="kpi" id="kpi-${esc(k.kpi_id)}">
      <header><span class="kpi-id">${esc(k.kpi_id)}</span>${dataTag(k)}${pill(k.status)}</header>
      <h4>${esc(k.name)}</h4>
      <p class="kpi-val">${fmt(k.actual_2025, 2)}<small>${esc(k.unit)}</small></p>
      <div class="kpi-main">
        <p class="kpi-delta ${good ? 'good' : 'bad'}">${delta == null ? '' : `${vsLabel}<br><b>${delta > 0 ? '+' : ''}${fmt(delta, 2)}</b> ${good ? '개선' : '후퇴'}`}</p>
        <div class="chart kpi-gauge" data-chart="g-${esc(k.kpi_id)}" style="height:62px"></div>
      </div>
      ${hasTrend(k) ? `<div class="chart kpi-spark" data-chart="s-${esc(k.kpi_id)}" style="height:64px"></div>`
        : '<p class="kpi-notrend">연도별 실제 값은 아직 한 해만 확인했습니다</p>'}
      <dl class="kpi-foot"><div><dt>2025 목표</dt><dd>${fmt(k.target_2025, 2)}</dd></div><div><dt>2030 목표</dt><dd>${fmt(k.target_2030, 2)}</dd></div></dl>
      <p class="kpi-src">${k.direction === 'down' ? '낮을수록 좋은 지표. ' : ''}${k.isReal ? `${esc(k.dataYear)}년 실적, ` : '예시 값, '}출처: ${srcLink(k)}</p>
    </article>`;
  }

  function domainSpecials(d, m) {
    const p1 = m.kpis.find((k) => k.kpi_id === 'P1'); const p5 = m.kpis.find((k) => k.kpi_id === 'P5');
    const festSum = m.tourism.filter((r) => r.event).reduce((s, r) => s + r.visitors, 0);
    const total = m.tourism.reduce((s, r) => s + r.visitors, 0);
    const topCrop = [...m.crops].sort((a, b) => b.sales - a.sales)[0];
    const mostAged = [...m.eupmyeon].sort((a, b) => b.aged_pct - a.aged_pct)[0];
    const topPoi = window.BK_GEO ? [...window.BK_GEO.poi].sort((a, b) => b.visitors - a.visitors)[0] : null;
    const hasGeo = window.BK_MAPS && window.BK_MAPS.hasGeo();
    const specs = {
      pop: [
        ...(hasGeo ? [['emap', 7, `고령화율이 가장 높은 곳은 ${mostAged.name}(${fmt(mostAged.aged_pct)}%)`, '색은 65세 이상 비율, 초록 원 크기는 인구(읍·면 수치는 예시). 경계: 행정동 경계(2026.10)', 500]] : []),
        ['scatter', hasGeo ? 5 : 12, '읍·면 규모와 고령화', '원이 클수록 인구 감소 폭이 큼', 500],
        ['pcompare', 6, `머무는 사람은 등록인구의 ${fmt(p5.actual_2025 * 10000 / p1.actual_2025)}배`, '월평균 생활인구 가운데 등록 주민의 비중', 280],
        ['aging', 6, `주민 100명 중 ${fmt(m.agingRate)}명이 65세 이상`, '사람 하나가 주민 1%', 280],
        ['ebar', 12, '읍·면별 인구', '막대 색이 진할수록 고령화율이 높음(세로축 로그)', 340],
      ],
      tour: [
        ...(hasGeo ? [
          ['tmap', 5, '부여군 주요 관광지', '붉은 점선 상자가 오른쪽 확대 지도 범위. 관광지를 누르면 지표가 열립니다', 460],
          ['tzoom', 7, `부여읍 일대, 가장 많이 찾은 곳은 ${topPoi.name}`, '원 크기는 2025년 방문객(목업), 붉은 원이 상위 3곳. 위치: OpenStreetMap', 460],
        ] : []),
        ['tbars', 8, '월별 관광객과 축제', '진한 막대가 축제가 열린 달', 340],
        ['tpolar', 4, '관광 달력', '12시 방향 1월부터 시계 방향', 340],
        ['fshare', 6, `축제 3개월이 연간 관광객의 ${fmt(festSum / total * 100)}%`, '축제가 열린 달의 비중', 320],
      ],
      agri: [
        ['ctree', 7, `굿뜨래 매출 1위는 ${topCrop.crop}`, '면적이 품목별 매출(억원). 품목 구성은 예시 값', 340],
        ['crose', 5, '상위 6개 품목 비교', '반지름이 매출 규모', 340],
      ],
    };
    const options = {
      pcompare: () => CH.populationCompare(p1.actual_2025, p5.actual_2025 * 10000),
      aging: () => CH.agingPictorial(m.agingRate), scatter: () => CH.eupmyeonScatter(m.eupmyeon), ebar: () => CH.eupmyeonBar(m.eupmyeon),
      tbars: () => CH.tourismBars(m.tourism), tpolar: () => CH.tourismPolar(m.tourism), fshare: () => CH.festivalShare(m.tourism),
      ctree: () => CH.cropsTreemap(m.crops), crose: () => CH.cropsRose(m.crops),
      emap: () => window.BK_MAPS.agingMap(m.eupmyeon), tmap: () => window.BK_MAPS.tourismMap(window.BK_GEO.poi, m.poiSites), tzoom: () => window.BK_MAPS.tourismZoom(window.BK_GEO.poi, m.poiSites),
    };
    const list = specs[d.id] || [];
    const charts = Object.fromEntries(list.map(([id]) => [id, options[id]()]));
    // 지도 위 관광지 점을 누르면 관광지별 KPI 팝업을 연다(app.js 가 연결).
    const clicks = d.id === 'tour' && hasGeo ? { tmap: 'poi', tzoom: 'poi' } : {};
    return { list, charts, clicks };
  }

  function domain(d, m) {
    const sp = domainSpecials(d, m);
    const board = d.id === 'tour' ? poiBoard(m.poiSites) : ''; // 관광지별 KPI 요약판은 지도 바로 아래
    const restSpan = 6;
    const html = `
    <section class="dom-hero">
      <div class="dom-roundel">${icon(d.icon)}</div>
      <div class="dom-text"><p class="dom-tag">${esc(d.tagline)}</p><h1>${esc(d.name)}</h1><p class="insight">${esc(d.desc)}</p></div>
      <div class="dom-score"><span>분야 평균 달성률</span><strong>${fmt(d.avg)}<small>%</small></strong>
        <p>${pill('met')} ${d.met} ${pill('near')} ${d.near} ${pill('poor')} ${d.poor}</p></div>
    </section>
    <div class="kpi-row">${d.kpis.map(kpiCard).join('')}</div>
    <div class="grid">
      ${board && !sp.list.some(([id]) => id === 'tzoom') ? board : ''}
      ${sp.list.map(([id, span, title, sub, h]) => card(id, span, title, sub, h) + (id === 'tzoom' ? board : '')).join('')}
      ${card('rate', restSpan, '지표별 최근 달성률', '점선이 목표 100%. 실제 값은 자료 연도가 지표마다 다름', 300)}
      ${card('index', d.id === 'tour' ? 12 : 6, '2021년 이후 추이', d.id === 'tour' ? '2021년 = 100으로 맞춘 개선 지수. 2021년 실제 값이 없는 지표는 빠짐' : '2021년 = 100으로 맞춘 개선 지수. 2021년 실제 값이 없는 지표는 빠짐', 300)}
      ${card('road', 12, '2030년 목표까지의 진척', '2021년 값에서 2030년 목표까지 간 거리', 280)}
    </div>`;
    const charts = { ...sp.charts, rate: CH.rateBars(d.kpis), index: CH.indexLines(d.kpis), road: CH.roadmapBars(d.kpis) };
    d.kpis.forEach((k) => { charts[`g-${k.kpi_id}`] = CH.miniGauge(k); if (hasTrend(k)) charts[`s-${k.kpi_id}`] = CH.sparkline(k); });
    return { title: d.name, html, charts, clicks: sp.clicks };
  }

  // 관광지별 KPI 요약판: 지도를 쓰지 않고도(키보드 포함) 팝업을 열 수 있는 길.
  function poiBoard(sites) {
    const list = Object.values(sites || {});
    if (!list.length) return '';
    const visitors = (s) => (s.kpis.find((k) => k.kpi_id === 'S1') || {}).actual_2025 || 0;
    const sorted = [...list].sort((a, b) => visitors(b) - visitors(a));
    const best = [...list].sort((a, b) => b.avg - a.avg)[0];
    return `<article class="card span-12" id="card-poi">
      <header class="card-h"><h3>관광지별 KPI, 가장 잘한 곳은 ${esc(best.name)}(${fmt(best.avg)}%)</h3>
        <p>관광지마다 5개 지표의 평균 달성률. 점 하나가 지표 하나이고, 누르면 지표별 달성률이 열립니다</p></header>
      <ul class="poi-board">${sorted.map((st) => `<li><button type="button" class="poi-btn" data-poi="${esc(st.name)}">
        <span class="poi-name">${esc(st.name)}</span>
        <span class="poi-avg ${st.status}">${fmt(st.avg)}<small>%</small></span>
        <span class="poi-dots" aria-label="달성 ${st.met}개, 전체 ${st.kpis.length}개">${st.kpis.map((k) => `<i class="${k.status}" title="${esc(k.name)} ${fmt(k.rate)}%"></i>`).join('')}</span>
        <span class="poi-sub">방문객 ${fmt(visitors(st))}만명 · 달성 ${st.met}/${st.kpis.length}</span>
      </button></li>`).join('')}</ul></article>`;
  }

  // 관광지 KPI 팝업 내용. 막대는 130%까지 그리고 100% 지점에 목표선을 둔다.
  const BAR_MAX = 130;
  function poiDetail(site, geoPoi) {
    const barW = (rate) => Math.max(0, Math.min(rate ?? 0, BAR_MAX)) / BAR_MAX * 100;
    const visitors = site.kpis.find((k) => k.kpi_id === 'S1');
    const rows = site.kpis.map((k) => `<li class="pd-row">
      <div class="pd-name"><span class="kpi-id">${esc(k.kpi_id)}</span><b>${esc(k.name)}</b><small>${esc(k.definition)}</small></div>
      <div class="pd-val"><b>${fmt(k.actual_2025, 1)}</b> ${esc(k.unit)}<small>목표 ${fmt(k.target_2025, 1)}${esc(k.unit)}</small></div>
      <div class="pd-bar" role="img" aria-label="달성률 ${fmt(k.rate)}%"><i class="${k.status}" style="width:${barW(k.rate)}%"></i><em style="left:${100 / BAR_MAX * 100}%"></em></div>
      <div class="pd-rate ${k.status}">${fmt(k.rate)}<small>%</small></div>
    </li>`).join('');
    return `<header class="pd-head">
        <div class="pd-title"><p>관광지 성과지표, 2025년</p><h2 id="pd-title">${esc(site.name)}</h2>
          <p class="pd-meta">${visitors ? `방문객 ${fmt(visitors.actual_2025)}만명` : ''}${geoPoi ? `, 위치 출처 ${esc(geoPoi.coord_source)}` : ''}</p></div>
        <div class="pd-score ${site.status}"><span>평균 달성률</span><strong>${fmt(site.avg)}<small>%</small></strong>${pill(site.status)}</div>
        <button type="button" class="pd-close" data-close aria-label="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </header>
      <ol class="pd-list">${rows}</ol>
      <p class="pd-foot">달성 ${site.met}개, 근접 ${site.kpis.filter((k) => k.status === 'near').length}개, 미흡 ${site.kpis.filter((k) => k.status === 'poor').length}개. 수치는 목업이며, 운영 시 관광지점 입장객 통계와 현장 설문으로 바꿉니다.</p>`;
  }

  function catalog(m) {
    const html = `
    <section class="cat-head"><h1>지표 정의서</h1>
      <p class="insight">${m.kpis.length}개 지표의 정의, 부여군에 맞는 이유, 데이터 출처입니다. 공개 통계로 확인한 ${m.overall.real}개 지표는 실제 값(자료 연도 표시)으로, 나머지는 예시 값으로 채웠습니다. 목표치는 모두 예시입니다.</p></section>
    <div class="cat-tools">
      <label class="field"><span>분야</span><select id="cat-domain"><option value="">전체 분야</option>${m.domains.map((d) => `<option>${esc(d.name)}</option>`).join('')}</select></label>
      <label class="field"><span>상태</span><select id="cat-status"><option value="">전체 상태</option><option value="met">달성</option><option value="near">근접</option><option value="poor">미흡</option></select></label>
      <label class="field grow"><span>검색</span><input id="cat-q" type="search" placeholder="지표 이름, 정의, 출처로 찾기"></label>
      <p class="cat-count" id="cat-count"></p>
    </div>
    <div class="table-wrap"><table class="cat-table"><thead><tr><th>코드</th><th>분야</th><th>지표</th><th class="num">최근 실적</th><th class="num">달성률</th><th>상태</th><th>자료</th><th>정의</th><th>부여군에 맞는 이유</th><th>데이터 출처</th></tr></thead><tbody id="cat-body"></tbody></table></div>`;
    return { title: '지표 정의서', html, charts: {} };
  }

  function catalogRows(kpis) {
    return kpis.map((k) => `<tr><td><span class="kpi-id">${esc(k.kpi_id)}</span></td><td>${esc(k.domain)}</td><td class="strong">${esc(k.name)}</td>
      <td class="num">${fmt(k.actual_2025, 2)} <small>${esc(k.unit)}</small></td><td class="num">${fmt(k.rate)}%</td><td>${pill(k.status)}</td><td>${dataTag(k)}${k.isReal && k.real_note ? `<small class="real-note">${esc(k.real_note)}</small>` : ''}</td>
      <td>${esc(k.definition)}</td><td>${esc(k.rationale)}</td><td class="muted">${srcLink(k)}</td></tr>`).join('');
  }

  window.BK_VIEWS = Object.freeze({ overview, domain, catalog, catalogRows, poiDetail, icon, esc });
})();
