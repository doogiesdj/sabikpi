"""부여군 읍·면 경계와 관광지 좌표를 API로 받아 대시보드용 js/geo.js 를 만든다.

1) 경계: 전국 행정동 경계 GeoJSON(vuski/admdongkor, 통계청 행정동 기준)에서
   부여군(시군구명 '부여군')만 골라 좌표를 5자리로 줄인다.
2) 관광지 좌표: OpenStreetMap Nominatim 검색 API 로 지명마다 좌표를 받는다
   (초당 1회 제한을 지킨다). 찾지 못하면 FALLBACK 좌표를 쓰고 그 사실을 남긴다.

사용: python scripts/build_geo.py <행정동 geojson 경로>
"""
import csv
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JS = ROOT / "js" / "geo.js"
OUT_GEOJSON = ROOT / "data" / "buyeo_eupmyeon.geojson"
OUT_POI = ROOT / "data" / "tour_poi.csv"

NOMINATIM = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "buyeo-kpi-dashboard/1.0 (mock data demo)"

# (이름, 검색어, 2025년 방문객 목업(만명), 개략 좌표 lon, lat)
POIS = [
    ("부소산성", "부소산성 부여", 62, 126.9131, 36.2880),
    ("정림사지", "정림사지", 48, 126.9137, 36.2786),
    ("궁남지", "궁남지", 95, 126.9133, 36.2700),
    ("국립부여박물관", "국립부여박물관", 41, 126.9226, 36.2740),
    ("부여 왕릉원(능산리 고분군)", "부여 능산리 고분군", 27, 126.9426, 36.2776),
    ("백제문화단지", "백제문화단지", 88, 126.8905, 36.3060),
    ("구드래나루", "구드래 나루터 부여", 35, 126.9067, 36.2838),
    ("성흥산성", "성흥산성", 12, 126.8813, 36.2122),
    ("무량사", "무량사 부여", 16, 126.7090, 36.3536),
]


def to_round(coords, nd=5):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], nd), round(coords[1], nd)]
    return [to_round(c, nd) for c in coords]


def build_boundaries(src: Path) -> dict:
    with open(src, encoding="utf-8") as f:
        data = json.load(f)
    feats = []
    for ft in data["features"]:
        p = ft["properties"]
        if p.get("sggnm") != "부여군":
            continue
        name = p["adm_nm"].split()[-1]
        feats.append({
            "type": "Feature",
            "properties": {"name": name, "adm_cd2": p["adm_cd2"]},
            "geometry": {"type": ft["geometry"]["type"], "coordinates": to_round(ft["geometry"]["coordinates"])},
        })
    if not feats:
        raise SystemExit("부여군 경계를 찾지 못했습니다. 입력 파일을 확인하세요.")
    return {"type": "FeatureCollection", "features": sorted(feats, key=lambda f: f["properties"]["adm_cd2"])}


def geocode(query: str) -> tuple[float, float] | None:
    url = NOMINATIM + "?" + urllib.parse.urlencode({"q": query, "format": "json", "limit": 1, "countrycodes": "kr"})
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "ko"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            hits = json.load(resp)
    except OSError as err:
        print(f"  geocode failed for {query}: {err}")
        return None
    if not hits:
        return None
    return round(float(hits[0]["lon"]), 5), round(float(hits[0]["lat"]), 5)


def build_pois() -> list[dict]:
    rows = []
    for name, query, visitors, lon0, lat0 in POIS:
        hit = geocode(query)
        time.sleep(1.1)  # Nominatim 이용 정책: 초당 1회 이하
        # 부여군 범위를 벗어난 결과는 버린다
        ok = hit and 126.6 < hit[0] < 127.1 and 36.1 < hit[1] < 36.45
        lon, lat = hit if ok else (lon0, lat0)
        rows.append({"name": name, "lon": lon, "lat": lat, "visitors": visitors,
                     "coord_source": "OSM Nominatim" if ok else "개략 좌표"})
        print(f"  {name}: {lon}, {lat} ({rows[-1]['coord_source']})")
    return rows


def main(src: str) -> None:
    geo = build_boundaries(Path(src))
    print(f"boundaries: {len(geo['features'])} -> {[f['properties']['name'] for f in geo['features']]}")
    OUT_GEOJSON.write_text(json.dumps(geo, ensure_ascii=False), encoding="utf-8")
    pois = build_pois()
    with open(OUT_POI, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(pois[0].keys()))
        w.writeheader()
        w.writerows(pois)
    OUT_JS.write_text(
        "// 자동 생성 파일: scripts/build_geo.py 로 다시 만든다.\n"
        "// 경계: vuski/admdongkor 행정동 경계(ver20261001), 좌표: OpenStreetMap Nominatim\n"
        f"window.BK_GEO = {json.dumps({'eupmyeon': geo, 'poi': pois}, ensure_ascii=False)};\n",
        encoding="utf-8",
    )
    print(f"wrote {OUT_JS} ({OUT_JS.stat().st_size:,} bytes)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("사용법: python scripts/build_geo.py <행정동 geojson 경로>")
    main(sys.argv[1])
