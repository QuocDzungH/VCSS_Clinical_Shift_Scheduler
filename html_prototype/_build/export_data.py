"""Xuất dữ liệu cho bản xem thử HTML bằng chính code của app (không tự đặt dữ liệu).

Chạy:  python html_prototype/_build/export_data.py      (cần các gói trong requirements.txt)

Các bước:
1. Tạo CSDL tạm, gọi app.domain.ensure_seeded() như lần đầu mở app (tài khoản demo, 15 lịch, 3 kỳ Khoa Sản,
   yêu cầu nghỉ / đổi ca / nguyện vọng mẫu). Mọi mã NV, tên hiển thị, kỳ lịch đều do app tạo.
2. Đọc lại từng màn bằng các hàm của app (domain, service, views, ui) và ghi ra shared/sc04-data.js.
3. Chép bảng sửa lịch app/grid/roster_grid.js (+ .css) và CSS của app/ui.py sang shared/ để dùng y nguyên.
Kỳ Nháp được xếp thêm một lần bằng bộ giải thật để mô phỏng nút "Xếp lịch giúp tôi".
"""
from __future__ import annotations

import json
import os
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "html_prototype" / "shared"
sys.path.insert(0, str(ROOT))
os.environ["SC04_DB"] = str(Path(tempfile.mkdtemp()) / "sc04_prototype.db")

from app import domain as dm  # noqa: E402
from app import service as svc  # noqa: E402
from app import ui  # noqa: E402
from app.grid import payload_of  # noqa: E402
from app.views import ASSUMED  # noqa: E402
from roster_core import preferences as pf  # noqa: E402
from roster_core.fairness import spread, staff_stats  # noqa: E402
from roster_core.models import INPATIENT, STATUS_TEXT  # noqa: E402
from roster_core.validator import CANH_BAO, LOI, RULES, active_rules, summary  # noqa: E402

dm.ensure_seeded()
T = dm.today()
DEPT = "san"
dl = ui.date_label


def iso(d):
    return d.isoformat() if d else None


def period_info(p):
    ps = dm.periods(p.dept)
    prev = next((x for x in ps if (p.start - x.end).days == 1), None)
    nxt = next((x for x in ps if (x.start - p.end).days == 1), None)
    return {"id": p.id, "label": p.label, "range": p.range, "start": iso(p.start), "end": iso(p.end), "n": p.n,
            "locked": p.locked, "locked_by": p.locked_by, "locked_at": p.locked_at,
            "solve_sec": round(p.solve_sec, 1) if p.solve_sec else None,
            "prev": prev.label if prev else None, "next": nxt.label if nxt else None}


def checks(p, doc, solve_sec=None):
    """Giống views.render_metrics + render_checks + render_prefs."""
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
        table.append({"k": k, "text": text, "kind": "Bắt buộc" if hard else "Nên có", "state": st_, "result": res,
                      "note": "giả định (khoa chưa xác nhận)" if k in ASSUMED else ""})
    hours = [s.hours for s in stats]
    prefs = dm.pref_status(p, doc)
    return {
        "metrics": {"ok": ok, "total": total, "warns": warns, "lo": lo, "hi": hi,
                    "hmin": min(hours) if hours else None, "hmax": max(hours) if hours else None,
                    "solve": round(solve_sec, 1) if solve_sec else None},
        "rules": table,
        "errors": [v.message for v in vio if v.severity == LOI],
        "warnings": [v.message for v in vio if v.severity == CANH_BAO],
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
        "violations": vio,
    }


def strip(c):
    c = dict(c)
    c.pop("violations", None)
    return c


# ---------------- Chung: tài khoản, khoa, bộ quy tắc ----------------
accounts = [{"user": a["username"], "display": a["display"], "admin": bool(a["is_admin"]), "active": bool(a["active"]),
             "locked": bool(a["locked"])} for a in dm.accounts()]
assigns = [{"user": a["username"], "dept": a["dept"], "role": a["role"], "staff": a["staff"]} for a in dm.assignments()]
depts = []
for d in dm.depts():
    rs, ov = dm.dept_ruleset(d["id"]), dm.dept_overview(d["id"])
    pt = (lambda p: f"{p.label} · {'Đã chốt' if p.locked else 'Nháp'}" if p else "Chưa có")
    depts.append({"id": d["id"], "label": d["label"], "khoa": d["khoa"], "cd": d["chuc_danh"], "cd_label": d["cd_label"],
                  "rs_name": rs["name"], "rs_version": rs["version"], "rs_template": bool(rs["template"]),
                  "rs_unconfirmed": bool(rs["unconfirmed"]), "rs_n_custom": rs["n_custom"], "rs_diff": rs["diff"],
                  "rs_id": rs["id"], "cur": pt(ov["current"]), "next": pt(ov["next"]), "xep": ov["xep"], "xem": ov["xem"],
                  "pending": ov["pending"],
                  "wait_swaps": len(dm.swaps(d["id"], status="wait_mgr")),
                  "wait_leaves": len(dm.leaves(d["id"], status="pending")),
                  "has_periods": bool(dm.periods(d["id"])),
                  "cur_period": (lambda p: {"label": p.label, "locked": p.locked} if p else None)(dm.period_of_day(d["id"], T))})


def rs_label(r):
    return f"{r['name']} (v{r['version']})" + (" · mẫu" if r["template"] else " · giả lập" if r["simulated"] else "")


rulesets = [{"id": r["id"], "label": rs_label(r), "status": r["status"] or "–", "diff": r["diff"],
             "template": bool(r["template"]), "used": [d["label"] for d in depts if d["rs_id"] == r["id"]]}
            for r in svc.rulesets()]

# ---------------- Khoa Sản · Điều dưỡng: các kỳ ----------------
periods = dm.periods(DEPT)
P = {}
for p in periods:
    doc = dm.load_doc(p.id)
    c = checks(p, doc, p.solve_sec)
    problem, vio = svc.check(doc)
    item = {"info": period_info(p), "checks": strip(c)}
    if p.locked:
        item["roster_html"] = ui.roster_html(doc, adjusted=dm.adjusted(p.id), errors=vio)
        item["roster_past"] = ui.roster_html(doc, adjusted=dm.adjusted(p.id), past_before=T)
        item["file"] = svc.download_name(doc)
    else:
        item["grid"] = payload_of(doc, problem, vio)
        item["file"] = "NHAP_" + svc.download_name(doc)
        # Bấm "Xếp lịch giúp tôi": chạy bộ giải thật một lần
        targets = dm.payback_targets(p, doc)
        out = svc.solve_doc(doc, 20, prefs=dm.pref_map(p), targets=targets)
        from roster_core.validator import summary as vsum
        solved = {"status": out.result.status, "status_text": STATUS_TEXT.get(out.result.status, ""),
                  "ok": out.doc is not None, "wall_time": round(out.result.wall_time, 1),
                  "explanations": out.result.explanations, "payback": targets}
        if out.doc is not None:
            sdoc = out.doc
            sproblem, svio = svc.check(sdoc)
            v_ok, v_total = vsum(out.violations, svc.rs(sdoc).data)[:2]
            solved.update(verified=[v_ok, v_total], dirty=len(dm.diff_grid(doc.grid, sdoc.grid)),
                          grid=payload_of(sdoc, sproblem, svio), checks=strip(checks(p, sdoc, out.result.wall_time)))
        item["solved"] = solved
    P[p.id] = item
    print("kỳ", p.label, "xong")

draft = next((p for p in periods if not p.locked), None)
locked = [p for p in periods if p.locked]

# ---------------- Điều chỉnh sau chốt (kỳ đã chốt chứa hôm nay) ----------------
adj_ps = [p for p in dm.locked_periods(DEPT) if p.end >= T]
ap = next((p for p in adj_ps if p.has(T)), adj_ps[0]) if adj_ps else None
adjust = None
if ap:
    doc = dm.load_doc(ap.id)
    info = dm.staff_info(doc)
    sw = [r for r in dm.swaps(DEPT, status="wait_mgr") if r["period"] == ap.id]
    swaps_out = []
    for r in sw:
        ch = dm.swap_changes(doc, ap, r)
        ne = dm.new_errors(doc, ch)
        fs, ts = info.get(r["from_staff"]), info.get(r["to_staff"])
        swaps_out.append({
            "id": r["id"], "from": r["from_staff"], "to": r["to_staff"], "give": f"{r['give_d']:%d/%m}",
            "take": f"{r['take_d']:%d/%m}" if r["take_d"] else None, "reason": r["reason"] or "–",
            "created": f"{r['created'][8:]}/{r['created'][5:7]}",
            "tier": (f"{r['from_staff']} cọc {fs.tier}, {r['to_staff']} cọc {ts.tier}: "
                     + ("cùng cọc." if fs.tier == ts.tier else "khác cọc.")) if fs and ts and fs.tier and ts.tier else "",
            "diff": ui.diff_table(ap, ch, {(v.staff, v.day) for v in ne}), "n": len(ch),
            "new_errors": [v.message for v in ne]})
    vac_out = []
    for v in dm.vacancies(ap.id):
        d = ap.day(v["day"])
        left = info.get(v["left_staff"])
        cands = dm.candidates(doc, v["day"], v["shift"], exclude={v["left_staff"]}, ref_tier=getattr(left, "tier", None))
        vac_out.append({
            "head": f"{v['left_staff']} nghỉ · {dl(d)} · ca bị trống: {v['shift']} chỗ cọc {getattr(left, 'tier', '–')}",
            "past": d < T,
            "cands": [f"{c.staff} · {'cọc ' + str(c.tier) if c.tier else 'dự phòng'} · "
                      f"{'⚠ ' + str(len(c.new_errors)) + ' lỗi mới' if c.new_errors else 'không lỗi'} · "
                      f"{c.hours_after}h sau khi nhận" + (" · " + ", ".join(c.notes) if c.notes else "") for c in cands],
            "diff": ui.diff_table(ap, [cands[0].change]) if cands else ""})
    inp = [s.code for s in info.values() if s.kind == INPATIENT]
    future = ui.next_days(ap)
    # Tình huống mẫu "nghỉ đột xuất": người nội trú đầu tiên có ca D/N từ hôm nay
    sample = next(((s, d) for d in future for s in inp if doc.grid.get((s, ap.idx(d))) in ("D", "N")), None)
    off_sample = None
    if sample:
        s, d = sample
        i, cur = ap.idx(d), doc.grid.get((s, ap.idx(d)))
        cands = dm.candidates(doc, i, cur, pre=[(s, i, cur, "P")], exclude={s}, ref_tier=getattr(info.get(s), "tier", None))
        off_sample = {"staff": s, "day": f"{dl(d)} · đang có {cur}", "shift": cur, "date": f"{d:%d/%m}",
                      "cands": [{"staff": x.staff, "check": f"{len(x.new_errors)} lỗi mới" if x.new_errors else "Không lỗi",
                                 "tier": x.tier or "–", "hours": x.hours_after, "notes": ", ".join(x.notes)} for x in cands]}
    gaps = dm.event_gaps(ap, doc)
    calls = dm.call_in_options(ap, doc)
    adjust = {
        "period": period_info(ap), "periods": [f"{p.label} · {p.range}" for p in adj_ps],
        "caption": f"Hôm nay {T:%d/%m}. " + (f"Các ngày {ap.start:%d/%m}–{(T - dm.timedelta(days=1)):%d/%m} đã qua, không sửa được. "
                                             if T > ap.start else "") + "Mọi thay đổi: xem trước rồi mới áp dụng.",
        "swaps": swaps_out, "vacancies": vac_out, "inpatient": inp, "future": [dl(d) for d in future],
        "off_sample": off_sample, "gaps": [{"day": dl(ap.day(i)), "shift": s, "have": h, "need": n} for i, s, h, n in gaps],
        "calls": [f"{dl(ap.day(i))} · {s} đang trực CN" for i, s in calls],
        "call_counts": dm.call_in_counts(DEPT), "roster_html": P[ap.id]["roster_past"],
        "called": [f"{dl(ap.day(i))} · {s} trực CN, bị gọi vào làm N" for s, i in sorted(doc.called_in, key=lambda c: (c[1], c[0]))],
        "upcoming_events": [dl(e["day_d"]) for e in dm.event_days(DEPT) if ap.has(e["day_d"]) and e["day_d"] >= T],
    }

# ---------------- Yêu cầu nghỉ ----------------
leaves_pending, leaves_done = [], []
for r in dm.leaves(DEPT):
    p = dm.period_of_day(DEPT, r["start_d"])
    aff = ""
    if p:
        doc = dm.load_doc(p.id)
        aff = " · ".join(f"{ui.chip(doc.grid.get((r['staff'], p.idx(d))))} {d:%d/%m}"
                         for d in ui.days_between(r["start_d"], r["end_d"]) if p.has(d))
    row = {"id": r["id"], "staff": r["staff"], "code": r["code"], "label": ui.LABEL.get(r["code"], "").lower(),
           "range": dm.leave_range(r), "late": bool(r["late"]), "created": f"{r['created'][8:]}/{r['created'][5:7]}",
           "reason": r["reason"] or "–", "period": (p.label + (" · Đã chốt" if p.locked else " · Nháp")) if p else "chưa tạo",
           "affected": aff, "status": r["status"], "decided_by": r["decided_by"] or "", "note": r["note"] or ""}
    if r["status"] == "pending":
        row["warnings"] = [w + (" (giả định)" if "Vượt phép" in w or "Thiếu giờ" in w else "") for w in dm.leave_warnings(r)]
        leaves_pending.append(row)
    elif r["status"] in ("approved", "rejected"):
        leaves_done.append(row)

# ---------------- Giờ thừa, nghỉ bù ----------------
def ot_table(include_drafts):
    ps, ot = dm.overtime(DEPT, include_drafts=include_drafts)
    cols = [p.label + (" (dự kiến)" if not p.locked else "") for p in ps]
    rows = []
    for s, lst in ot.items():
        by = {r.period.id: r.end for r in lst}
        last = lst[-1]
        rows.append({"staff": s, "start": lst[0].start, "vals": [by.get(p.id) for p in ps],
                     "overdue": f"{last.overdue}h ({last.overdue_year})" if last.overdue else "",
                     "detail": [{"period": r.period.label + (" (dự kiến)" if r.projected else ""), "start": r.start,
                                 "hours": r.hours, "nb": r.nb, "quota": r.quota, "delta": r.delta, "adjust": r.adjust,
                                 "end": r.end} for r in lst]})
    return {"cols": cols, "rows": rows}


staff_all = [s.code for s in dm.staff_info(dm.load_doc(periods[0].id)).values() if s.kind == INPATIENT]
overtime = {"deadline": dm.param(DEPT, "ot_ledger.deadline_month"), "locked": ot_table(False), "drafts": ot_table(True),
            "openings": dm.openings(DEPT), "adjustments": dm.adjustments(DEPT), "staff": staff_all,
            "locked_periods": [p.label for p in locked]}

# ---------------- Nhân sự (kỳ Nháp mới nhất) ----------------
sp = draft or periods[0]
staff_rows = [{"block": r["block"], "code": r["code"], "title": r["title"],
               "kind": r["kind_label"] + (" · thay Lead được" if r["lead_sub"] else ""), "tua": r["tua"] or "",
               "coc": r["coc"] or "", "account": r["account"], "year": r["start_year"] or ""} for r in dm.staff_rows(sp.id)]
staff = {"period": f"{sp.label} · {sp.range}", "draft": not sp.locked, "rows": staff_rows,
         "kinds": dict(dm.STAFF_KINDS), "suggest": {k: dm.suggest_code(sp.id, k) for k in dm.STAFF_KINDS},
         "remove_warn": {r["code"]: dm.remove_warnings(sp.id, r["code"]) for r in staff_rows[:40]}}

# ---------------- Điều kiện xếp lịch ----------------
info = dm.dept_ruleset(DEPT)
params = dm.rule_params(DEPT)
rules_page = {
    "name": info["name"], "version": info["version"], "n_custom": info["n_custom"],
    "updated": dm.rule_params_updated(DEPT),
    "params": [{"group": r["group"], "label": r["label"], "help": r["help"], "bool": r["type"] is bool,
                "value": r["value"], "base": r["base"], "changed": r["changed"], "min": r.get("min"), "max": r.get("max")}
               for r in params],
    "holidays": [{"day": f"{dl(h['day_d'])}/{h['day_d'].year}", "name": h["name"]} for h in dm.dept_holidays(DEPT)],
    "events": [{"day": f"{dl(e['day_d'])}/{e['day_d'].year}", "d": e["d_need"], "n": e["n_need"], "note": e["note"]}
               for e in dm.event_days(DEPT)],
    "cov": {k: int(v) for k, v in dm.dept_rules(DEPT)["coverage"].items() if k.endswith("per_day")},
}

# ---------------- Nhân viên (mỗi tài khoản demo có mã NV ở Khoa Sản) ----------------
lp = dm.locked_periods(DEPT)
view_p = dm.default_view_period(DEPT)


def staff_view(code):
    out = {"code": code}
    vdoc = dm.load_doc(view_p.id)
    rs = svc.rs(vdoc)
    cells = [vdoc.grid.get((code, i)) for i in range(view_p.n)]
    tc = cells[view_p.idx(T)] if view_p.has(T) else None
    nxt = next((i for i in range(view_p.n) if view_p.day(i) > T and cells[i] in dm.WORK), None)
    lo, hi = svc.check(vdoc)[0].hours_range()
    h = sum(rs.hours_of(c) for c in cells)
    out["kpis"] = [
        [f"Hôm nay · {dl(T)}", (ui.chip(tc) if tc else "Nghỉ"),
         (f"{ui.TIME.get(tc, ui.LABEL.get(tc, ''))} · {rs.hours_of(tc)}h" if tc else "Không có ca"), ""],
        ["Ca tới", ui.chip(cells[nxt]) if nxt is not None else "–",
         f"{dl(view_p.day(nxt))} · {ui.TIME.get(cells[nxt], '').split('–')[0]}" if nxt is not None else "Hết ca trong kỳ này", ""],
        ["Ngày nghỉ còn lại", str(sum(1 for i in range(view_p.n) if view_p.day(i) >= T and cells[i] not in dm.WORK)),
         f"từ hôm nay đến {view_p.end:%d/%m}", ""],
        ["Giờ kỳ này", f"{h}h", f"cho phép {lo}–{hi}h", "warn" if not lo <= h <= hi else ""]]
    out["next"] = ({"date": dl(view_p.day(nxt)), "code": cells[nxt], "label": ui.LABEL.get(cells[nxt], ""),
                    "time": ui.TIME.get(cells[nxt], "")} if nxt is not None else None)
    out["periods"] = {}
    for p in lp:
        d = dm.load_doc(p.id)
        out["periods"][p.id] = {"label": f"{p.label} · {p.start:%d/%m} – {p.end:%d/%m}",
                                "calendar": ui.calendar_html(p, d, code, dm.adjusted(p.id), T),
                                "team": ui.roster_html(d, me=code, adjusted=dm.adjusted(p.id), past_before=T),
                                "days": [{"d": dl(p.day(i)), "c": d.grid.get((code, i)) or "",
                                          "label": ui.LABEL.get(d.grid.get((code, i)), "Nghỉ"),
                                          "past": p.day(i) <= T} for i in range(p.n)]}
    rows = []
    for k in range(14):
        day = T + dm.timedelta(days=k)
        pp = dm.period_of_day(DEPT, day)
        if pp is None or not pp.locked:
            continue
        dd = dm.load_doc(pp.id)
        i = pp.idx(day)
        c = dd.grid.get((code, i))
        if not c:
            continue
        mates = ", ".join(s for (s, j), v in sorted(dd.grid.items()) if j == i and v == c and s != code) if c in ("D", "N") else "–"
        note = ""
        if (code, i) in dm.adjusted(pp.id):
            lg = next((r for r in dm.edit_log(pp.id) if r["staff"] == code and r["day"] == day.isoformat()), None)
            note = f"✎ {lg['before'] or 'nghỉ'} → {lg['after'] or 'nghỉ'}" if lg else "✎"
        rows.append({"day": dl(day), "code": c, "time": ui.TIME.get(c, ui.LABEL.get(c, "")), "mates": mates, "adj": note})
    out["upcoming"] = rows
    out["notices"] = [{"text": n["text"], "at": f"{n['created'][8:10]}/{n['created'][5:7]} {n['created'][11:]}"}
                      for n in dm.notices(DEPT, code)]
    _, ot = dm.overtime(DEPT)
    vals = ot.get(code, [])
    row = next((r for r in vals if r.period.id == view_p.id), None)
    out["ot_line"] = f"Giờ thừa: đầu kỳ {row.start:+d}h · cuối kỳ {row.end:+d}h" if row else ""
    out["called"] = [dl(view_p.day(i)) for s, i in sorted(vdoc.called_in) if s == code]
    # Yêu cầu
    start = T + dm.timedelta(days=30)
    bal = dm.leave_balance(DEPT, code)
    out["deadline"] = f"Hạn gửi cho kỳ chứa ngày {start:%d/%m}: {dm.leave_deadline(start, DEPT):%d/%m/%Y}. Gửi sau hạn vẫn được nhận, có nhãn “Gửi muộn”."
    out["balance"] = bal
    out["leave_from"] = f"{start:%d/%m/%Y}"
    st_pill = {"pending": ("Chờ duyệt", "wait"), "approved": ("Đã duyệt", "lock"), "rejected": ("Từ chối", "no"),
               "withdrawn": ("Đã rút", "draft"), "wait_peer": ("Chờ đồng nghiệp đồng ý", "info"),
               "wait_mgr": ("Chờ người xếp lịch duyệt", "wait")}
    out["my_leaves"] = [{"code": r["code"], "range": dm.leave_range(r), "late": bool(r["late"]), "status": st_pill[r["status"]],
                         "created": f"{r['created'][8:]}/{r['created'][5:7]}", "note": r["note"] or "",
                         "pending": r["status"] == "pending"} for r in dm.leaves(DEPT, code)]
    shifts = dm.my_shifts(DEPT, code)
    out["gives"] = [f"{c} · {dl(d)}" for _, _, d, c in shifts]
    if shifts:
        p0, i0, give, _ = shifts[0]
        d0 = dm.load_doc(p0.id)
        inf = dm.staff_info(d0)
        mytier = getattr(inf.get(code), "tier", None)
        peers = [s.code for s in inf.values() if s.kind == INPATIENT and s.code != code]
        free = lambda s: d0.grid.get((s, i0)) in (None, "AD")  # noqa: E731
        peers.sort(key=lambda s: (not free(s), getattr(inf.get(s), "tier", 9) != mytier, s))
        out["peers"] = [f"{s} · cọc {getattr(inf.get(s), 'tier', '–')} · "
                        f"{'rảnh' if not d0.grid.get((s, i0)) else 'đang làm ' + d0.grid.get((s, i0))} ngày {give:%d/%m}"
                        for s in peers]
        to = peers[0]
        out["peer0"] = to
        out["takes"] = ["Không nhận lại ca (đồng nghiệp trực thay)"] + [
            f"{d0.grid.get((to, p0.idx(d)))} · {dl(d)}" for pp, _, d, _ in dm.my_shifts(DEPT, to)
            if pp.id == p0.id and d != give and d0.grid.get((code, p0.idx(d))) not in ("D", "N")]
    out["my_swaps"] = []
    for r in dm.swaps(DEPT, from_staff=code):
        what = (f"Đổi {r['give_d']:%d/%m} ⇄ {r['take_d']:%d/%m} với {r['to_staff']}" if r["take_d"]
                else f"Đổi ca {r['give_d']:%d/%m} với {r['to_staff']} ({r['to_staff']} trực thay, không trả ca)")
        step = {"wait_peer": f"Bước 1/2: chờ {r['to_staff']} đồng ý", "wait_mgr": "Bước 2/2: chờ người xếp lịch duyệt"}
        out["my_swaps"].append({"what": what, "status": st_pill[r["status"]], "step": step.get(r["status"], ""),
                                "open": r["status"] in ("wait_peer", "wait_mgr"), "approved": r["status"] == "approved"})
    out["asks"] = []
    for r in dm.swaps(DEPT, to_staff=code, status="wait_peer"):
        p = dm.period(r["period"])
        d = dm.load_doc(p.id)
        ch = [c for c in dm.swap_changes(d, p, r) if c[0] == code]
        rs2 = svc.rs(d)
        h_after = dm.hours(d, code) + sum(rs2.hours_of(a) - rs2.hours_of(b) for _, _, b, a in ch)
        lo2, hi2 = svc.check(d)[0].hours_range()
        out["asks"].append({"from": r["from_staff"], "what": "đổi ca" if r["kind"] == "swap" else "nhận ca",
                            "diff": ui.diff_table(p, ch), "reason": r["reason"] or "–", "h_after": h_after,
                            "ok": lo2 <= h_after <= hi2, "lo": lo2, "hi": hi2})
    fut = sorted((p for p in dm.periods(DEPT) if p.end > T), key=lambda p: p.start)
    fd = next((p for p in fut if not p.locked), fut[0] if fut else None)
    out["pref_periods"] = [f"{p.label} · {p.start:%d/%m} – {p.end:%d/%m} · {'Đã chốt' if p.locked else 'Nháp, đang nhận nguyện vọng'}"
                           for p in fut]
    out["pref_pick"] = fut.index(fd) if fd else 0
    out["pref_limit"] = dm.pref_limit(DEPT)
    out["prefs"] = [{"day": dl(r["day_d"]), "kind": pf.KINDS.get(r["kind"], r["kind"]), "note": r["note"] or ""}
                    for r in (dm.prefs(DEPT, code, fd) if fd else [])]
    out["pref_days"] = [dl(d) for d in ui.days_between(max(fd.start, T + dm.timedelta(days=1)), fd.end)] if fd and not fd.locked else []
    # Giờ, phép
    calls = dm.call_in_counts(DEPT, T.year).get(code, 0)
    last = vals[-1] if vals else None
    out["hours_kpis"] = [
        ["Số dư giờ thừa", f"{last.end:+d}h" if last else "–",
         f"cuối {last.period.label}. Dương: được nghỉ bù; âm: còn nợ giờ." if last else "chưa có kỳ đã chốt", ""],
        [f"Phép năm {bal['year']} còn lại", f"{bal['left']}/{bal['total']}",
         f"đã dùng hoặc đã xếp {bal['used']} ngày" + (f", chờ duyệt {bal['pending']}" if bal["pending"] else ""),
         "warn" if bal["left"] < 0 else ""],
        [f"CN bị gọi vào năm {T.year}", str(calls), "số lần trực CN bị gọi vào làm N", ""],
        ["Quá hạn nghỉ bù", f"{last.overdue}h" if last and last.overdue else "0h",
         f"giờ thừa năm {last.overdue_year} chưa nghỉ" if last and last.overdue else "không có",
         "warn" if last and last.overdue else ""]]
    out["hours_rows"] = [{"period": r.period.label, "start": f"{r.start:+d}h", "hours": r.hours, "nb": r.nb, "quota": r.quota,
                          "delta": f"{r.delta:+d}h", "adjust": f"{r.adjust:+d}h" if r.adjust else "", "end": f"{r.end:+d}h",
                          "end_n": r.end} for r in vals]
    return out


staff_views = {}
for u, _label, _group in dm.DEMO_STAFF:
    a = next((x for x in assigns if x["user"] == u and x["staff"]), None)
    if a and a["dept"] == DEPT:
        staff_views[u] = staff_view(a["staff"])

# ---------------- Hôm nay ai trực (kỳ đã chốt chứa hôm nay) ----------------
tp = dm.period_of_day(DEPT, T)
today_duty = None
if tp:
    tdoc = dm.load_doc(tp.id)
    tinfo = dm.staff_info(tdoc)
    ti = tp.idx(T)
    who = lambda c: [{"code": s.code, "lead": bool(svc.rs(tdoc).is_lead(s.code)), "tier": s.tier}
                     for s in tinfo.values() if tdoc.grid.get((s.code, ti)) == c]
    tprob = svc.check(tdoc)[0]
    today_duty = {"period": tp.label, "D": who("D"), "N": who("N"), "CN": who("CN"), "AD": len(who("AD")),
                  "need": {"D": tprob.need("D", ti), "N": tprob.need("N", ti)}}

# ---------------- Sao lưu ----------------
data_page = {"db": "data/sc04.db (trên máy chạy app)", "keep": dm.store.BACKUP_KEEP}

out = {
    "today": T.isoformat(), "today_label": dl(T),
    "demo_scheduler": dm.DEMO_SCHEDULER, "demo_staff": [list(x) for x in dm.DEMO_STAFF],
    "accounts": accounts, "assigns": assigns, "depts": depts, "rulesets": rulesets,
    "role_label": {dm.XEP: "Xếp lịch", dm.XEM: "Xem"},  # như ROLE_LABEL của streamlit_app.py
    "chuc_danh": dm.CHUC_DANH, "roles": list(dm.ROLES),
    "leave_codes": list(dm.LEAVE_CODES), "label": ui.LABEL, "time": ui.TIME, "pref_kinds": pf.KINDS,
    "dept": DEPT, "periods": [period_info(p) for p in periods], "P": P,
    "next_period": [f"{d:%d/%m/%Y}" for d in (lambda n: (n[0], n[-1]))(dm.next_period_days(DEPT))],
    "staff_names": dm.staff_names(DEPT),
    "adjust": adjust, "leaves_pending": leaves_pending, "leaves_done": leaves_done,
    "overtime": overtime, "staff": staff, "rules": rules_page, "staff_views": staff_views, "data_page": data_page,
    "view_period": view_p.id if view_p else None,
    "today_duty": today_duty, "min_password": dm.MIN_PASSWORD, "max_fails": dm.MAX_FAILS,
}
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "sc04-data.js").write_text(
    "// Sinh tự động từ code của app bằng html_prototype/_build/export_data.py. Không sửa tay.\n"
    "window.SC04 = " + json.dumps(out, ensure_ascii=False, default=str) + ";\n", encoding="utf-8")

# Bảng sửa lịch dùng y nguyên code của app: bỏ "export" để chạy được cả khi mở file trực tiếp (không cần máy chủ)
js = (ROOT / "app" / "grid" / "roster_grid.js").read_text(encoding="utf-8")
js = re.sub(r"^export default function", "window.SC04_MOUNT_GRID = function", js, flags=re.M)
js = re.sub(r"^export function", "function", js, flags=re.M)
(OUT / "roster_grid.js").write_text("// Chép từ app/grid/roster_grid.js (bỏ từ khóa export). Không sửa tay.\n" + js,
                                    encoding="utf-8")
(OUT / "roster_grid.css").write_text((ROOT / "app" / "grid" / "roster_grid.css").read_text(encoding="utf-8"),
                                     encoding="utf-8")
css = ui.CSS.replace("<style>", "").replace("</style>", "").strip()
(OUT / "app-ui.css").write_text("/* Chép từ CSS của app/ui.py (bảng lịch đã chốt, lịch tháng, nhãn). Không sửa tay. */\n" + css + "\n",
                                encoding="utf-8")
print("Đã ghi", OUT / "sc04-data.js", f"{(OUT / 'sc04-data.js').stat().st_size // 1024} KB")
