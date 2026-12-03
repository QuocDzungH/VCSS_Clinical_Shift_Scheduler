"""Tải icon Lucide (lucide-static, phiên bản cố định) từ jsdelivr và nhúng vào core/icons.js.

Chạy một lần khi build (cần mạng):  python html_redesign/_build/icons.py
Bản xem thử sau đó không cần mạng để hiện icon. Giấy phép Lucide: ISC (ghi ở đầu file sinh ra).
"""
from __future__ import annotations

import json
import re
import sys
import urllib.request
from pathlib import Path

VERSION = "0.469.0"
URL = "https://cdn.jsdelivr.net/npm/lucide-static@{v}/icons/{name}.svg"
OUT = Path(__file__).resolve().parents[1] / "core" / "icons.js"

NAMES = """
calendar-days calendar calendar-check calendar-plus calendar-range calendar-clock calendar-x calendar-fold
inbox list-checks list-todo list list-filter check check-check x circle-check circle-alert triangle-alert info
circle-help clock alarm-clock chevron-left chevron-right chevron-down chevron-up arrow-left arrow-right
arrow-left-right arrow-up-down repeat replace plus minus search filter settings sliders-horizontal wand-sparkles
sparkles save lock lock-open undo-2 download upload file-spreadsheet file-text sheet table layout-grid rows-3
columns-3 user users user-round user-plus user-minus user-x user-check user-cog shield shield-check key-round
database database-backup history rotate-ccw refresh-cw building-2 hospital stethoscope pill heart-pulse phone
phone-call house sun moon hourglass timer gauge chart-line chart-column scale log-out log-in bell bell-dot mail
message-square send eye eye-off pencil square-pen trash-2 ellipsis ellipsis-vertical menu command keyboard layers
workflow route circle circle-dot circle-dashed clipboard-list clipboard-check link external-link smartphone monitor
flag zap map-pin panel-right maximize-2 minimize-2 arrow-up arrow-down folder briefcase-medical badge-check ban
power toggle-left toggle-right notebook-pen coins scale-3d grid-3x3 square-check-big square signpost milestone
""".split()


def main() -> int:
    icons, missing = {}, []
    for name in NAMES:
        try:
            with urllib.request.urlopen(URL.format(v=VERSION, name=name), timeout=20) as r:
                svg = r.read().decode("utf-8")
        except Exception:  # noqa: BLE001 - tên không có trong phiên bản này
            missing.append(name)
            continue
        inner = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)
        inner = re.sub(r"\s+", " ", inner).strip()
        icons[name] = inner
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(f"// Icon Lucide (lucide-static@{VERSION}, giấy phép ISC), tải bằng html_redesign/_build/icons.py. "
                   "Không sửa tay.\nwindow.SC_ICONS = " + json.dumps(icons, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(f"Đã ghi {len(icons)} icon vào {OUT}")
    if missing:
        print("Không có trong phiên bản này:", ", ".join(missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
