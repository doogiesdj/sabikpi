// 부여군 지도 차트: 읍·면 경계(행정동 GeoJSON)와 관광지 좌표(OpenStreetMap)로 그린다.
(function () {
  const { C, fmt } = window.BK_CHARTS;
  const FONT = "'IBM Plex Sans KR', 'BK Dodum', sans-serif";
  const NUM = "'Oswald', 'IBM Plex Sans KR', sans-serif";
  const MAP = 'buyeo';
  const ASPECT = 0.81; // 위도 36° 부근 경도·위도 비율(cos 36°)

  let registered = false;
  function ensureMap() {
    if (registered) return true;
    const geo = window.BK_GEO && window.BK_GEO.eupmyeon;
    if (!geo || !window.echarts) return false;
    window.echarts.registerMap(MAP, geo);
    registered = true;
    return true;
  }

  const tooltip = (formatter) => ({
    trigger: 'item', formatter, backgroundColor: C.forest, borderWidth: 0, padding: [8, 12],
    textStyle: { color: '#FBEFD5', fontFamily: FONT, fontSize: 12.5 },
    extraCssText: 'border-radius:8px;box-shadow:0 10px 24px -10px rgba(11,61,46,.6);',
  });

  // 가장 큰 고리의 면적 가중 중심. 라벨·원을 읍·면 안쪽에 놓기 위해 쓴다.
  function centroid(feature) {
    const polys = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
    const ringArea = (ring) => ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2;
    const outer = polys.map((p) => p[0]).sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0];
    const a = ringArea(outer);
    if (!a) return outer[0];
    const sum = outer.reduce((acc, p, i) => {
      const q = outer[(i + 1) % outer.length]; const f = p[0] * q[1] - q[0] * p[1];
      return [acc[0] + (p[0] + q[0]) * f, acc[1] + (p[1] + q[1]) * f];
    }, [0, 0]);
    return [sum[0] / (6 * a), sum[1] / (6 * a)];
  }

  const geoBase = (extra = {}) => ({
    map: MAP, roam: true, scaleLimit: { min: 1, max: 8 }, aspectScale: ASPECT, layoutCenter: ['50%', '50%'], layoutSize: '96%',
    itemStyle: { areaColor: '#EEF2EC', borderColor: '#FFFFFF', borderWidth: 1.5 },
    emphasis: { disabled: true }, select: { disabled: true },
    label: { show: false }, ...extra,
  });

  function agingMap(rows) {
    if (!ensureMap()) return null;
    const byName = Object.fromEntries(rows.map((r) => [r.name, r]));
    const centers = Object.fromEntries(window.BK_GEO.eupmyeon.features.map((f) => [f.properties.name, centroid(f)]));
    const maxPop = Math.max(...rows.map((r) => r.population));
    const ages = rows.map((r) => r.aged_pct);
    return {
      textStyle: { fontFamily: FONT },
      tooltip: tooltip((p) => {
        const r = byName[p.name]; if (!r) return p.name;
        return `<b>${p.name}</b><br/>인구 ${fmt(r.population)}명<br/>65세 이상 ${fmt(r.aged_pct)}%<br/>전년 대비 인구 ${r.pop_change_pct > 0 ? '+' : ''}${fmt(r.pop_change_pct)}%`;
      }),
      visualMap: { type: 'continuous', seriesIndex: 0, min: Math.floor(Math.min(...ages)), max: Math.ceil(Math.max(...ages)),
        orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 200, calculable: false,
        text: ['고령화율 높음', '낮음'], textStyle: { fontFamily: FONT, color: C.ink2, fontSize: 11.5 },
        formatter: (v) => `${Math.round(v)}%`, inRange: { color: ['#FBE3DA', '#F08A6E', C.vermil, C.crimson] } },
      geo: geoBase({ top: 8, bottom: 48, layoutCenter: undefined, layoutSize: undefined }),
      series: [
        { type: 'map', map: MAP, geoIndex: 0, data: rows.map((r) => ({ name: r.name, value: r.aged_pct })) },
        { type: 'scatter', coordinateSystem: 'geo', z: 3,
          data: rows.filter((r) => centers[r.name]).map((r) => ({ name: r.name, value: [...centers[r.name], r.population] })),
          symbolSize: (v) => 6 + Math.sqrt(v[2] / maxPop) * 34,
          itemStyle: { color: 'rgba(11,61,46,.82)', borderColor: '#fff', borderWidth: 1.5 },
          label: { show: true, position: 'bottom', distance: 3, formatter: (p) => p.name, fontFamily: FONT, fontSize: 11, fontWeight: 600, color: C.ink,
            textBorderColor: 'rgba(255,255,255,.9)', textBorderWidth: 3 },
          labelLayout: { hideOverlap: true } },
      ],
    };
  }

  // 관광지 대부분이 부여읍 시가지에 몰려 있어, 왼쪽은 군 전체, 오른쪽은 부여읍 일대 확대 지도로 나눈다.
  const INSET = Object.freeze({ west: 126.884, east: 126.952, north: 36.316, south: 36.262 });
  const inInset = (p) => p.lon >= INSET.west && p.lon <= INSET.east && p.lat >= INSET.south && p.lat <= INSET.north;

  // 라벨이 겹치는 시가지 관광지는 위치를 지정해 비켜 놓는다.
  const LABEL_POS = Object.freeze({ '정림사지': 'left', '국립부여박물관': 'right', '부여 왕릉원(능산리 고분군)': 'top', '구드래나루': 'left', '부소산성': 'right', '궁남지': 'right', '백제문화단지': 'right' });

  function poiParts(pois, sites = {}) {
    const max = Math.max(...pois.map((p) => p.visitors));
    const top3 = new Set([...pois].sort((a, b) => b.visitors - a.visitors).slice(0, 3).map((p) => p.name));
    const point = (p) => ({ name: p.name, value: [p.lon, p.lat, p.visitors],
      itemStyle: { color: top3.has(p.name) ? C.crimson : C.gold, borderColor: top3.has(p.name) ? '#fff' : C.forest, borderWidth: 1.4 } });
    const label = (extra) => ({ show: true, fontFamily: FONT, color: C.ink, textBorderColor: '#fff', textBorderWidth: 3, ...extra });
    const tip = tooltip((p) => {
      const d = pois.find((x) => x.name === p.name);
      if (!d) return p.name;
      const site = sites[d.name];
      const rate = site && site.avg != null ? `<br/>관광지 KPI 평균 달성률 <b>${fmt(site.avg)}%</b>` : '';
      const hint = site ? '<br/><span style="color:#F8B229">눌러서 지표별 달성률 보기</span>' : '';
      return `<b>${d.name}</b><br/>방문객 ${fmt(d.visitors)}만명${rate}<br/><span style="opacity:.7">위치: ${d.coord_source}</span>${hint}`;
    });
    return { max, top3, point, label, tip, size: (v) => 9 + Math.sqrt(v[2] / max) * 22 };
  }

  // 군 전체: 바깥 관광지는 이름을 달고, 시가지는 점선 상자로 표시한다(오른쪽 카드에서 확대).
  function tourismMap(pois, sites) {
    if (!ensureMap()) return null;
    const { point, label, tip, size } = poiParts(pois, sites);
    const box = [[INSET.west, INSET.north], [INSET.east, INSET.north], [INSET.east, INSET.south], [INSET.west, INSET.south], [INSET.west, INSET.north]];
    return {
      textStyle: { fontFamily: FONT }, tooltip: tip,
      geo: geoBase({ top: 8, bottom: 8, layoutCenter: undefined, layoutSize: undefined, silent: true,
        itemStyle: { areaColor: '#E8EFE6', borderColor: '#FFFFFF', borderWidth: 1.3 },
        label: { show: true, color: 'rgba(11,61,46,.42)', fontFamily: FONT, fontSize: 10.5 } }),
      series: [
        { type: 'lines', coordinateSystem: 'geo', polyline: true, silent: true, z: 2,
          lineStyle: { color: C.crimson, width: 1.6, type: [4, 3] }, data: [{ coords: box }],
          label: { show: false } },
        { type: 'scatter', coordinateSystem: 'geo', z: 3, symbolSize: size, data: pois.map(point),
          label: label({ position: 'right', fontSize: 11.5, formatter: (p) => (inInset(pois.find((x) => x.name === p.name)) ? '' : p.name) }) },
      ],
    };
  }

  // 부여읍 일대 확대: 별도 캔버스라 경계 밖은 잘려 보인다.
  function tourismZoom(pois, sites) {
    if (!ensureMap()) return null;
    const { top3, point, label, tip, size } = poiParts(pois, sites);
    const inside = pois.filter(inInset);
    const lab = (p) => ({ ...point(p), label: label({ position: LABEL_POS[p.name] || 'right',
      fontSize: top3.has(p.name) ? 12.5 : 11.5, fontWeight: top3.has(p.name) ? 700 : 500, color: top3.has(p.name) ? C.ink : C.ink2,
      formatter: `${p.name} {v|${p.visitors}만}`, rich: { v: { fontFamily: NUM, fontSize: 13, color: top3.has(p.name) ? C.crimson : C.ink2 } } }) });
    return {
      textStyle: { fontFamily: FONT }, tooltip: tip,
      geo: geoBase({ top: 4, bottom: 4, left: 4, right: 4, layoutCenter: undefined, layoutSize: undefined, silent: true,
        boundingCoords: [[INSET.west, INSET.north], [INSET.east, INSET.south]],
        itemStyle: { areaColor: '#F1F5EF', borderColor: '#C9D6CB', borderWidth: 2 },
        label: { show: true, color: 'rgba(11,61,46,.3)', fontFamily: FONT, fontSize: 14 } }),
      series: [
        { type: 'effectScatter', coordinateSystem: 'geo', z: 4, symbolSize: (v) => size(v) + 8, rippleEffect: { scale: 2.2, brushType: 'stroke' },
          data: inside.filter((p) => top3.has(p.name)).map(lab) },
        { type: 'scatter', coordinateSystem: 'geo', z: 3, symbolSize: (v) => size(v) + 6,
          data: inside.filter((p) => !top3.has(p.name)).map(lab) },
      ],
    };
  }

  window.BK_MAPS = Object.freeze({ agingMap, tourismMap, tourismZoom, hasGeo: () => Boolean(window.BK_GEO) });
})();
