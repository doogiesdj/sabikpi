"""data/*.csv 를 브라우저용 js/data.js 로 변환한다.

data/kpi_real.csv 에 실제 통계가 있으면 그 지표는 목업 대신 실제 값을 쓴다.
(연도별 값, 출처, 주의사항을 한 줄씩 적는다. 없는 연도는 비워 두면 화면에서 빈칸으로 남는다.)

file:// 로 열어도 동작하도록 fetch 대신 전역 변수(window.BK_DATA)에 담는다.
CSV 를 교체한 뒤 이 스크립트를 다시 실행하면 대시보드에 반영된다.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT = ROOT / "js" / "data.js"

NUMERIC = {
    "kpi.csv": {"actual_2025", "target_2025", "target_2030"},
    "kpi_trend.csv": {"year", "value"},
    "eupmyeon.csv": {"col", "row", "population", "aged_pct", "pop_change_pct"},
    "tourism_monthly.csv": {"month", "visitors"},
    "goodtrae_crops.csv": {"sales"},
    "poi_kpi.csv": {"actual_2025", "target_2025"},
}
KEYS = {
    "kpi.csv": "kpi",
    "kpi_trend.csv": "trend",
    "eupmyeon.csv": "eupmyeon",
    "tourism_monthly.csv": "tourism",
    "goodtrae_crops.csv": "crops",
    "poi_kpi.csv": "poiKpi",
}


def to_number(text: str) -> float | int:
    value = float(text)
    return int(value) if value.is_integer() else value


def load(name: str) -> list[dict]:
    numeric = NUMERIC[name]
    with open(DATA / name, encoding="utf-8") as f:
        return [
            {k: (to_number(v) if k in numeric and v != "" else v) for k, v in row.items()}
            for row in csv.DictReader(f)
        ]


def check_poi_visitors(poi_kpi: list[dict]) -> None:
    """지도(tour_poi.csv)와 팝업(poi_kpi.csv S1)의 방문객 수가 어긋나면 알린다."""
    poi_csv = DATA / "tour_poi.csv"
    if not poi_csv.exists():
        return
    with open(poi_csv, encoding="utf-8") as f:
        on_map = {r["name"]: to_number(r["visitors"]) for r in csv.DictReader(f)}
    in_kpi = {r["poi"]: r["actual_2025"] for r in poi_kpi if r["kpi_id"] == "S1"}
    for name in sorted(set(on_map) | set(in_kpi)):
        if on_map.get(name) != in_kpi.get(name):
            print(f"warning: {name} 방문객이 지도({on_map.get(name)})와 KPI({in_kpi.get(name)})에서 다릅니다")


YEARS = [2021, 2022, 2023, 2024, 2025]


def load_real() -> dict[str, list[dict]]:
    path = DATA / "kpi_real.csv"
    if not path.exists():
        return {}
    out: dict[str, list[dict]] = {}
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["value"].strip() == "":
                continue
            out.setdefault(row["kpi_id"], []).append({**row, "year": int(row["year"]), "value": to_number(row["value"])})
    return out


def scaled(value: float) -> float | int:
    """규모에 맞게 반올림: 100 이상은 정수, 1 이상은 소수 1자리, 그보다 작으면 2자리."""
    digits = 0 if abs(value) >= 100 else 1 if abs(value) >= 1 else 2
    return to_number(f"{value:.{digits}f}")


def apply_real(kpis: list[dict], trend: list[dict], real: dict[str, list[dict]]) -> tuple[list[dict], list[dict]]:
    """실제 값이 있는 지표는 실적·추이를 실제 값으로 바꾸고, 없는 연도는 null 로 둔다(목업과 섞지 않는다)."""
    ids = {k["kpi_id"] for k in kpis}
    unknown = set(real) - ids
    if unknown:
        raise SystemExit(f"kpi_real.csv 에 없는 지표 코드가 있습니다: {sorted(unknown)}")
    new_kpis = []
    for k in kpis:
        rows = sorted(real.get(k["kpi_id"], []), key=lambda r: r["year"])
        if not rows:
            new_kpis.append({**k, "is_real": False, "data_year": 2025})
            continue
        latest = rows[-1]
        # 목표치는 실제 계획값이 없어 예시다. 실제 값 규모에 맞춰 목업의 '목표 ÷ 실적' 비율을 그대로 옮긴다.
        scale = latest["value"] / k["actual_2025"] if k["actual_2025"] else 1
        is_count = k["unit"].startswith("명") and isinstance(latest["value"], int) and abs(latest["value"]) < 100  # 사망자 같은 작은 인원 수는 정수로(출산율 제외)
        targets = {f: round(k[f] * scale) if is_count else scaled(k[f] * scale) for f in ("target_2025", "target_2030")}
        new_kpis.append({**k, **targets, "actual_2025": latest["value"], "is_real": True, "data_year": latest["year"],
                         "source": latest["source_name"] or k["source"], "source_url": latest["source_url"],
                         "real_note": latest["note"]})
    new_trend = [t for t in trend if t["kpi_id"] not in real]
    for kid, rows in real.items():
        by_year = {r["year"]: r["value"] for r in rows}
        new_trend += [{"kpi_id": kid, "year": y, "value": by_year.get(y)} for y in YEARS]
    return new_kpis, new_trend


def main() -> None:
    payload = {KEYS[name]: load(name) for name in KEYS}
    check_poi_visitors(payload["poiKpi"])
    real = load_real()
    payload["kpi"], payload["trend"] = apply_real(payload["kpi"], payload["trend"], real)
    print(f"실제 값 적용: {len(real)}개 지표 ({', '.join(sorted(real)) or '없음'})")
    payload["meta"] = {"isSample": True, "baseYear": 2025, "realCount": len(real)}
    body = json.dumps(payload, ensure_ascii=False, indent=1)
    OUT.write_text(
        "// 자동 생성 파일: scripts/build_data.py 로 다시 만든다. 직접 고치지 않는다.\n"
        f"window.BK_DATA = {body};\n",
        encoding="utf-8",
    )
    print(f"wrote {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
