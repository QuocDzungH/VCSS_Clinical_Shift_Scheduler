"""Xuất dữ liệu cho 4 bản thiết kế lại (html_redesign) bằng chính code của app. Không tự đặt dữ liệu.

Chạy từ thư mục gốc SC-04 (cần các gói trong requirements.txt):
    PowerShell:  $env:PYTHONUTF8=1; .venv\\Scripts\\python html_redesign\\_build\\export_data.py
    Git Bash:    PYTHONUTF8=1 .venv/Scripts/python html_redesign/_build/export_data.py

Các bước:
1. Tạo CSDL tạm, gọi app.domain.ensure_seeded() như lần đầu mở app: tài khoản demo, 8 khoa (15 lịch theo
   chức danh), 3 kỳ Khoa Sản, yêu cầu nghỉ / đổi ca / nguyện vọng mẫu. Mọi mã NV, tên hiển thị, tên khoa,
   kỳ lịch, số giờ đều do app tạo hoặc tính.
2. Đọc lại từng màn bằng các hàm của app (domain, service, views, ui, validator, fairness) và ghi ra
   html_redesign/core/data.js (window.SC04 = {...}).
3. Kỳ Nháp được xếp thêm một lần bằng bộ giải thật (OR-Tools) để bản xem thử hiện kết quả nút
   "Xếp lịch giúp tôi". Các gợi ý người thay (nghỉ đột xuất, nghỉ nhiều ngày, đổi trực, ngày sự kiện,
   CN bị gọi vào) cũng tính sẵn bằng dm.candidates / dm.replan / dm.new_errors.
4. Chép bảng sửa lịch app/grid/roster_grid.js (+ .css) và CSS của app/ui.py sang core/ để dùng y nguyên.
   roster_grid.js chỉ đổi "export default function" thành "window.SC04_MOUNT_GRID = function" (và bỏ từ
   khóa export của các hàm phụ) để chạy được khi mở file trực tiếp, không cần máy chủ.
"""
from __future__ import annotations

import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "html_redesign" / "core"
sys.path.insert(0, str(ROOT))
os.environ["SC04_DB"] = str(Path(tempfile.mkdtemp()) / "sc04_redesign.db")

from app import domain as dm  # noqa: E402
from app import service as svc  # noqa: E402
from app import ui  # noqa: E402
from app.grid import payload_of  # noqa: E402
from app.views import ASSUMED  # noqa: E402
from roster_core import preferences as pf  # noqa: E402
from roster_core.fairness import spread, staff_stats  # noqa: E402
from roster_core.models import INPATIENT, RESERVE, STATUS_TEXT  # noqa: E402
from roster_core.validator import CANH_BAO, LOI, RULES, active_rules, summary  # noqa: E402

T0 = time.time()
dm.ensure_seeded()
T = dm.today()
DEPT = "san"
ADMIN = "admin.demo"
dl = ui.date_label


def log(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


def iso(d):
    return d.isoformat() if d else None


def ddmm(d):
    return f"{d:%d/%m}"


def vio_list(vio, p):
    """Lỗi / cảnh báo dạng có cấu trúc (mã quy tắc, người, ngày) để bản xem thử dựng hàng đợi việc."""
    return [{"rule": v.rule, "sev": "loi" if v.severity == LOI else "cb", "msg": v.message, "staff": v.staff,
             "day": v.day, "date": dl(p.day(v.day)) if v.day is not None and 0 <= v.day < p.n else None} for v in vio]


def changes_out(p, changes, newerr=None):
    """Bảng trước / sau (giống ui.diff_table) dạng dữ liệu."""
    newerr = newerr or set()
    return [{"staff": s, "i": i, "date": f"{dm.wd(p.day(i))} {ddmm(p.day(i))}", "before": b or "", "after": a or "",
             "newerr": (s, i) in newerr} for s, i, b, a in changes]


def cand_out(p, c):
    return {"staff": c.staff, "tier": c.tier, "reserve": bool(c.reserve), "cur": c.current or "",
            "hours": c.hours_after, "nerr": len(c.new_errors), "errs": [v.message for v in c.new_errors][:6],
            "notes": list(c.notes), "change": changes_out(p, [c.change])[0]}


def period_info(p):
    ps = dm.periods(p.dept)
    prev = next((x for x in ps if (p.start - x.end).days == 1), None)
    nxt = next((x for x in ps if (x.start - p.end).days == 1), None)
    return {"id": p.id, "dept": p.dept, "label": p.label, "range": p.range, "start": iso(p.start), "end": iso(p.end),
            "n": p.n, "locked": p.locked, "locked_by": p.locked_by, "locked_at": p.locked_at,
            "solve_sec": round(p.solve_sec, 1) if p.solve_sec else None, "saved_by": p.saved_by, "saved_at": p.saved_at,
            "prev": prev.label if prev else None, "next": nxt.label if nxt else None,
            "has_today": p.has(T), "past": p.end < T, "future": p.start > T}


def checks(p, doc, solve_sec=None):
    """Giống views.render_metrics + render_checks (3 tab) + render_prefs của app."""
    problem, vio = svc.check(doc)
    ok, total, warns = summary(vio, problem.ruleset.data)
    stats = staff_stats(problem, doc.grid)
    lo, hi = problem.hours_range()
    failed = {}
    for v in vio:
        failed.setdefault(v.rule, []).append(v)
    on = active_rules(problem.ruleset.data)
    table = []
    for k, text in RULES.items():
        n, hard = len(failed.get(k, [])), k.startswith("V")
        if hard and k not in on:
            st_, res = "off", "Không áp dụng (khoa tắt)"
        elif n == 0:
            st_, res = "ok", "Đạt"
        else:
            st_, res = ("bad", f"Vi phạm ({n})") if hard else ("warn", f"Cảnh báo ({n})")
        table.append({"k": k, "text": text, "kind": "Bắt buộc" if hard else "Nên có", "state": st_, "result": res, "n": n,
                      "note": "giả định (khoa chưa xác nhận)" if k in ASSUMED else ""})
    hours = [s.hours for s in stats]
    prefs = dm.pref_status(p, doc)
    return {
        "metrics": {"ok": ok, "total": total, "warns": warns, "lo": lo, "hi": hi, "quota": problem.monthly_quota(),
                    "hmin": min(hours) if hours else None, "hmax": max(hours) if hours else None,
                    "solve": round(solve_sec, 1) if solve_sec else None},
        "rules": table,
        "errors": [v.message for v in vio if v.severity == LOI],
        "warnings": [v.message for v in vio if v.severity == CANH_BAO],
        "vio": vio_list(vio, p),
        "stats": [{"code": s.code, "tua": s.group, "coc": s.tier, "D": s.D, "N": s.N, "AD": s.AD, "CN": s.CN,
                   "called": s.cn_called, "leave": s.leave, "sun": s.sundays_worked, "hours": s.hours,
                   "diff": s.hours - s.quota} for s in stats],
        "spread": {"N": spread([s.N for s in stats]) if stats else 0, "CN": spread([s.CN for s in stats]) if stats else 0,
                   "SUN": spread([s.sundays_worked for s in stats]) if stats else 0},
        "log": [{"at": r["at"], "by": r["by"], "staff": r["staff"], "day": f"{r['day'][8:]}/{r['day'][5:7]}",
                 "before": r["before"] or "nghỉ", "after": r["after"] or "nghỉ", "reason": r["reason"] or ""}
                for r in dm.edit_log(p.id)[:300]],
        "prefs": [{"staff": r["staff"], "day": dl(r["day_d"]), "kind": pf.KINDS.get(r["kind"], r["kind"]),
                   "code": r["code"] or "nghỉ", "met": bool(r["met"]), "note": r["note"] or ""}
                  for r in sorted(prefs, key=lambda r: (r["met"], r["day"]))],
    }


def raw_of(doc, p):
    """Lịch dạng thô người × ngày (lịch tháng / tuần / ngày, thẻ ca, dòng thời gian). Lấy thẳng từ doc của app."""
    problem, vio = svc.check(doc)
    rs = svc.rs(doc)
    info = {s.code: s for s in problem.staff}
    err = {}
    for v in vio:
        if v.severity == LOI and v.day is not None:
            err.setdefault(v.staff or "*", {}).setdefault(v.day, []).append(v.message)
    lo, hi = problem.hours_range()
    rows = []
    for r in doc.raw.rows:
        s = info.get(r.code)
        h = sum(rs.hours_of(doc.grid.get((r.code, i))) for i in range(p.n))
        rows.append({"code": r.code, "block": r.block or "", "title": r.title or "", "kind": getattr(s, "kind", ""),
                     "tua": getattr(s, "group", None), "tier": getattr(s, "tier", None), "lead": bool(rs.is_lead(r.code)),
                     "cells": [doc.grid.get((r.code, i)) or "" for i in range(p.n)], "hours": h,
                     "hours_bad": getattr(s, "kind", "") == INPATIENT and not lo <= h <= hi,
                     "err": {str(k): v for k, v in err.get(r.code, {}).items()}})
    adj = dm.adjusted(p.id) if p.locked else set()
    pool = [s.code for s in problem.staff if s.kind in (INPATIENT, RESERVE)]
    return {"days": [{"iso": p.day(i).isoformat(), "label": dl(p.day(i)), "dd": ddmm(p.day(i)), "wd": p.day(i).weekday(),
                      "hol": bool(problem.is_holiday(i)), "ev": bool(problem.event(i)),
                      "need": {"D": problem.need("D", i), "N": problem.need("N", i),
                               "CN": int(rs["coverage"]["CN_per_day"])}} for i in range(p.n)],
            "rows": rows, "pool": pool, "day_err": {str(k): v for k, v in err.get("*", {}).items()},
            "adjusted": [f"{s}|{i}" for s, i in sorted(adj)],
            "called": [f"{s}|{i}" for s, i in sorted(getattr(doc, "called_in", set()))],
            "hours_range": [lo, hi], "quota": problem.monthly_quota(),
            "code_hours": {c: rs.hours_of(c) for c in sorted(rs.valid_codes)}}


# ============================== Chung: tài khoản, khoa, bộ quy tắc ==============================
accounts = [{"user": a["username"], "display": a["display"], "admin": bool(a["is_admin"]), "active": bool(a["active"]),
             "locked": bool(a["locked"])} for a in dm.accounts()]
assigns = [{"user": a["username"], "dept": a["dept"], "role": a["role"], "staff": a["staff"]} for a in dm.assignments()]


def rs_label(r):
    return f"{r['name']} (v{r['version']})" + (" · mẫu" if r["template"] else " · giả lập" if r["simulated"] else "")


depts = []
for d in dm.depts():
    rs, ov = dm.dept_ruleset(d["id"]), dm.dept_overview(d["id"])
    pt = (lambda p: {"label": p.label, "locked": p.locked} if p else None)
    depts.append({"id": d["id"], "label": d["label"], "khoa": d["khoa"], "cd": d["chuc_danh"], "cd_label": d["cd_label"],
                  "rs_id": rs["id"], "rs_name": rs["name"], "rs_version": rs["version"], "rs_label": rs_label(rs),
                  "rs_template": bool(rs["template"]), "rs_unconfirmed": bool(rs["unconfirmed"]),
                  "rs_n_custom": rs["n_custom"], "rs_diff": rs["diff"],
                  "cur": pt(ov["current"]), "next": pt(ov["next"]), "n_periods": ov["periods"],
                  "xep": ov["xep"], "xem": ov["xem"], "pending": ov["pending"],
                  "wait_swaps": len(dm.swaps(d["id"], status="wait_mgr")),
                  "wait_leaves": len(dm.leaves(d["id"], status="pending")),
                  # số trên menu của app (streamlit_app.main): đổi ca chờ duyệt + ca trống do nghỉ ở kỳ đã chốt
                  "n_adj": len(dm.swaps(d["id"], status="wait_mgr")) + sum(len(dm.vacancies(p.id))
                                                                         for p in dm.locked_periods(d["id"])),
                  "n_leave": len(dm.leaves(d["id"], status="pending"))})
rulesets = [{"id": r["id"], "label": rs_label(r), "status": r["status"] or "–", "diff": r["diff"],
             "template": bool(r["template"]), "simulated": bool(r["simulated"]), "file": f"rulesets/{r['id']}.json",
             "used": [d["label"] for d in depts if d["rs_id"] == r["id"]]} for r in svc.rulesets()]
log("tài khoản, khoa:", len(accounts), len(depts))


# ============================== Điều kiện xếp lịch, ngày lễ, sự kiện: mọi lịch ==============================
def rules_of(did):
    info = dm.dept_ruleset(did)
    ps = dm.periods(did)
    nd = dm.next_period_days(did)
    rules = dm.dept_rules(did)
    upd = dm.rule_params_updated(did)
    return {
        "name": info["name"], "version": info["version"], "n_custom": info["n_custom"],
        "updated": {"at": upd["updated"], "by": upd["by"]} if upd else None,
        "params": [{"group": r["group"], "path": r["path"], "label": r["label"], "help": r["help"], "bool": r["type"] is bool,
                    "value": r["value"], "base": r["base"], "changed": r["changed"], "min": r.get("min"),
                    "max": r.get("max")} for r in dm.rule_params(did)],
        "holidays": [{"day": f"{dl(h['day_d'])}/{h['day_d'].year}", "name": h["name"] or ""} for h in dm.dept_holidays(did)],
        "events": [{"day": f"{dl(e['day_d'])}/{e['day_d'].year}", "d": e["d_need"], "n": e["n_need"], "note": e["note"] or "",
                    "past": e["day_d"] < T} for e in dm.event_days(did) if e["day_d"] >= T - dm.timedelta(days=31)],
        "cov": {k: int(v) for k, v in rules["coverage"].items() if k.endswith("per_day")},
        "staff_names": list(dm.staff_names(did)),
        "next_period": [f"{nd[0]:%d/%m/%Y}", f"{nd[-1]:%d/%m/%Y}"],
        "codes": [r.code for r in dm.load_doc(ps[0].id).raw.rows] if ps else [],
        "pref_limit": dm.pref_limit(did),
        "deadline_month": dm.param(did, "ot_ledger.deadline_month"),
        "leave_deadline_day": dm.param(did, "leave_policy.deadline_day"),
    }


dept_rules = {d["id"]: rules_of(d["id"]) for d in depts}
log("điều kiện xếp lịch của", len(dept_rules), "lịch")

# ============================== Khoa Sản · Điều dưỡng: các kỳ ==============================
periods = dm.periods(DEPT)
P = {}
for p in periods:
    doc = dm.load_doc(p.id)
    c = checks(p, doc, p.solve_sec)
    problem, vio = svc.check(doc)
    item = {"info": period_info(p), "checks": c, "raw": raw_of(doc, p)}
    if p.locked:
        item["roster_html"] = ui.roster_html(doc, adjusted=dm.adjusted(p.id), errors=vio)
        item["roster_past"] = ui.roster_html(doc, adjusted=dm.adjusted(p.id), past_before=T)
        item["file"] = svc.download_name(doc)
    else:
        item["grid"] = payload_of(doc, problem, vio)
        item["file"] = "NHAP_" + svc.download_name(doc)
        # Bấm "Xếp lịch giúp tôi": chạy bộ giải thật một lần, như pages_xep.page_edit
        targets = dm.payback_targets(p, doc)
        out = svc.solve_doc(doc, 20, prefs=dm.pref_map(p), targets=targets)
        solved = {"status": out.result.status, "status_text": STATUS_TEXT.get(out.result.status, ""),
                  "ok": out.doc is not None, "wall_time": round(out.result.wall_time, 1),
                  "explanations": out.result.explanations, "payback": targets}
        if out.doc is not None:
            sdoc = out.doc
            sproblem, svio = svc.check(sdoc)
            v_ok, v_total = summary(out.violations, svc.rs(sdoc).data)[:2]
            solved.update(verified=[v_ok, v_total], dirty=len(dm.diff_grid(doc.grid, sdoc.grid)),
                          grid=payload_of(sdoc, sproblem, svio), checks=checks(p, sdoc, out.result.wall_time),
                          raw=raw_of(sdoc, p))
        item["solved"] = solved
    P[p.id] = item
    log("kỳ", p.label, "xong")

draft = next((p for p in periods if not p.locked), None)
locked = [p for p in periods if p.locked]

# ============================== Điều chỉnh sau chốt (kỳ đã chốt chứa hôm nay) ==============================
adj_ps = [p for p in dm.locked_periods(DEPT) if p.end >= T]
ap = next((p for p in adj_ps if p.has(T)), adj_ps[0]) if adj_ps else None
adjust = None
if ap:
    doc = dm.load_doc(ap.id)
    info = dm.staff_info(doc)
    rs = svc.rs(doc)
    lo, hi = svc.check(doc)[0].hours_range()
    g = doc.grid.get

    def staff_label(code):
        s = info.get(code)
        if s is None:
            return code
        return f"{code} · {'cọc ' + str(s.tier) if s.tier else ('dự phòng' if s.kind == 'du_phong' else 'nội trú')}"

    sw = [r for r in dm.swaps(DEPT, status="wait_mgr") if r["period"] == ap.id]
    swaps_out = []
    for r in sw:
        ch = dm.swap_changes(doc, ap, r)
        ne = dm.new_errors(doc, ch)
        fs, ts = info.get(r["from_staff"]), info.get(r["to_staff"])
        swaps_out.append({
            "id": r["id"], "from": r["from_staff"], "to": r["to_staff"], "kind": r["kind"], "give": ddmm(r["give_d"]),
            "give_label": dl(r["give_d"]), "take": ddmm(r["take_d"]) if r["take_d"] else None,
            "reason": r["reason"] or "–", "created": f"{r['created'][8:]}/{r['created'][5:7]}",
            "slip": f"phieu_doi_truc_{r['id']}.xlsx",
            "tier": (f"{r['from_staff']} cọc {fs.tier}, {r['to_staff']} cọc {ts.tier}: "
                     + ("cùng cọc." if fs.tier == ts.tier else "khác cọc.")) if fs and ts and fs.tier and ts.tier else "",
            "changes": changes_out(ap, ch, {(v.staff, v.day) for v in ne}), "n": len(ch),
            "new_errors": [v.message for v in ne]})
    vac_out = []
    for v in dm.vacancies(ap.id):
        d = ap.day(v["day"])
        left = info.get(v["left_staff"])
        cands = dm.candidates(doc, v["day"], v["shift"], exclude={v["left_staff"]}, ref_tier=getattr(left, "tier", None))
        vac_out.append({"id": v["id"], "left": v["left_staff"], "i": v["day"], "date": dl(d), "shift": v["shift"],
                        "tier": getattr(left, "tier", None), "past": d < T, "cands": [cand_out(ap, c) for c in cands]})
    inp = [s.code for s in info.values() if s.kind == INPATIENT]
    future = ui.next_days(ap)
    fut_i = [ap.idx(d) for d in future]
    # Nghỉ đột xuất: với mỗi người nội trú, 3 ca D/N đầu tiên từ hôm nay (mã nghỉ P), máy gợi ý người thay
    off = {}
    for s in inp:
        for i in [i for i in fut_i if g((s, i)) in ("D", "N")][:3]:
            cur = g((s, i))
            pre = [(s, i, cur, "P")]
            cands = dm.candidates(doc, i, cur, pre=pre, exclude={s}, ref_tier=getattr(info.get(s), "tier", None))
            off[f"{s}|{i}"] = {"staff": s, "i": i, "date": dl(ap.day(i)), "shift": cur,
                               "cands": [cand_out(ap, c) for c in cands]}
    log("nghỉ đột xuất: tính sẵn", len(off), "tình huống")
    # Nghỉ nhiều ngày (máy gợi ý người thay): 3 ngày từ ca D/N đầu tiên của mỗi người, mã P
    multi = {}
    for s in inp:
        i0 = next((i for i in fut_i if g((s, i)) in ("D", "N")), None)
        if i0 is None:
            continue
        d0, d1 = ap.day(i0), ap.day(min(i0 + 2, ap.n - 1))
        ch = dm.replan(doc, ap, s, d0, d1, "P")
        ne = dm.new_errors(doc, ch)
        multi[s] = {"staff": s, "d0": dl(d0), "d1": dl(d1), "i0": i0, "i1": ap.idx(d1), "code": "P",
                    "changes": changes_out(ap, ch, {(v.staff, v.day) for v in ne}), "nerr": len(ne),
                    "errs": [v.message for v in ne][:6], "names": sorted({c[0] for c in ch})}
    log("nghỉ nhiều ngày: tính sẵn", len(multi), "người")
    # Đổi trực do người xếp lịch ghi nhận: người A đưa ca đầu tiên từ hôm nay cho người rảnh đầu tiên (không trả ca)
    swap_s = {}
    for sa in inp:
        days_a = [i for i in fut_i if g((sa, i)) in ("D", "N", "CN", "AD")]
        if not days_a:
            continue
        ia = days_a[0]
        free = [x for x in inp if x != sa and g((x, ia)) in (None, "AD")]
        item = {"a": sa, "days": [{"i": i, "date": dl(ap.day(i)), "code": g((sa, i))} for i in days_a],
                "i": ia, "date": dl(ap.day(ia)), "shift": g((sa, ia)),
                "free": [{"code": x, "cur": g((x, ia)) or ""} for x in free]}
        if free:
            sb = free[0]
            r = {"from_staff": sa, "to_staff": sb, "give_d": ap.day(ia), "take_d": None, "kind": "give"}
            ch = dm.swap_changes(doc, ap, r)
            ne = dm.new_errors(doc, ch)
            hrs = []
            for who in (sa, sb):
                mine = [c for c in ch if c[0] == who]
                h0 = dm.hours(doc, who)
                h1 = h0 + sum(rs.hours_of(a) - rs.hours_of(b) for _, _, b, a in mine)
                hrs.append({"who": who, "role": "A · đưa ca" if who == sa else "B · nhận ca", "h0": h0, "h1": h1,
                            "ok": lo <= h1 <= hi})
            item.update(b=sb, changes=changes_out(ap, ch, {(v.staff, v.day) for v in ne}), nerr=len(ne),
                        errs=[v.message for v in ne][:6], hours=hrs)
        swap_s[sa] = item
    log("đổi trực: tính sẵn", len(swap_s), "người")
    gaps = dm.event_gaps(ap, doc)
    gaps_out = [{"i": i, "date": dl(ap.day(i)), "shift": s, "have": h, "need": n,
                 "cands": [cand_out(ap, c) for c in dm.candidates(doc, i, s)]} for i, s, h, n in gaps]
    calls = dm.call_in_options(ap, doc)
    calls_out = []
    for i, s in reversed(calls):
        ne = dm.call_in_preview(doc, s, i)
        calls_out.append({"i": i, "staff": s, "date": dl(ap.day(i)), "nerr": len(ne), "errs": [v.message for v in ne][:6]})
    called = sorted(doc.called_in, key=lambda c: (c[1], c[0]))
    hours_now = {s: dm.hours(doc, s) for s in inp}
    adjust = {
        "period": period_info(ap), "periods": [{"id": p.id, "label": f"{p.label} · {p.range}"} for p in adj_ps],
        "caption": f"Hôm nay {T:%d/%m}. " + (f"Các ngày {ap.start:%d/%m}–{(T - dm.timedelta(days=1)):%d/%m} đã qua, "
                                             "không sửa được. " if T > ap.start else "") + "Mọi thay đổi: xem trước rồi mới áp dụng.",
        "swaps": swaps_out, "vacancies": vac_out, "inpatient": inp, "labels": {c: staff_label(c) for c in info},
        "future": [{"i": ap.idx(d), "date": dl(d)} for d in future],
        "off": off, "multi": multi, "swap": swap_s, "hours_now": hours_now, "hours_range": [lo, hi],
        "gaps": gaps_out, "calls": calls_out,
        "called": [{"i": i, "staff": s, "date": dl(ap.day(i))} for s, i in called],
        "call_counts": dm.call_in_counts(DEPT), "roster_html": P[ap.id]["roster_past"],
        "upcoming_events": [dl(e["day_d"]) for e in dm.event_days(DEPT) if ap.has(e["day_d"]) and e["day_d"] >= T],
        "valid_codes": sorted(rs.valid_codes), "leave_codes": list(dm.LEAVE_CODES),
    }

# ============================== Yêu cầu nghỉ (người xếp lịch duyệt) ==============================
leaves_pending, leaves_done = [], []
for r in dm.leaves(DEPT):
    p = dm.period_of_day(DEPT, r["start_d"])
    aff, aff_html = [], ""
    if p:
        doc = dm.load_doc(p.id)
        days = [d for d in ui.days_between(r["start_d"], r["end_d"]) if p.has(d)]
        aff = [{"date": ddmm(d), "label": dl(d), "code": doc.grid.get((r["staff"], p.idx(d))) or ""} for d in days]
        aff_html = " · ".join(f"{ui.chip(doc.grid.get((r['staff'], p.idx(d))))} {d:%d/%m}" for d in days)
    row = {"id": r["id"], "staff": r["staff"], "code": r["code"], "label": ui.LABEL.get(r["code"], "").lower(),
           "range": dm.leave_range(r), "late": bool(r["late"]), "created": f"{r['created'][8:]}/{r['created'][5:7]}",
           "reason": r["reason"] or "–", "period": {"label": p.label, "locked": p.locked} if p else None,
           "affected": aff, "affected_html": aff_html, "status": r["status"], "decided_by": r["decided_by"] or "",
           "note": r["note"] or ""}
    if r["status"] == "pending":
        row["warnings"] = [w + (" (giả định)" if "Vượt phép" in w or "Thiếu giờ" in w else "") for w in dm.leave_warnings(r)]
        leaves_pending.append(row)
    elif r["status"] in ("approved", "rejected"):
        leaves_done.append(row)


# ============================== Giờ thừa, nghỉ bù ==============================
def ot_table(include_drafts):
    ps, ot = dm.overtime(DEPT, include_drafts=include_drafts)
    cols = [p.label + (" (dự kiến)" if not p.locked else "") for p in ps]
    rows = []
    for s, lst in ot.items():
        by = {r.period.id: r.end for r in lst}
        last = lst[-1]
        rows.append({"staff": s, "start": lst[0].start, "vals": [by.get(p.id) for p in ps],
                     "overdue": f"{last.overdue}h ({last.overdue_year})" if last.overdue else "",
                     "overdue_h": last.overdue or 0, "overdue_year": last.overdue_year,
                     "detail": [{"period": r.period.label + (" (dự kiến)" if r.projected else ""), "start": r.start,
                                 "hours": r.hours, "nb": r.nb, "quota": r.quota, "delta": r.delta, "adjust": r.adjust,
                                 "end": r.end} for r in lst]})
    return {"cols": cols, "rows": rows}


staff_all = [s.code for s in dm.staff_info(dm.load_doc(periods[0].id)).values() if s.kind == INPATIENT]
overtime = {"deadline": dm.param(DEPT, "ot_ledger.deadline_month"), "locked": ot_table(False), "drafts": ot_table(True),
            "openings": [{"staff": r["staff"], "hours": r["hours"], "note": r["note"] or ""} for r in dm.openings(DEPT)],
            "adjustments": [{"id": r["id"], "staff": r["staff"], "period": (dm.period(r["period"]).label
                                                                           if dm.period(r["period"]) else "–"),
                             "hours": r["hours"], "reason": r["reason"], "by": r["by"], "at": r["at"]}
                            for r in dm.adjustments(DEPT)],
            "staff": staff_all, "locked_periods": [p.label for p in locked],
            "payback": {s: h for s, h in (dm.payback_targets(draft) if draft else {}).items()}}

# ============================== Nhân sự (kỳ Nháp mới nhất) ==============================
sp = draft or periods[0]
staff_rows = [{"block": r["block"], "code": r["code"], "title": r["title"], "kind_id": r["kind"],
               "kind": r["kind_label"] + (" · thay Lead được" if r["lead_sub"] else ""), "tua": r["tua"] or "",
               "coc": r["coc"] or "", "account": r["account"], "year": r["start_year"] or ""} for r in dm.staff_rows(sp.id)]
staff = {"period": f"{sp.label} · {sp.range}", "period_label": sp.label, "draft": not sp.locked, "rows": staff_rows,
         "kinds": dict(dm.STAFF_KINDS), "suggest": {k: dm.suggest_code(sp.id, k) for k in dm.STAFF_KINDS},
         "remove_warn": {r["code"]: dm.remove_warnings(sp.id, r["code"]) for r in staff_rows}}
log("nhân sự", len(staff_rows), "dòng")

# ============================== Nhân viên: mọi tài khoản XEM có mã NV ==============================
ST_PILL = {"pending": ("Chờ duyệt", "wait"), "approved": ("Đã duyệt", "ok"), "rejected": ("Từ chối", "no"),
           "withdrawn": ("Đã rút", "draft"), "wait_peer": ("Chờ đồng nghiệp đồng ý", "info"),
           "wait_mgr": ("Chờ người xếp lịch duyệt", "wait")}


def staff_view(dept_id, code):
    """Như pages_xem: lịch của tôi, yêu cầu của tôi, lịch cả khoa, giờ / phép của tôi."""
    out = {"code": code, "dept": dept_id}
    lp = dm.locked_periods(dept_id)
    view_p = dm.default_view_period(dept_id)
    out["view_period"] = view_p.id if view_p else None
    out["notices"] = [{"text": n["text"], "at": f"{n['created'][8:10]}/{n['created'][5:7]} {n['created'][11:]}"}
                      for n in dm.notices(dept_id, code)]
    bal = dm.leave_balance(dept_id, code)
    start = T + dm.timedelta(days=30)
    dl0 = dm.leave_deadline(start, dept_id)
    out["deadline"] = {"for": ddmm(start), "date": f"{dl0:%d/%m/%Y}", "passed": T > dl0}
    out["balance"] = bal
    out["leave_from"] = f"{start:%d/%m/%Y}"
    out["my_leaves"] = [{"id": r["id"], "code": r["code"], "range": dm.leave_range(r), "late": bool(r["late"]),
                         "status": r["status"], "pill": ST_PILL[r["status"]],
                         "created": f"{r['created'][8:]}/{r['created'][5:7]}", "note": r["note"] or "",
                         "pending": r["status"] == "pending"} for r in dm.leaves(dept_id, code)]
    out["periods"] = {}
    out["kpis"] = None
    if view_p:
        vdoc = dm.load_doc(view_p.id)
        rs = svc.rs(vdoc)
        cells = [vdoc.grid.get((code, i)) for i in range(view_p.n)]
        tc = cells[view_p.idx(T)] if view_p.has(T) else None
        nxt = next((i for i in range(view_p.n) if view_p.day(i) > T and cells[i] in dm.WORK), None)
        lo, hi = svc.check(vdoc)[0].hours_range()
        h = sum(rs.hours_of(c) for c in cells)
        out["kpis"] = {
            "today": {"label": dl(T), "in": view_p.has(T), "code": tc or "", "text": ui.LABEL.get(tc, "Nghỉ") if tc else "Nghỉ",
                      "time": ui.TIME.get(tc, ui.LABEL.get(tc, "")) if tc else "", "hours": rs.hours_of(tc) if tc else 0},
            "next": {"date": dl(view_p.day(nxt)), "code": cells[nxt], "label": ui.LABEL.get(cells[nxt], ""),
                     "time": ui.TIME.get(cells[nxt], ""), "start": ui.TIME.get(cells[nxt], "").split("–")[0],
                     "in_days": (view_p.day(nxt) - T).days} if nxt is not None else None,
            "off_left": sum(1 for i in range(view_p.n) if view_p.day(i) >= T and cells[i] not in dm.WORK),
            "end": ddmm(view_p.end), "hours": h, "lo": lo, "hi": hi, "hours_ok": lo <= h <= hi}
        for p in lp:
            d = dm.load_doc(p.id)
            out["periods"][p.id] = {
                "label": f"{p.label} · {p.start:%d/%m} – {p.end:%d/%m}", "plabel": p.label,
                "days": [{"d": dl(p.day(i)), "dd": ddmm(p.day(i)), "iso": p.day(i).isoformat(), "wd": p.day(i).weekday(),
                          "c": d.grid.get((code, i)) or "", "label": ui.LABEL.get(d.grid.get((code, i)), "Nghỉ"),
                          "time": ui.TIME.get(d.grid.get((code, i)), ""), "past": p.day(i) < T, "today": p.day(i) == T,
                          "adj": (code, i) in dm.adjusted(p.id), "called": (code, i) in d.called_in}
                         for i in range(p.n)]}
    rows = []
    for k in range(14):
        day = T + dm.timedelta(days=k)
        pp = dm.period_of_day(dept_id, day)
        if pp is None or not pp.locked:
            continue
        dd = dm.load_doc(pp.id)
        i = pp.idx(day)
        c = dd.grid.get((code, i))
        if not c:
            continue
        mates = [s for (s, j), v in sorted(dd.grid.items()) if j == i and v == c and s != code] if c in ("D", "N") else []
        note = ""
        if (code, i) in dm.adjusted(pp.id):
            lg = next((r for r in dm.edit_log(pp.id) if r["staff"] == code and r["day"] == day.isoformat()), None)
            note = f"{lg['before'] or 'nghỉ'} → {lg['after'] or 'nghỉ'}" if lg else "đổi sau chốt"
        rows.append({"day": dl(day), "iso": day.isoformat(), "in": k, "code": c, "label": ui.LABEL.get(c, ""),
                     "time": ui.TIME.get(c, ui.LABEL.get(c, "")), "mates": mates, "adj": note})
    out["upcoming"] = rows
    _, ot = dm.overtime(dept_id)
    vals = ot.get(code, [])
    row = next((r for r in vals if view_p and r.period.id == view_p.id), None)
    out["ot_line"] = {"start": row.start, "end": row.end} if row else None
    out["called"] = [dl(view_p.day(i)) for s, i in sorted(dm.load_doc(view_p.id).called_in) if s == code] if view_p else []
    shifts = dm.my_shifts(dept_id, code)
    out["gives"] = []
    for p0, i0, give, cgive in shifts:
        d0 = dm.load_doc(p0.id)
        inf = dm.staff_info(d0)
        mytier = getattr(inf.get(code), "tier", None)
        peers = [s.code for s in inf.values() if s.kind == INPATIENT and s.code != code]
        free = lambda s, _d0=d0, _i0=i0: _d0.grid.get((s, _i0)) in (None, "AD")  # noqa: E731
        peers.sort(key=lambda s: (not free(s), getattr(inf.get(s), "tier", 9) != mytier, s))
        # thứ tự đồng nghiệp như pages_xem (rảnh trước, cùng cọc trước); ca nhận lại tính ở trình duyệt từ P[kỳ].raw
        prs = [{"code": s, "tier": getattr(inf.get(s), "tier", None), "cur": d0.grid.get((s, i0)) or "", "free": free(s)}
               for s in peers]
        out["gives"].append({"date": dl(give), "iso": give.isoformat(), "code": cgive, "pid": p0.id, "i": i0,
                             "period": p0.label, "peers": prs})
    out["my_swaps"] = []
    for r in dm.swaps(dept_id, from_staff=code):
        what = (f"Đổi {r['give_d']:%d/%m} ⇄ {r['take_d']:%d/%m} với {r['to_staff']}" if r["take_d"]
                else f"Đổi ca {r['give_d']:%d/%m} với {r['to_staff']} ({r['to_staff']} trực thay, không trả ca)")
        step = {"wait_peer": f"Bước 1/2: chờ {r['to_staff']} đồng ý", "wait_mgr": "Bước 2/2: chờ người xếp lịch duyệt"}
        out["my_swaps"].append({"id": r["id"], "what": what, "to": r["to_staff"], "status": r["status"],
                                "pill": ST_PILL[r["status"]], "step": step.get(r["status"], ""),
                                "open": r["status"] in ("wait_peer", "wait_mgr"), "approved": r["status"] == "approved",
                                "slip": f"phieu_doi_truc_{r['id']}.xlsx"})
    out["asks"] = []
    for r in dm.swaps(dept_id, to_staff=code, status="wait_peer"):
        p = dm.period(r["period"])
        d = dm.load_doc(p.id)
        ch = [c for c in dm.swap_changes(d, p, r) if c[0] == code]
        rs2 = svc.rs(d)
        h_now = dm.hours(d, code)
        h_after = h_now + sum(rs2.hours_of(a) - rs2.hours_of(b) for _, _, b, a in ch)
        lo2, hi2 = svc.check(d)[0].hours_range()
        out["asks"].append({"id": r["id"], "from": r["from_staff"], "what": "đổi ca" if r["kind"] == "swap" else "nhận ca",
                            "changes": changes_out(p, ch), "reason": r["reason"] or "–", "h_now": h_now, "h_after": h_after,
                            "ok": lo2 <= h_after <= hi2, "lo": lo2, "hi": hi2,
                            "created": f"{r['created'][8:]}/{r['created'][5:7]}"})
    fut = sorted((p for p in dm.periods(dept_id) if p.end > T), key=lambda p: p.start)
    out["pref_periods"] = []
    for p in fut:
        mine = dm.prefs(dept_id, code, p)
        pdoc = dm.load_doc(p.id) if p.locked else None
        out["pref_periods"].append({
            "id": p.id, "label": f"{p.label} · {p.start:%d/%m} – {p.end:%d/%m}", "plabel": p.label, "locked": p.locked,
            "days": [dl(d) for d in ui.days_between(max(p.start, T + dm.timedelta(days=1)), p.end)] if not p.locked else [],
            "mine": [{"id": r["id"], "day": dl(r["day_d"]), "kind": pf.KINDS.get(r["kind"], r["kind"]), "note": r["note"] or "",
                      "got": (pdoc.grid.get((code, p.idx(r["day_d"]))) or "") if pdoc else None,
                      "met": pf.met(r["kind"], pdoc.grid.get((code, p.idx(r["day_d"])))) if pdoc else None} for r in mine]})
    first_draft = next((i for i, p in enumerate(fut) if not p.locked), 0)
    out["pref_pick"] = first_draft
    out["pref_limit"] = dm.pref_limit(dept_id)
    calls = dm.call_in_counts(dept_id, T.year).get(code, 0)
    last = vals[-1] if vals else None
    out["hours"] = {
        "balance": last.end if last else None, "balance_period": last.period.label if last else None,
        "calls": calls, "year": T.year, "overdue": last.overdue if last and last.overdue else 0,
        "overdue_year": last.overdue_year if last else None,
        "rows": [{"period": r.period.label, "start": r.start, "hours": r.hours, "nb": r.nb, "quota": r.quota,
                  "delta": r.delta, "adjust": r.adjust, "end": r.end} for r in vals]}
    return out


staff_views = {}
for a in assigns:
    if a["role"] == dm.XEM and a["staff"]:
        staff_views[f"{a['user']}|{a['dept']}"] = staff_view(a["dept"], a["staff"])
log("màn nhân viên:", ", ".join(staff_views))


# ============================== Hôm nay ai trực (lịch có kỳ chứa hôm nay) ==============================
def today_duty(did):
    tp = dm.period_of_day(did, T)
    if tp is None:
        return None
    tdoc = dm.load_doc(tp.id)
    tinfo = dm.staff_info(tdoc)
    ti = tp.idx(T)
    rs = svc.rs(tdoc)
    who = lambda c: [{"code": s.code, "lead": bool(rs.is_lead(s.code)), "tier": s.tier}  # noqa: E731
                     for s in tinfo.values() if tdoc.grid.get((s.code, ti)) == c]
    tprob = svc.check(tdoc)[0]
    off = [s.code for s in tinfo.values() if s.kind == INPATIENT and not tdoc.grid.get((s.code, ti))]
    leave = [{"code": s.code, "c": tdoc.grid.get((s.code, ti))} for s in tinfo.values()
             if tdoc.grid.get((s.code, ti)) in dm.LEAVE_CODES]
    return {"period": tp.label, "locked": tp.locked, "date": dl(T), "D": who("D"), "N": who("N"), "CN": who("CN"),
            "AD": [x["code"] for x in who("AD")], "off": off, "leave": leave,
            "need": {"D": tprob.need("D", ti), "N": tprob.need("N", ti), "CN": int(rs["coverage"]["CN_per_day"])}}


duty = {d["id"]: today_duty(d["id"]) for d in depts}

# ============================== Quản trị: sao lưu ==============================
try:
    rel_db = dm.store.DEFAULT_DB.relative_to(ROOT).as_posix()
except ValueError:
    rel_db = "data/local/sc04.db"
data_page = {"db": rel_db, "backup_dir": (Path(rel_db).parent / "backups").as_posix(), "keep": dm.store.BACKUP_KEEP,
             "auto": [{"name": f["name"], "at": f"{f['at']:%d/%m/%Y %H:%M}", "kb": f["size"] // 1024}
                      for f in dm.auto_backups(ADMIN)], "reset_word": "DAT LAI"}

out = {
    "generated": f"{T:%d/%m/%Y}", "today": T.isoformat(), "today_label": dl(T), "year": T.year,
    "demo_password": dm.DEMO_PASSWORD, "demo_scheduler": dm.DEMO_SCHEDULER, "demo_staff": [list(x) for x in dm.DEMO_STAFF],
    "max_fails": dm.MAX_FAILS, "lock_minutes": dm.LOCK_MINUTES, "min_password": dm.MIN_PASSWORD,
    "session_hours": dm.SESSION_HOURS,
    "accounts": accounts, "assigns": assigns, "depts": depts, "rulesets": rulesets,
    "role_label": {dm.XEP: "Xếp lịch", dm.XEM: "Xem"}, "roles": list(dm.ROLES), "XEP": dm.XEP, "XEM": dm.XEM,
    "chuc_danh": dm.CHUC_DANH,
    "shift_bg": ui.SHIFT_BG, "other_bg": ui.OTHER_BG, "sun_bg": ui.SUN_BG, "hol_bg": ui.HOL_BG,
    "leave_codes": list(dm.LEAVE_CODES), "work_codes": list(dm.WORK), "label": ui.LABEL, "time": ui.TIME,
    "pref_kinds": pf.KINDS, "rules_text": RULES, "assumed": sorted(ASSUMED),
    "dept": DEPT, "periods": [period_info(p) for p in periods], "P": P,
    "draft_id": draft.id if draft else None, "dept_rules": dept_rules,
    "adjust": adjust, "leaves_pending": leaves_pending, "leaves_done": leaves_done,
    "overtime": overtime, "staff": staff, "staff_views": staff_views, "duty": duty, "data_page": data_page,
}
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "data.js").write_text(
    "// Sinh tự động từ code của app bằng html_redesign/_build/export_data.py. Không sửa tay.\n"
    "window.SC04 = " + json.dumps(out, ensure_ascii=False, default=str) + ";\n", encoding="utf-8")

# Bảng sửa lịch dùng y nguyên code của app: bỏ "export" để chạy được cả khi mở file trực tiếp (không cần máy chủ)
js = (ROOT / "app" / "grid" / "roster_grid.js").read_text(encoding="utf-8")
js = re.sub(r"^export default function", "window.SC04_MOUNT_GRID = function", js, flags=re.M)
js = re.sub(r"^export function", "function", js, flags=re.M)
(OUT / "roster_grid.js").write_text("// Chép từ app/grid/roster_grid.js (chỉ bỏ từ khóa export). Không sửa tay.\n" + js,
                                    encoding="utf-8")
(OUT / "roster_grid.css").write_text((ROOT / "app" / "grid" / "roster_grid.css").read_text(encoding="utf-8"),
                                     encoding="utf-8")
css = ui.CSS.replace("<style>", "").replace("</style>", "").strip()
(OUT / "app-ui.css").write_text("/* Chép từ CSS của app/ui.py (bảng lịch đã chốt, lịch tháng, nhãn). Không sửa tay. */\n"
                                + css + "\n", encoding="utf-8")
log("Đã ghi", OUT / "data.js", f"{(OUT / 'data.js').stat().st_size // 1024} KB")
