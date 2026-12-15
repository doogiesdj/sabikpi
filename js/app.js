// 앱 셸: 사이드바 메뉴, 해시 라우팅, 차트 생명주기(생성·크기조정·해제).
(function () {
  const V = window.BK_VIEWS;
  const { fmt } = window.BK_CHARTS;
  const main = document.getElementById('view');
  const nav = document.getElementById('nav');
  const titleEl = document.getElementById('page-title');
  const shell = document.querySelector('.shell');
  const status = (avg) => window.BK_METRICS.statusOf(avg);

  let charts = [];

  function fail(message) {
    main.innerHTML = `<section class="error-box"><h1>대시보드를 열 수 없습니다</h1><p>${V.esc(message)}</p>
      <p>js/data.js 파일이 있는지 확인하고, 없으면 <code>python scripts/build_data.py</code>를 실행한 뒤 새로고침하세요.</p></section>`;
  }

  if (!window.BK_DATA || !window.echarts) {
    fail(!window.echarts ? '차트 라이브러리(vendor/echarts.min.js)를 불러오지 못했습니다.' : '데이터 파일(js/data.js)을 불러오지 못했습니다.');
    return;
  }

  const model = window.BK_METRICS.build(window.BK_DATA);

  // 실제 통계가 일부 들어오면 상단·사이드바 안내 문구를 바꾼다.
  if (model.overall.real > 0) {
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    set('data-chip', `실제 ${model.overall.real}개 · 예시 ${model.overall.total - model.overall.real}개`);
    set('side-badge', '실제·예시 혼합');
    set('side-note', `${model.overall.total}개 지표 중 ${model.overall.real}개는 공개 통계로 확인한 실제 값이고, 나머지와 모든 목표치는 예시 값입니다. 지표 카드의 '실제 연도' 표시와 지표 정의서에서 출처를 확인하세요.`);
  }

  const routes = [
    { hash: '#overview', label: '종합 현황', icon: 'overview', render: () => V.overview(model) },
    ...model.domains.map((d) => ({ hash: `#${d.id}`, label: d.name, icon: d.icon, avg: d.avg, render: () => V.domain(d, model) })),
    { hash: '#catalog', label: '지표 정의서', icon: 'book', render: () => V.catalog(model), after: bindCatalog },
  ];

  nav.innerHTML = routes.map((r, i) => `${i === 1 ? '<p class="nav-group">분야</p>' : ''}${i === routes.length - 1 ? '<p class="nav-group">자료</p>' : ''}
    <a class="nav-item" href="${r.hash}" data-hash="${r.hash}" title="${V.esc(r.label)}" aria-label="${V.esc(r.label)}">${V.icon(r.icon)}<span>${V.esc(r.label)}</span>
    ${r.avg != null ? `<em class="nav-rate ${status(r.avg)}">${fmt(r.avg)}%</em>` : ''}</a>`).join('');

  function disposeCharts() {
    charts.forEach((c) => c.dispose());
    charts = [];
  }

  // ---------- 관광지 KPI 팝업 ----------
  const dialog = document.getElementById('poi-dialog');
  const dialogBody = document.getElementById('poi-dialog-body');

  function openPoi(name) {
    const site = model.poiSites[name];
    if (!site || !dialog) return;
    const geoPoi = window.BK_GEO ? window.BK_GEO.poi.find((p) => p.name === name) : null;
    dialogBody.innerHTML = V.poiDetail(site, geoPoi);
    if (!dialog.open) dialog.showModal();
    dialogBody.querySelector('[data-close]').focus();
  }

  if (dialog) {
    dialog.addEventListener('click', (e) => {
      // 바깥(배경)을 누르거나 닫기 버튼을 누르면 닫는다.
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
  }
  main.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-poi]');
    if (btn) openPoi(btn.dataset.poi);
  });

  const CLICK_HANDLERS = Object.freeze({
    poi: (params) => {
      if (params.componentType === 'series' && /scatter/i.test(params.seriesType)) openPoi(params.name);
    },
  });

  // 지도: 끌어서 이동·두 손가락으로 확대(roam)에 더해, 휴대폰에서 쓰기 쉬운 확대·축소·원래대로 버튼을 단다.
  const ZOOM_STEP = 1.6;
  function addMapControls(el, chart, option) {
    const bar = document.createElement('div');
    bar.className = 'map-ctrl';
    bar.innerHTML = '<button type="button" data-z="in" aria-label="지도 확대">+</button>'
      + '<button type="button" data-z="out" aria-label="지도 축소">−</button>'
      + '<button type="button" data-z="reset" aria-label="지도 원래대로">↺</button>';
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.z === 'reset') { chart.setOption(option, true); return; }
      const geo = chart.getOption().geo[0];
      const { min, max } = geo.scaleLimit || { min: 1, max: 8 };
      const zoom = (geo.zoom || 1) * (btn.dataset.z === 'in' ? ZOOM_STEP : 1 / ZOOM_STEP);
      chart.setOption({ geo: [{ zoom: Math.min(max, Math.max(min, zoom)) }] });
    });
    el.appendChild(bar);
  }

  function mountCharts(options, clicks = {}) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    main.querySelectorAll('[data-chart]').forEach((el) => {
      const option = options[el.dataset.chart];
      if (!option) return;
      const chart = window.echarts.init(el, null, { renderer: 'canvas' });
      chart.setOption(reduce ? { ...option, animation: false } : option);
      const handler = CLICK_HANDLERS[clicks[el.dataset.chart]];
      if (handler) chart.on('click', handler);
      if (option.geo) addMapControls(el, chart, option);
      charts = [...charts, chart];
    });
  }

  function bindCatalog() {
    const body = document.getElementById('cat-body');
    const count = document.getElementById('cat-count');
    const dom = document.getElementById('cat-domain');
    const st = document.getElementById('cat-status');
    const q = document.getElementById('cat-q');
    const apply = () => {
      const needle = q.value.trim().toLowerCase();
      const rows = model.kpis.filter((k) => (!dom.value || k.domain === dom.value) && (!st.value || k.status === st.value)
        && (!needle || [k.name, k.definition, k.rationale, k.source, k.kpi_id].join(' ').toLowerCase().includes(needle)));
      body.innerHTML = rows.length ? V.catalogRows(rows) : '<tr><td colspan="10" class="empty">조건에 맞는 지표가 없습니다. 검색어나 필터를 바꿔 보세요.</td></tr>';
      count.textContent = `${rows.length}개 지표`;
    };
    [dom, st].forEach((el) => el.addEventListener('change', apply));
    q.addEventListener('input', apply);
    apply();
  }

  function render() {
    const route = routes.find((r) => r.hash === location.hash) || routes[0];
    disposeCharts();
    let view;
    try {
      view = route.render();
    } catch (err) {
      fail(err instanceof Error ? err.message : '화면을 그리는 중 알 수 없는 오류가 났습니다.');
      return;
    }
    main.innerHTML = view.html;
    titleEl.textContent = view.title;
    document.title = `${view.title} | 부여군 KPI 대시보드`;
    nav.querySelectorAll('.nav-item').forEach((a) => {
      const isActive = a.dataset.hash === route.hash;
      a.classList.toggle('active', isActive);
      if (isActive) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    mountCharts(view.charts, view.clicks);
    if (route.after) route.after();
    shell.classList.remove('nav-open');
    main.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  document.getElementById('nav-toggle').addEventListener('click', () => shell.classList.toggle('nav-open'));
  document.getElementById('nav-scrim').addEventListener('click', () => shell.classList.remove('nav-open'));
  window.addEventListener('hashchange', () => {
    if (dialog && dialog.open) dialog.close(); // 다른 메뉴로 가면 팝업을 닫는다(글꼴 재렌더 때는 유지)
    render();
  });

  let resizeTimer = null;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => charts.forEach((c) => c.resize()), 120);
  }).observe(main);

  // 먼저 바로 그리고, 웹폰트가 늦게 도착하면 한 번 더 그려 캔버스 글자를 새 글꼴로 맞춘다.
  render();
  if (document.fonts && document.fonts.status !== 'loaded') {
    document.fonts.ready.then(() => render()).catch(() => { /* 대체 글꼴로 이미 그려져 있으므로 무시해도 화면은 유지된다 */ });
  }
})();
