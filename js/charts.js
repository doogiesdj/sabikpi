// ECharts 옵션 생성기. 각 함수는 데이터만 받아 순수한 옵션 객체를 돌려준다.
(function () {
  const C = Object.freeze({
    forest: '#0B3D2E', pine: '#146B3A', gold: '#F8B229', vermil: '#EA4630', crimson: '#BB2528',
    paper: '#F3F5F0', line: '#DDE5DE', ink: '#0B3D2E', ink2: '#5A7366', mute: '#C9D3CB',
  });
  const STATUS_COLOR = Object.freeze({ met: C.pine, near: C.gold, poor: C.crimson, none: C.mute });
  const STATUS_LABEL = Object.freeze({ met: '달성', near: '근접', poor: '미흡', none: '—' });
  // 검증된 범주형 팔레트(scripts/validate_palette 통과): 지표 5개를 한 차트에 그릴 때만 쓴다.
  const SERIES = Object.freeze(['#EA4630', '#3577C4', '#C7901C', '#14855A', '#9B4DB0']);
  const FONT = "'IBM Plex Sans KR', 'Apple SD Gothic Neo', sans-serif";
  const NUM = "'Oswald', 'IBM Plex Sans KR', sans-serif";

  const fmt = (v, d = 1) => (v == null ? '—' : Number(v).toLocaleString('ko-KR', { maximumFractionDigits: d }));

  const tooltip = (extra = {}) => ({
    backgroundColor: C.forest, borderWidth: 0, padding: [8, 12],
    textStyle: { color: '#FBEFD5', fontFamily: FONT, fontSize: 12.5 },
    extraCssText: 'border-radius:8px;box-shadow:0 10px 24px -10px rgba(11,61,46,.6);',
    ...extra,
  });
  const axisLabel = { color: C.ink2, fontFamily: FONT, fontSize: 11.5 };
  const splitLine = { lineStyle: { color: C.line } };
  const base = (extra) => ({ textStyle: { fontFamily: FONT, color: C.ink }, animationDuration: 900, ...extra });

  function gaugeOverall(avg) {
    const color = STATUS_COLOR[window.BK_METRICS.statusOf(avg)];
    return base({
      series: [{
        type: 'gauge', startAngle: 205, endAngle: -25, min: 80, max: 110, splitNumber: 6, radius: '96%', center: ['50%', '58%'],
        progress: { show: true, width: 16, roundCap: true, itemStyle: { color } },
        axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, 'rgba(251,239,213,.14)']] } },
        axisTick: { show: false }, splitLine: { length: 8, distance: -26, lineStyle: { color: 'rgba(251,239,213,.4)', width: 1.5 } },
        axisLabel: { distance: -14, color: 'rgba(251,239,213,.65)', fontFamily: NUM, fontSize: 11, formatter: (v) => (v % 10 === 0 ? v : '') },
        pointer: { show: false }, anchor: { show: false }, title: { show: true, offsetCenter: [0, '34%'], color: 'rgba(251,239,213,.8)', fontFamily: FONT, fontSize: 13 },
        detail: { valueAnimation: true, offsetCenter: [0, '-2%'], fontFamily: NUM, fontSize: 52, fontWeight: 500, color: '#FBEFD5', formatter: (v) => `${fmt(v)}%` },
        data: [{ value: avg, name: '종합 평균 달성률' }],
        markLine: undefined,
      }, {
        type: 'gauge', startAngle: 205, endAngle: -25, min: 80, max: 110, radius: '96%', center: ['50%', '58%'],
        axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { show: false },
        pointer: { icon: 'rect', width: 3, length: '18%', offsetCenter: [0, '-82%'], itemStyle: { color: C.gold } },
        data: [{ value: 100 }], tooltip: { show: false },
      }],
    });
  }

  function statusDonut(overall) {
    const data = ['met', 'near', 'poor'].map((s) => ({ name: STATUS_LABEL[s], value: overall[s], itemStyle: { color: STATUS_COLOR[s] } }));
    return base({
      tooltip: tooltip({ trigger: 'item', formatter: (p) => `<b>${p.name}</b><br/>${p.value}개 지표 (${p.percent}%)` }),
      title: { text: String(overall.total), subtext: '전체 지표', left: 'center', top: '38%',
        textStyle: { fontFamily: NUM, fontSize: 40, fontWeight: 500, color: C.ink }, subtextStyle: { fontFamily: FONT, color: C.ink2, fontSize: 12 } },
      series: [{ type: 'pie', radius: ['60%', '84%'], center: ['50%', '50%'], padAngle: 2, itemStyle: { borderRadius: 6 },
        label: { show: false }, emphasis: { scale: true, scaleSize: 6 }, data }],
    });
  }

  function kpiRose(kpis) {
    return base({
      tooltip: tooltip({ trigger: 'item', formatter: (p) => { const k = kpis[p.dataIndex]; return `<b>${k.kpi_id} ${k.name}</b><br/>달성률 ${fmt(k.rate)}% · ${STATUS_LABEL[k.status]}<br/>${k.domain}`; } }),
      polar: { radius: ['16%', '84%'] },
      angleAxis: { type: 'category', data: kpis.map((k) => k.kpi_id), startAngle: 90, axisLine: { lineStyle: { color: C.line } }, axisTick: { show: false },
        axisLabel: { ...axisLabel, fontFamily: NUM, fontSize: 10.5, interval: 0 } },
      radiusAxis: { min: 80, max: 110, interval: 10, axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { show: false }, splitLine: { lineStyle: { color: C.line, type: 'dashed' } } },
      series: [{ type: 'bar', coordinateSystem: 'polar', roundCap: true, barWidth: '62%',
        data: kpis.map((k) => ({ value: Math.max(80, Math.min(110, k.rate)), itemStyle: { color: STATUS_COLOR[k.status] } })) },
      { type: 'line', coordinateSystem: 'polar', data: kpis.map(() => 100), symbol: 'none', smooth: false,
        lineStyle: { color: C.gold, width: 2, type: [4, 4] }, tooltip: { show: false }, silent: true }],
    });
  }

  function domainRadar(domains) {
    return base({
      tooltip: tooltip({ trigger: 'item' }),
      legend: { bottom: 0, textStyle: { fontFamily: FONT, color: C.ink2 }, itemWidth: 14, data: ['분야 평균 달성률', '목표 100%'] },
      radar: { center: ['50%', '48%'], radius: '68%', shape: 'polygon', splitNumber: 3,
        indicator: domains.map((d) => ({ name: d.short, min: 85, max: 110 })),
        axisName: { color: C.ink, fontFamily: "'Song Myung', serif", fontSize: 15 },
        splitArea: { areaStyle: { color: ['#FFFFFF', '#F6F8F4'] } }, splitLine: splitLine, axisLine: splitLine },
      series: [{ type: 'radar', symbolSize: 7, data: [
        { name: '분야 평균 달성률', value: domains.map((d) => d.avg), itemStyle: { color: C.vermil }, lineStyle: { width: 2.5 },
          areaStyle: { color: 'rgba(234,70,48,.18)' }, label: { show: true, fontFamily: NUM, color: C.ink, formatter: (p) => fmt(p.value) } },
        { name: '목표 100%', value: domains.map(() => 100), symbol: 'none', lineStyle: { color: C.gold, type: [4, 4], width: 2 }, itemStyle: { color: C.gold } },
      ] }],
    });
  }

  function statusStack(domains) {
    const series = ['met', 'near', 'poor'].map((s) => ({
      name: STATUS_LABEL[s], type: 'bar', stack: 'n', barWidth: 22, data: domains.map((d) => d[s]),
      itemStyle: { color: STATUS_COLOR[s], borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
      label: { show: true, color: s === 'near' ? C.ink : '#fff', fontFamily: NUM, formatter: (p) => (p.value ? p.value : '') },
    }));
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' } }),
      legend: { top: 0, right: 0, textStyle: { fontFamily: FONT, color: C.ink2 }, itemWidth: 12, itemHeight: 12 },
      grid: { left: 4, right: 12, top: 34, bottom: 4, containLabel: true },
      xAxis: { type: 'value', max: 5, interval: 1, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine },
      yAxis: { type: 'category', inverse: true, data: domains.map((d) => d.name), axisLabel: { ...axisLabel, color: C.ink, fontSize: 13 }, axisTick: { show: false }, axisLine: { lineStyle: { color: C.line } } },
      series,
    });
  }

  function gapBars(kpis) {
    const sorted = [...kpis].sort((a, b) => b.rate - a.rate);
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const k = sorted[ps[0].dataIndex]; return `<b>${k.kpi_id} ${k.name}</b><br/>달성률 ${fmt(k.rate)}% (목표 대비 ${k.rate >= 100 ? '+' : ''}${fmt(k.rate - 100)}%p)`; } }),
      grid: { left: 4, right: 40, top: 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', axisLabel: { ...axisLabel, fontFamily: NUM, formatter: (v) => `${v > 0 ? '+' : ''}${v}%p` }, splitLine },
      yAxis: { type: 'category', inverse: true, data: sorted.map((k) => `${k.name}`), axisLabel: { ...axisLabel, color: C.ink, fontSize: 11.5 }, axisTick: { show: false }, axisLine: { show: false } },
      series: [{ type: 'bar', barWidth: 11, data: sorted.map((k) => ({ value: Math.round((k.rate - 100) * 10) / 10,
        itemStyle: { color: STATUS_COLOR[k.status], borderRadius: k.rate >= 100 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })),
        label: { show: true, position: 'right', fontFamily: NUM, fontSize: 11, color: C.ink2, formatter: (p) => `${p.value > 0 ? '+' : ''}${p.value}` },
        markLine: { symbol: 'none', silent: true, lineStyle: { color: C.ink, width: 1.5 }, label: { show: false }, data: [{ xAxis: 0 }] } }],
    });
  }

  function improvementHeatmap(kpis) {
    const years = kpis[0] ? kpis[0].index.map((p) => p.year) : [];
    // 진한 칸(강한 개선·후퇴)에서는 숫자를 흰색으로 바꿔 읽히게 한다.
    const data = kpis.flatMap((k, yi) => k.index.map((p, xi) => ({ p, xi, yi })).filter(({ p }) => p.value != null).map(({ p, xi, yi }) => ({
      value: [xi, yi, p.value],
      label: { color: p.value >= 115 || p.value <= 85 ? '#FFFFFF' : C.ink },
    })));
    return base({
      tooltip: tooltip({ formatter: (p) => { const k = kpis[p.value[1]]; return `<b>${k.name}</b><br/>${years[p.value[0]]}년 개선 지수 ${fmt(p.value[2])}`; } }),
      grid: { left: 4, right: 12, top: 8, bottom: 56, containLabel: true },
      xAxis: { type: 'category', data: years, axisLabel: { ...axisLabel, fontFamily: NUM, fontSize: 12 }, axisTick: { show: false }, axisLine: { show: false }, position: 'top' },
      yAxis: { type: 'category', inverse: true, data: kpis.map((k) => k.name), axisLabel: { ...axisLabel, color: C.ink, fontSize: 11.5 }, axisTick: { show: false }, axisLine: { show: false } },
      visualMap: { type: 'continuous', min: 75, max: 125, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 220,
        text: ['개선', '후퇴'], textStyle: { fontFamily: FONT, color: C.ink2 }, inRange: { color: [C.crimson, '#F4C9B8', '#F7F7F2', '#A9D5B6', C.pine] } },
      series: [{ type: 'heatmap', data, itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
        label: { show: true, fontFamily: NUM, fontSize: 10.5, color: C.ink, formatter: (p) => Math.round(p.value[2]) } }],
    });
  }

  function sparkline(kpi) {
    const pts = kpi.trend.filter((t) => t.value != null).map((t) => [String(t.year), t.value]);
    return base({
      animation: false,
      grid: { left: 2, right: 2, top: 8, bottom: 2 },
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: C.line } }, formatter: (ps) => `${ps[0].axisValue}년<br/><b>${fmt(ps[0].value[1], 2)} ${kpi.unit}</b>` }),
      xAxis: { type: 'category', show: false, boundaryGap: false },
      yAxis: { type: 'value', show: false, scale: true },
      series: [{ type: 'line', data: pts, smooth: false, symbol: 'circle', symbolSize: (v, p) => (p.dataIndex === pts.length - 1 ? 8 : 0),
        lineStyle: { color: C.vermil, width: 2.2 }, itemStyle: { color: C.vermil, borderColor: '#fff', borderWidth: 2 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(234,70,48,.28)' }, { offset: 1, color: 'rgba(234,70,48,0)' }] } } }],
    });
  }

  function rateBars(kpis) {
    // 실제 값이 들어오면 범위를 벗어날 수 있어 축을 넓힌다(기본 80~112%).
    const rates = kpis.map((k) => k.rate).filter((r) => r != null);
    const rateMin = Math.min(80, Math.floor(Math.min(...rates, 80) / 10) * 10);
    const rateMax = Math.max(112, Math.ceil(Math.max(...rates, 100) / 10) * 10 + 2);
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const k = kpis[ps[0].dataIndex]; return `<b>${k.name}</b><br/>실적 ${fmt(k.actual_2025, 2)} / 목표 ${fmt(k.target_2025, 2)} ${k.unit}<br/>달성률 ${fmt(k.rate)}%`; } }),
      grid: { left: 4, right: 52, top: 28, bottom: 8, containLabel: true },
      xAxis: { type: 'value', min: rateMin, max: rateMax, interval: 10, axisLabel: { ...axisLabel, fontFamily: NUM, formatter: '{value}%' }, splitLine },
      yAxis: { type: 'category', inverse: true, data: kpis.map((k) => k.name), axisLabel: { ...axisLabel, color: C.ink, fontSize: 12, width: 150, overflow: 'break' }, axisTick: { show: false }, axisLine: { show: false } },
      series: [{ type: 'bar', barWidth: 18, showBackground: true, backgroundStyle: { color: '#F1F4EF', borderRadius: 9 },
        data: kpis.map((k) => ({ value: k.rate, itemStyle: { color: STATUS_COLOR[k.status], borderRadius: 9 } })),
        label: { show: true, position: 'right', fontFamily: NUM, fontSize: 13, color: C.ink, formatter: (p) => `${fmt(p.value)}%` },
        markLine: { symbol: 'none', silent: true, lineStyle: { color: C.ink, type: [4, 4], width: 1.5 }, label: { formatter: '목표 100%', position: 'start', color: C.ink, fontFamily: FONT }, data: [{ xAxis: 100 }] } }],
    });
  }

  function indexLines(kpis) {
    const years = kpis[0] ? kpis[0].index.map((p) => String(p.year)) : [];
    // 한 지표가 크게 튀면(예: 코로나 이후 축제 회복) 나머지가 눌리므로 로그 축으로 바꾼다.
    const maxIndex = Math.max(...kpis.flatMap((k) => k.index.map((p) => p.value ?? 0)));
    const useLog = maxIndex > 250;
    return base({
      color: SERIES,
      tooltip: tooltip({ trigger: 'axis', valueFormatter: (v) => fmt(v) }),
      legend: { top: 0, left: 0, type: 'scroll', textStyle: { fontFamily: FONT, color: C.ink2, fontSize: 11.5 }, itemWidth: 16, itemHeight: 3, icon: 'rect' },
      grid: { left: 4, right: 44, top: 44, bottom: 4, containLabel: true },
      xAxis: { type: 'category', data: years, boundaryGap: false, axisLabel: { ...axisLabel, fontFamily: NUM }, axisLine: { lineStyle: { color: C.line } }, axisTick: { show: false } },
      yAxis: useLog
        ? { type: 'log', logBase: 2, min: 64, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine }
        : { type: 'value', scale: true, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine },
      series: kpis.map((k) => ({ name: k.name, type: 'line', data: k.index.map((p) => p.value), connectNulls: true, symbol: 'circle', symbolSize: 6, lineStyle: { width: 2.4 },
        endLabel: { show: true, fontFamily: NUM, fontSize: 11, formatter: (p) => fmt(p.value, 0) },
        markLine: k === kpis[0] ? { symbol: 'none', silent: true, lineStyle: { color: C.ink2, type: [3, 4] }, label: { formatter: '2021 = 100', color: C.ink2, fontFamily: FONT, position: 'insideEndBottom' }, data: [{ yAxis: 100 }] } : undefined })),
    });
  }

  function roadmapBars(kpis) {
    const val = (k) => Math.max(0, Math.min(100, k.roadmap));
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const k = kpis[ps[0].dataIndex]; return `<b>${k.name}</b><br/>2021 ${fmt(k.base, 2)} → 2025 ${fmt(k.actual_2025, 2)} → 2030 목표 ${fmt(k.target_2030, 2)} ${k.unit}<br/>진척 ${fmt(k.roadmap)}%`; } }),
      grid: { left: 4, right: 48, top: 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', max: 100, axisLabel: { ...axisLabel, fontFamily: NUM, formatter: '{value}%' }, splitLine },
      yAxis: { type: 'category', inverse: true, data: kpis.map((k) => k.name), axisLabel: { ...axisLabel, color: C.ink, fontSize: 12, width: 150, overflow: 'break' }, axisTick: { show: false }, axisLine: { show: false } },
      series: [{ type: 'pictorialBar', symbol: 'roundRect', symbolRepeat: true, symbolSize: [8, 16], symbolMargin: 2, symbolClip: true,
        data: kpis.map((k) => ({ value: val(k), itemStyle: { color: C.forest } })), z: 3,
        label: { show: true, position: 'right', fontFamily: NUM, fontSize: 12.5, color: C.ink, formatter: (p) => `${fmt(kpis[p.dataIndex].roadmap)}%` } },
      { type: 'pictorialBar', symbol: 'roundRect', symbolRepeat: true, symbolSize: [8, 16], symbolMargin: 2, silent: true, tooltip: { show: false },
        data: kpis.map(() => ({ value: 100, itemStyle: { color: '#E3E9E3' } })), z: 1, barGap: '-100%' }],
    });
  }

  function eupmyeonBar(rows) {
    const sorted = [...rows].sort((a, b) => b.population - a.population);
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const e = sorted[ps[0].dataIndex]; return `<b>${e.name}</b><br/>인구 ${fmt(e.population)}명<br/>65세 이상 ${fmt(e.aged_pct)}%<br/>전년 대비 ${e.pop_change_pct > 0 ? '+' : ''}${fmt(e.pop_change_pct)}%`; } }),
      grid: { left: 4, right: 12, top: 16, bottom: 48, containLabel: true },
      xAxis: { type: 'category', data: sorted.map((e) => e.name), axisLabel: { ...axisLabel, color: C.ink, rotate: 40, interval: 0 }, axisTick: { show: false }, axisLine: { lineStyle: { color: C.line } } },
      yAxis: { type: 'log', logBase: 10, min: 1000, axisLabel: { ...axisLabel, fontFamily: NUM, formatter: (v) => fmt(v, 0) }, splitLine },
      visualMap: { show: true, dimension: 2, min: 28, max: 56, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 180,
        text: ['고령화 높음', '낮음'], textStyle: { fontFamily: FONT, color: C.ink2, fontSize: 11 }, inRange: { color: ['#F6D3C7', C.vermil, C.crimson] }, seriesIndex: 0 },
      series: [{ type: 'bar', barWidth: '62%', data: sorted.map((e) => [e.name, e.population, e.aged_pct]), encode: { x: 0, y: 1 }, itemStyle: { borderRadius: [5, 5, 0, 0] } }],
    });
  }

  function eupmyeonScatter(rows) {
    return base({
      tooltip: tooltip({ formatter: (p) => `<b>${p.data[3]}</b><br/>인구 ${fmt(p.data[0])}명<br/>65세 이상 ${fmt(p.data[1])}%<br/>전년 대비 ${fmt(p.data[2])}%` }),
      grid: { left: 4, right: 20, top: 24, bottom: 8, containLabel: true },
      xAxis: { type: 'log', name: '인구(명, 로그)', nameLocation: 'middle', nameGap: 26, nameTextStyle: { fontFamily: FONT, color: C.ink2 }, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine },
      yAxis: { type: 'value', name: '65세 이상(%)', nameTextStyle: { fontFamily: FONT, color: C.ink2, align: 'left' }, min: 25, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine },
      series: [{ type: 'scatter', data: rows.map((e) => [e.population, e.aged_pct, e.pop_change_pct, e.name]),
        symbolSize: (d) => 10 + Math.abs(d[2]) * 7, itemStyle: { color: 'rgba(187,37,40,.55)', borderColor: C.crimson, borderWidth: 1.5 },
        label: { show: true, position: 'right', formatter: (p) => p.data[3], fontSize: 10.5, color: C.ink2, fontFamily: FONT }, labelLayout: { hideOverlap: true } }],
    });
  }

  function agingPictorial(rate) {
    const filled = Math.round(rate ?? 0);
    const person = 'path://M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 20v-3c0-4 3-7 7-7s7 3 7 7v3z';
    // 10×10 격자에 사람 아이콘 100개를 놓고, 앞에서부터 고령 인구 비율만큼 칠한다.
    const cells = Array.from({ length: 100 }, (_, i) => ({
      value: [i % 10, Math.floor(i / 10)],
      itemStyle: { color: i < filled ? C.vermil : '#DCE3DC' },
    }));
    return base({
      tooltip: tooltip({ formatter: () => `주민 100명 중 65세 이상 <b>${fmt(rate)}</b>명` }),
      grid: { left: 8, right: 8, top: 8, bottom: 8 },
      xAxis: { type: 'value', min: -0.5, max: 9.5, show: false },
      yAxis: { type: 'value', min: -0.5, max: 9.5, inverse: true, show: false },
      series: [{ type: 'scatter', symbol: person, symbolSize: [15, 19], data: cells, animationDelay: (i) => i * 8 }],
    });
  }

  function populationCompare(registered, living) {
    return base({
      tooltip: tooltip({ trigger: 'item', formatter: (p) => `<b>${p.name}</b><br/>${fmt(p.value)}명` }),
      series: [{ type: 'pie', radius: ['0%', '82%'], center: ['50%', '50%'], roseType: false, startAngle: 90,
        label: { show: true, position: 'inside', fontFamily: FONT, color: '#fff', fontSize: 13, formatter: (p) => `${p.name}\n${fmt(p.percent, 0)}%` },
        itemStyle: { borderColor: '#fff', borderWidth: 3 },
        data: [{ name: '등록 주민', value: registered, itemStyle: { color: C.forest } }, { name: '체류 방문자', value: Math.max(0, living - registered), itemStyle: { color: '#3F8A5F' } }] }],
    });
  }

  function tourismBars(rows) {
    const avg = rows.reduce((s, r) => s + r.visitors, 0) / (rows.length || 1);
    return base({
      tooltip: tooltip({ trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const r = rows[ps[0].dataIndex]; return `<b>${r.month}월${r.event ? ` · ${r.event}` : ''}</b><br/>관광객 ${fmt(r.visitors)}만명`; } }),
      grid: { left: 4, right: 12, top: 40, bottom: 4, containLabel: true },
      xAxis: { type: 'category', data: rows.map((r) => `${r.month}월`), axisLabel: { ...axisLabel, color: C.ink }, axisTick: { show: false }, axisLine: { lineStyle: { color: C.line } } },
      yAxis: { type: 'value', name: '만명', nameTextStyle: { fontFamily: FONT, color: C.ink2 }, axisLabel: { ...axisLabel, fontFamily: NUM }, splitLine },
      series: [{ type: 'bar', barWidth: '58%',
        data: rows.map((r) => ({ value: r.visitors, itemStyle: { color: r.event ? C.crimson : 'rgba(234,70,48,.42)', borderRadius: [6, 6, 0, 0] },
          label: r.event ? { show: true, position: 'top', formatter: `${r.event}\n{n|${fmt(r.visitors)}}`, color: C.ink, fontFamily: FONT, fontSize: 11.5, lineHeight: 16, rich: { n: { fontFamily: NUM, fontSize: 13, color: C.crimson } } } : undefined })),
        markLine: { symbol: 'none', silent: true, lineStyle: { color: C.forest, type: [4, 4] }, label: { formatter: `월평균 ${fmt(avg)}만`, fontFamily: FONT, color: C.ink2, position: 'insideEndTop' }, data: [{ yAxis: avg }] } }],
    });
  }

  function tourismPolar(rows) {
    return base({
      tooltip: tooltip({ formatter: (p) => { const r = rows[p.dataIndex]; return `<b>${r.month}월${r.event ? ` · ${r.event}` : ''}</b><br/>${fmt(r.visitors)}만명`; } }),
      polar: { radius: ['22%', '76%'] },
      angleAxis: { type: 'category', data: rows.map((r) => `${r.month}월`), startAngle: 90, axisLine: { lineStyle: { color: C.line } }, axisTick: { show: false }, axisLabel: { ...axisLabel, color: C.ink } },
      radiusAxis: { axisLine: { show: false }, axisTick: { show: false }, axisLabel: { show: false }, splitLine: { lineStyle: { color: C.line, type: 'dashed' } } },
      series: [{ type: 'bar', coordinateSystem: 'polar', roundCap: true, barWidth: '70%',
        data: rows.map((r) => ({ value: r.visitors, itemStyle: { color: r.event ? C.crimson : C.gold } })) }],
    });
  }

  function festivalShare(rows) {
    const fest = rows.filter((r) => r.event);
    const other = rows.filter((r) => !r.event).reduce((s, r) => s + r.visitors, 0);
    const shades = [C.crimson, C.vermil, C.gold];
    return base({
      tooltip: tooltip({ trigger: 'item', formatter: (p) => `<b>${p.name}</b><br/>${fmt(p.value)}만명 (${p.percent}%)` }),
      series: [{ type: 'pie', radius: ['42%', '68%'], center: ['50%', '52%'], padAngle: 2, itemStyle: { borderRadius: 6 }, avoidLabelOverlap: true,
        label: { overflow: 'none', formatter: (p) => `{n|${p.name}}\n{p|${fmt(p.percent, 1)}%}`, rich: { n: { fontFamily: FONT, color: C.ink, fontSize: 12, lineHeight: 18 }, p: { fontFamily: NUM, fontSize: 16, color: C.ink, lineHeight: 22 } } },
        labelLine: { length: 12, length2: 10, lineStyle: { color: C.mute } },
        data: [...fest.map((r, i) => ({ name: r.event, value: r.visitors, itemStyle: { color: shades[i % shades.length] } })),
          { name: '그 밖의 9개월', value: Math.round(other * 10) / 10, itemStyle: { color: '#DCE3DC' } }] }],
    });
  }

  function cropsTreemap(crops) {
    const max = Math.max(...crops.map((c) => c.sales));
    return base({
      tooltip: tooltip({ formatter: (p) => `<b>${p.name}</b><br/>${fmt(p.value)}억원` }),
      series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, width: '100%', height: '100%', top: 0, left: 0,
        itemStyle: { borderColor: '#fff', borderWidth: 3, gapWidth: 3, borderRadius: 8 },
        label: { show: true, position: 'insideTopLeft', padding: [10, 12], color: '#fff', fontFamily: FONT, fontSize: 14, fontWeight: 600, lineHeight: 26,
          formatter: (p) => `${p.name}\n${fmt(p.value)}억원` },
        upperLabel: { show: false },
        data: crops.map((c) => ({ name: c.crop, value: c.sales, itemStyle: { color: c.crop === '기타 품목' ? '#9AAEA2' : `rgba(20,107,58,${0.45 + 0.55 * (c.sales / max)})` } })) }],
    });
  }

  function cropsRose(crops) {
    const top = [...crops].filter((c) => c.crop !== '기타 품목').sort((a, b) => b.sales - a.sales).slice(0, 6);
    const colors = [C.forest, C.pine, '#3B8A5A', '#6AA77E', '#9CC6A8', '#C9E0CF'];
    return base({
      tooltip: tooltip({ trigger: 'item', formatter: (p) => `<b>${p.name}</b><br/>${fmt(p.value)}억원` }),
      series: [{ type: 'pie', roseType: 'radius', radius: ['18%', '82%'], center: ['50%', '52%'], itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { formatter: (p) => `{n|${p.name}}\n{v|${fmt(p.value)}억}`, rich: { n: { fontFamily: FONT, color: C.ink, fontSize: 12, lineHeight: 18 }, v: { fontFamily: NUM, fontSize: 14, color: C.ink2, lineHeight: 20 } } },
        labelLine: { length: 8, length2: 6, lineStyle: { color: C.mute } },
        data: top.map((c, i) => ({ name: c.crop, value: c.sales, itemStyle: { color: colors[i] } })) }],
    });
  }

  function miniGauge(kpi) {
    return base({
      series: [{ type: 'gauge', startAngle: 180, endAngle: 0, min: 80, max: 110, radius: '145%', center: ['50%', '94%'],
        progress: { show: true, width: 9, roundCap: true, itemStyle: { color: STATUS_COLOR[kpi.status] } },
        axisLine: { roundCap: true, lineStyle: { width: 9, color: [[1, '#E7ECE6']] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
        pointer: { show: false }, anchor: { show: false }, title: { show: false },
        detail: { offsetCenter: [0, '-14%'], fontFamily: NUM, fontSize: 17, color: C.ink, formatter: () => `${fmt(kpi.rate)}%` },
        data: [{ value: Math.max(80, Math.min(110, kpi.rate)) }] }],
    });
  }

  window.BK_CHARTS = Object.freeze({
    C, STATUS_COLOR, STATUS_LABEL, fmt,
    gaugeOverall, statusDonut, kpiRose, domainRadar, statusStack, gapBars, improvementHeatmap,
    sparkline, rateBars, indexLines, roadmapBars, miniGauge,
    eupmyeonBar, eupmyeonScatter, agingPictorial, populationCompare,
    tourismBars, tourismPolar, festivalShare, cropsTreemap, cropsRose,
  });
})();
