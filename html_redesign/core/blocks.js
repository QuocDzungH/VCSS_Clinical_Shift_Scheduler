/* Khối nghiệp vụ dùng chung cho 4 bản: chỉ có nội dung và markup ngữ nghĩa (không bố cục, không màu).
 * Mỗi bản tự đặt các khối này vào chỗ của mình (khung chi tiết, panel bên, bước của kỳ, tab không gian làm việc)
 * và tự tạo kiểu. Câu chữ và điều kiện kiểm tra lấy theo các trang của app Streamlit (pages_xep, pages_xem,
 * pages_admin, pages_account) và thông báo của app/domain.py.
 *
 * Nút ghi dữ liệu chỉ gọi SC.sim(): báo kết quả như app và nói rõ app thật sẽ làm gì. Trạng thái "đã xử lý"
 * chỉ giữ trong bộ nhớ của trang (SC.state) để bấm thử được trọn luồng; tải lại trang là về như cũ.
 */
(function () {
  "use strict";
  var SC = window.SC, D = SC.D;
  if (!D) return;
  var UI = SC.ui, esc = SC.esc, icon = SC.icon;
  var V = (SC.view = {});
  var ST = (SC.state = { solved: {}, saved: {}, done: {}, seen: {}, locked: {}, unlocked: {}, decided: [] });
  SC.acts = {};
  SC.chg = {};
  SC.on = function (name, fn) { SC.acts[name] = fn; };
  SC.onChange = function (name, fn) { SC.chg[name] = fn; };
  function rerender() { if (SC.rerender) SC.rerender(); }
  SC.refresh = rerender;

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (!t || t.disabled || t.getAttribute("aria-disabled") === "true") return;
    var fn = SC.acts[t.getAttribute("data-act")];
    if (fn) { e.preventDefault(); fn(t, e); }
  });
  document.addEventListener("change", function (e) {
    var t = e.target.closest("[data-chg]");
    if (!t) return;
    var fn = SC.chg[t.getAttribute("data-chg")];
    if (fn) fn(t, e);
  });
  document.addEventListener("input", function (e) {
    var t = e.target.closest("[data-inp]");
    if (!t) return;
    var fn = SC.chg[t.getAttribute("data-inp")];
    if (fn) fn(t, e);
  });

  // ============================== Ngày tháng (theo "hôm nay" của dữ liệu) ==============================
  function parseIso(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + "-" + SC.pad(d.getMonth() + 1) + "-" + SC.pad(d.getDate()); }
  function dmy(d) { return SC.pad(d.getDate()) + "/" + SC.pad(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function dm(d) { return SC.pad(d.getDate()) + "/" + SC.pad(d.getMonth() + 1); }
  var WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  function dl(d) { return WD[d.getDay()] + " " + dm(d); }
  var TODAY = parseIso(D.today);
  function addDays(d, k) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k); }
  /* Hạn gửi đơn nghỉ: ngày deadline_day của tháng chứa ngày bắt đầu kỳ (kỳ 26 tháng trước – 25 tháng này) */
  function leaveDeadline(d, dept) {
    var start = d.getDate() >= 26 ? new Date(d.getFullYear(), d.getMonth(), 26) : new Date(d.getFullYear(), d.getMonth() - 1, 26);
    var day = ((SC.rules(dept) || {}).leave_deadline_day) || 10;
    return new Date(start.getFullYear(), start.getMonth(), Math.max(1, Math.min(28, day)));
  }
  SC.date = { parse: parseIso, iso: iso, dmy: dmy, dm: dm, dl: dl, today: TODAY, add: addDays, deadline: leaveDeadline };

  function opt(v, t) { return { v: v, t: t }; }
  function codeOpts(codes) { return codes.map(function (c) { return opt(c, c + " · " + (D.label[c] || c)); }); }
  function kv(pairs) {
    return '<dl class="kv">' + pairs.filter(function (p) { return p && p[1] !== "" && p[1] != null; })
      .map(function (p) { return "<div><dt>" + esc(p[0]) + "</dt><dd>" + p[1] + "</dd></div>"; }).join("") + "</dl>";
  }
  V.kv = kv;
  function blk(title, body, o) {
    o = o || {};
    return '<section class="blk' + (o.cls ? " " + o.cls : "") + '"' + (o.id ? ' id="' + o.id + '"' : "") + ">" +
      (title ? '<h3 class="blk-h">' + (o.icon ? icon(o.icon, 20) : "") + "<span>" + esc(title) + "</span>" + (o.extra || "") + "</h3>" : "") + body + "</section>";
  }
  V.blk = blk;
  function chips(list) { return '<span class="chips">' + list.map(function (a) { return '<span class="chipday">' + SC.chip(a.code) + "<span>" + esc(a.date) + "</span></span>"; }).join("") + "</span>"; }
  function doneNote(key) {
    var d = ST.done[key];
    return d ? UI.banner("info", esc(d) + " Trong bản xem thử, thay đổi chỉ giữ tới khi tải lại trang.", "Đã xử lý trong phiên này") : "";
  }
  function markDone(key, text) { ST.done[key] = text; ST.decided.push({ key: key, text: text }); }
  SC.markDone = markDone;

  // ============================== Người xếp lịch: kỳ, bảng lịch, kiểm tra ==============================
  V.periodLine = function (p) {
    var info = p.info || p;
    var locked = info.locked && !ST.unlocked[info.id] || ST.locked[info.id];
    return '<p class="period-line"><span class="period-range">' + esc(info.range) + "</span>" + (locked ? UI.pill("Đã chốt", "ok", "lock") : UI.pill("Nháp", "draft", "square-pen")) +
      "<span>" + (locked ? (info.locked_by ? "Đã chốt bởi " + esc(info.locked_by) + (info.locked_at ? " lúc " + esc(info.locked_at) : "") + ". Bảng chỉ xem." : "Đã chốt (xem thử).")
        : "Nhân viên chỉ thấy lịch sau khi chốt.") + "</span></p>";
  };
  V.isSolved = function (pid) { return !!ST.solved[pid]; };
  V.checksOf = function (pid) { var P = SC.period(pid); return ST.solved[pid] && P.solved && P.solved.ok ? P.solved.checks : P.checks; };
  V.rawOf = function (pid) { var P = SC.period(pid); return ST.solved[pid] && P.solved && P.solved.ok ? P.solved.raw : P.raw; };
  V.baseDirty = function (pid) { var P = SC.period(pid); return ST.solved[pid] && !ST.saved[pid] && P.solved ? P.solved.dirty : 0; };

  /* Ba tab bắt buộc: Kiểm tra quy tắc / Thống kê / Nhật ký sửa */
  V.checks = function (checks, raw, o) {
    o = o || {};
    var id = SC.uid("chk");
    var active = o.tab || "kt";
    var nErr = checks.errors.length;
    return '<div class="checks" data-tabs>' + SC.tabsHtml(id, [
      { key: "kt", label: "Kiểm tra quy tắc", icon: "list-checks", count: nErr || null },
      { key: "tk", label: "Thống kê", icon: "chart-column" },
      { key: "nk", label: "Nhật ký sửa", icon: "history", count: checks.log.length },
    ], active) +
      SC.panelHtml(id, "kt", active, UI.rules(checks)) +
      SC.panelHtml(id, "tk", active, UI.stats(checks, raw ? raw.hours_range[0] : checks.metrics.lo, raw ? raw.hours_range[1] : checks.metrics.hi)) +
      SC.panelHtml(id, "nk", active, UI.log(checks)) + "</div>";
  };

  /* Bảng lịch của một kỳ: kỳ nháp = bảng Excel của app + thanh công cụ; kỳ đã chốt = bảng chỉ xem của app */
  V.editor = function (pid, o) {
    o = o || {};
    var P = SC.period(pid), info = P.info;
    var locked = (info.locked && !ST.unlocked[pid]) || ST.locked[pid];
    var checks = V.checksOf(pid), raw = V.rawOf(pid);
    if (locked) {
      return '<div class="editor is-locked" data-editor="' + pid + '">' +
        '<div class="ed-bar" role="toolbar" aria-label="Thao tác với kỳ đã chốt">' +
        UI.btn("Tải file Excel", "dl-period", { icon: "file-spreadsheet", data: { pid: pid } }) +
        UI.btn("Mở lại chốt", "unlock", { icon: "lock-open", data: { pid: pid } }) +
        '<span class="ed-note">Sửa giữa tháng mà không mở lại chốt: dùng mục điều chỉnh sau chốt.</span></div>' +
        UI.metrics(checks.metrics) +
        (o.noPrefs ? "" : '<details class="more prefs-box"' + (checks.prefs.some(function (x) { return !x.met; }) ? " open" : "") + "><summary>" + prefsTitle(checks.prefs) + "</summary>" + UI.prefs(checks.prefs) + "</details>") +
        UI.rosterLegend() + '<div class="roster-host">' + (ST.locked[pid] ? '<p class="muted">Bản xem thử: kỳ vừa chốt trong phiên này vẫn hiện bảng Excel phía trên.</p>' : P.roster_html) + "</div>" +
        (o.noChecks ? "" : V.checks(checks, raw)) + "</div>";
    }
    var solved = ST.solved[pid] && P.solved && P.solved.ok;
    var dirty = V.baseDirty(pid);
    var msg = "";
    if (solved) {
      var s = P.solved, ok = s.verified[0] === s.verified[1];
      msg = UI.banner(ok ? "ok" : "warn", "Đã xếp xong trong " + String(s.wall_time).replace(".", ",") + " giây. " + esc(s.status_text) +
        " Kiểm tra độc lập ngay sau khi xếp: đạt " + s.verified[0] + "/" + s.verified[1] + " quy tắc bắt buộc." +
        (Object.keys(s.payback || {}).length ? "<br>Ưu tiên nghỉ bù " + UI.assume() + ": máy đặt mục tiêu giờ thấp hơn cho " + Object.keys(s.payback).length +
          " người còn giờ thừa." : ""), "Kết quả “Xếp lịch giúp tôi” (chạy thật bằng bộ giải lúc tạo dữ liệu)");
    }
    return '<div class="editor" data-editor="' + pid + '">' +
      '<div class="ed-bar" role="toolbar" aria-label="Thao tác với kỳ nháp">' +
      UI.btn("Xếp lịch giúp tôi", "solve", { icon: "wand-sparkles", kind: solved ? "" : "primary", data: { pid: pid }, title: "Giữ nguyên ô có sẵn, ô bạn đã nhập và ô bạn đã xóa; máy xếp các ô còn lại." }) +
      '<button type="button" class="btn btn-' + (dirty ? "primary" : "secondary") + '" data-act="save-draft" data-pid="' + pid + '" data-dirty-btn' + (dirty ? "" : " disabled") + ">" +
      icon("save", 16) + '<span>Lưu nháp (<span data-dirty="' + pid + '">' + dirty + "</span>)</span></button>" +
      UI.btn("Tải file Excel", "dl-period", { icon: "file-spreadsheet", data: { pid: pid } }) +
      UI.btn("Chốt lịch", "lock", { icon: "lock", data: { pid: pid } }) +
      '<div class="ed-reason">' + UI.field({ id: "reason-" + pid, label: "Lý do sửa", optional: true, placeholder: "vd. NV8 xin nghỉ 07–08/01", hint: "Ghi vào nhật ký sửa khi lưu." }) + "</div>" +
      '<details class="ed-solver"><summary>' + icon("sliders-horizontal", 16) + "<span>Thiết lập máy xếp</span></summary>" +
      '<div class="fld"><label for="tl-' + pid + '">Thời gian tối đa cho máy xếp: <output id="tl-' + pid + '-o">20</output> giây</label>' +
      '<input type="range" id="tl-' + pid + '" min="5" max="60" step="5" value="20" data-inp="tl-range"></div></details>' +
      '<button type="button" class="btn btn-ghost" data-act="discard" data-pid="' + pid + '" data-discard' + (dirty ? "" : " hidden") + ">" + icon("undo-2", 16) +
      '<span>Bỏ <span data-dirty="' + pid + '">' + dirty + "</span> ô chưa lưu</span></button></div>" +
      '<div class="ed-msg" aria-live="polite">' + msg + "</div>" +
      UI.metrics(checks.metrics) +
      (o.noPrefs ? "" : '<details class="more prefs-box"' + (checks.prefs.some(function (x) { return !x.met; }) ? " open" : "") + "><summary>" + prefsTitle(checks.prefs) + "</summary>" + UI.prefs(checks.prefs) + "</details>") +
      '<p class="ed-help">' + icon("smartphone", 16) + "<span>Bảng lịch rộng, nên sửa trên máy tính. Gõ mã vào ô, kéo để chọn vùng, kéo góc ô để điền tiếp, Ctrl+Z hoàn tác, Ctrl+C / Ctrl+V chép dán.</span></p>" +
      '<div class="grid-host" data-grid-pid="' + pid + '"></div>' +
      (o.noChecks ? "" : V.checks(checks, raw)) + "</div>";
  };
  function prefsTitle(prefs) {
    if (!prefs.length) return "Nguyện vọng ca của nhân viên: chưa có";
    var ok = SC.count(prefs, function (p) { return p.met; });
    return "Nguyện vọng ca của nhân viên: đáp ứng " + ok + "/" + prefs.length + (ok < prefs.length ? " · " + (prefs.length - ok) + " chưa đáp ứng" : "");
  }
  V.prefsTitle = prefsTitle;

  /* Gọi sau khi chèn HTML: gắn bảng lịch, tab */
  V.mount = function (root) {
    SC.tabs(root);
    SC.qsa(".grid-host[data-grid-pid]", root).forEach(function (host) {
      var pid = host.getAttribute("data-grid-pid"), P = SC.period(pid);
      var payload = ST.solved[pid] && P.solved && P.solved.ok ? P.solved.grid : P.grid;
      SC.grid.mount(host, payload, function (n) { setDirty(root, pid, V.baseDirty(pid) + n); });
    });
  };
  function setDirty(root, pid, n) {
    SC.qsa('[data-dirty="' + pid + '"]', document).forEach(function (el) { el.textContent = n; });
    SC.qsa('[data-act="save-draft"][data-pid="' + pid + '"]', document).forEach(function (b) {
      b.disabled = !n; b.classList.toggle("btn-primary", !!n); b.classList.toggle("btn-secondary", !n);
    });
    SC.qsa('[data-act="discard"][data-pid="' + pid + '"]', document).forEach(function (b) { b.hidden = !n; });
    if (SC.onDirty) SC.onDirty(pid, n);
  }
  function dirtyNow(pid) {
    var host = SC.qs('.grid-host[data-grid-pid="' + pid + '"]');
    return V.baseDirty(pid) + (host ? SC.grid.dirty(host) : 0);
  }
  V.dirtyNow = dirtyNow;
  SC.onChange("tl-range", function (el) { var o = document.getElementById(el.id + "-o"); if (o) o.textContent = el.value; });

  SC.on("solve", function (el) {
    var pid = el.getAttribute("data-pid"), P = SC.period(pid);
    var host = SC.qs('[data-editor="' + pid + '"] .ed-msg') || el.parentNode;
    el.disabled = true;
    SC.loading(host, "Đang xếp lịch… thường mất dưới 1 phút. Không cần bấm lại.", 1400, function () {
      if (P.solved && P.solved.ok) {
        ST.solved[pid] = true; ST.saved[pid] = false;
        SC.grid.reset(P.grid.doc_id);
        SC.toast("Đã xếp xong trong " + String(P.solved.wall_time).replace(".", ",") + " giây", "ok",
          "Đạt " + P.solved.verified[0] + "/" + P.solved.verified[1] + " quy tắc bắt buộc. " + P.solved.dirty + " ô mới chưa lưu.");
      } else {
        SC.toast("Không xếp được lịch", "err", (P.solved && P.solved.status_text) || "Hệ thống không tự nới quy tắc; lịch trên bảng giữ nguyên.");
      }
      rerender();
    });
  });
  SC.on("save-draft", function (el) {
    var pid = el.getAttribute("data-pid"), n = dirtyNow(pid);
    if (!n) return;
    var reason = SC.ui.val("reason-" + pid) || "";
    ST.saved[pid] = true;
    var P = SC.period(pid);
    SC.grid.reset((ST.solved[pid] && P.solved ? P.solved.grid : P.grid).doc_id);
    SC.sim("Đã lưu nháp " + n + " ô", "ghi " + n + " ô vào kỳ nháp" + (reason ? " với lý do “" + reason + "”" : "") +
      " và nhật ký sửa. Lịch chưa chốt, nhân viên chưa thấy thay đổi.");
    rerender();
  });
  SC.on("discard", function (el) {
    var pid = el.getAttribute("data-pid"), P = SC.period(pid);
    SC.grid.reset(P.grid.doc_id);
    if (P.solved && P.solved.grid) SC.grid.reset(P.solved.grid.doc_id);
    ST.solved[pid] = false; ST.saved[pid] = false;
    SC.toast("Đã bỏ các ô chưa lưu", "info", "Bảng trở về bản đã lưu của kỳ.");
    rerender();
  });
  SC.on("dl-period", function (el) {
    var P = SC.period(el.getAttribute("data-pid"));
    SC.download(P.file, "tạo file Excel đúng mẫu của khoa, thêm sheet Kiem_tra (lỗi, cảnh báo), Thong_ke và Ghi_no, rồi tải về máy.");
  });
  SC.on("lock", function (el) {
    var pid = el.getAttribute("data-pid"), P = SC.period(pid), info = P.info;
    var n = dirtyNow(pid);
    if (n) { SC.toast("Còn " + n + " ô chưa lưu", "warn", "Bấm Lưu nháp trước khi chốt."); return; }
    var errs = V.checksOf(pid).errors;
    var cbId = SC.uid("lockok");
    SC.dialog({
      title: "Chốt lịch",
      html: "<p>Chốt <strong>" + esc(info.label) + "</strong> (" + esc(info.range) + ")? Sau khi chốt, nhân viên thấy lịch ngay. Sửa giữa tháng làm ở mục điều chỉnh sau chốt.</p>" +
        (errs.length ? UI.newErrs(errs, cbId, "Tôi đã xem lỗi và vẫn chốt lịch. Nhân viên sẽ thấy lịch ngay sau khi chốt.").replace("lỗi quy tắc bắt buộc mới", "lỗi quy tắc bắt buộc").replace("Thay đổi này tạo", "Lịch còn") : UI.banner("ok", "Lịch không còn lỗi quy tắc bắt buộc.")),
      actions: [{ label: "Chốt lịch", kind: "primary", icon: "lock", disabled: !!errs.length, onClick: function () {
        ST.locked[pid] = true;
        SC.sim("Đã chốt " + info.label + ". Nhân viên đã thấy lịch", "đổi trạng thái kỳ thành Đã chốt, ghi người chốt và giờ chốt, rồi cho nhân viên xem lịch.");
        rerender();
      } }, { label: "Quay lại sửa", kind: "" }],
      onOpen: function (dlg) {
        var cb = document.getElementById(cbId);
        if (cb) cb.addEventListener("change", function () { dlg.button(0).disabled = !cb.checked; });
      },
    });
  });
  SC.on("unlock", function (el) {
    var pid = el.getAttribute("data-pid"), info = SC.period(pid).info;
    var fid = SC.uid("unl");
    SC.dialog({
      title: "Mở lại chốt",
      html: "<p>Mở lại chốt <strong>" + esc(info.label) + "</strong>? Lịch trở về Nháp. Nhân viên không thấy lịch này cho đến khi chốt lại.</p>" +
        UI.field({ id: fid, label: "Lý do mở lại chốt (bắt buộc)", placeholder: "vd. Khoa đổi định biên tháng 12", required: true }),
      actions: [{ label: "Mở lại chốt", kind: "primary", icon: "lock-open", onClick: function () {
        var v = (SC.ui.val(fid) || "").trim();
        if (!v) { UI.setError(fid, "Nhập lý do mở lại chốt. Lý do được ghi vào nhật ký."); return false; }
        SC.sim("Đã mở lại chốt " + info.label + ". Lịch đang là Nháp", "đổi kỳ về Nháp, ghi lý do “" + v + "” vào nhật ký và ẩn lịch với nhân viên cho đến khi chốt lại.");
      } }, { label: "Hủy", kind: "" }],
    });
  });

  // ============================== Điều chỉnh sau chốt ==============================
  var A = D.adjust;
  V.adjustPeriod = function () { return A ? A.period : null; };
  V.adjustCaption = function () { return A ? '<p class="muted">' + esc(A.caption) + "</p>" : ""; };
  function staffOpts(sel) { return A.inpatient.map(function (c) { return opt(c, A.labels[c] || c); }); }
  function rawAdj() { return SC.period(A.period.id).raw; }
  function cellOf(code, i) { var r = SC.calc.row(rawAdj(), code); return r ? r.cells[i] : ""; }
  function futureOpts(code, filter) {
    return A.future.filter(function (f) { return !filter || filter(cellOf(code, f.i)); }).map(function (f) {
      return opt(f.i, f.date + " · đang có " + (cellOf(code, f.i) || "nghỉ"));
    });
  }
  function applyBar(key, label, errs, extra) {
    var cb = SC.uid("cf");
    return UI.newErrs(errs, cb) + '<div class="req-acts">' +
      '<button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '" data-cb="' + (errs && errs.length ? cb : "") + '"' + (errs && errs.length ? " disabled" : "") + ">" +
      icon("check", 16) + "<span>" + esc(label) + "</span></button>" + (extra || "") +
      '<span class="muted">Người bị đổi ca nhận thông báo trong ứng dụng ngay sau khi áp dụng.</span></div>';
  }
  document.addEventListener("change", function (e) {
    var cb = e.target;
    if (cb.type !== "checkbox") return;
    SC.qsa('[data-cb="' + cb.id + '"]').forEach(function (b) { b.disabled = !cb.checked; });
  });
  var PENDING = {};   // key -> {done, what}
  SC.on("apply", function (el) {
    var key = el.getAttribute("data-key"), p = PENDING[key];
    if (!p) return;
    markDone(key, p.done);
    SC.sim(p.done, p.what);
    rerender();
  });
  function pend(key, done, what) { PENDING[key] = { done: done, what: what }; return key; }

  /* Đổi ca chờ duyệt (nhân viên gửi, đồng nghiệp đã đồng ý) */
  V.swapReq = function (sw) {
    var key = "swap-" + sw.id;
    var title = sw.from + " đổi ca với " + sw.to + (sw.take ? "" : " · " + sw.to + " trực thay, không trả ca");
    var names = [sw.from, sw.to].join(", ");
    pend(key, "Đã áp dụng " + sw.n + " ô. Đã báo cho " + names + " trong ứng dụng.",
      "ghi " + sw.n + " ô vào " + A.period.label + ", lưu nhật ký sửa “Duyệt đổi ca” và báo cho " + names + ".");
    PENDING[key + "-rj"] = { done: "Đã từ chối. " + sw.from + " và " + sw.to + " đã nhận thông báo.", what: "đổi trạng thái yêu cầu thành Từ chối, ghi ghi chú và báo cho " + names + "." };
    var body = ST.done[key] || ST.done[key + "-rj"] ? doneNote(ST.done[key] ? key : key + "-rj") :
      kv([["Lý do", esc(sw.reason)], ["Gửi", esc(sw.created)], ["Đồng nghiệp", esc(sw.to) + " đã đồng ý"], ["Cọc", esc(sw.tier)]]) +
      '<h4 class="sub-h">Xem trước: ' + sw.n + " ô thay đổi</h4>" + UI.diff(sw.changes) +
      UI.field({ id: "swn-" + sw.id, label: "Ghi chú gửi kèm", optional: true }) +
      applyBar(key, "Duyệt và áp dụng", sw.new_errors,
        '<button type="button" class="btn btn-secondary" data-act="apply" data-key="' + key + '-rj">' + icon("x", 16) + "<span>Từ chối</span></button>" +
        UI.btn("Tải phiếu đổi trực", "dl-slip", { icon: "download", data: { name: sw.slip } }));
    return '<article class="req req-swap" data-key="' + key + '"><h3 class="req-h">' + esc(title) + "</h3>" + body + "</article>";
  };
  SC.on("dl-slip", function (el) { SC.download(el.getAttribute("data-name"), "tạo phiếu đổi trực (.xlsx) có chữ ký của hai người và người duyệt, rồi tải về máy."); });

  /* Nghỉ đã duyệt chưa điền: ca trống, máy gợi ý người thay */
  V.vacancy = function (v) {
    var key = "vac-" + v.id;
    var head = '<h3 class="req-h">' + esc(v.left) + " nghỉ · " + esc(v.date) + "</h3>" +
      kv([["Ca bị trống", SC.chip(v.shift) + " chỗ cọc " + (v.tier || "–")], ["Người nghỉ", esc(v.left)]]);
    if (ST.done[key]) return '<article class="req" data-key="' + key + '">' + head + doneNote(key) + "</article>";
    if (v.past) return '<article class="req" data-key="' + key + '">' + head + UI.banner("warn", "Ngày này đã qua, không điền được nữa.") + "</article>";
    var sel = v.cands[0] ? v.cands[0].staff : null;
    return '<article class="req req-vac" data-key="' + key + '">' + head +
      '<h4 class="sub-h">Người thay (máy gợi ý sẵn người phù hợp nhất)</h4>' +
      '<div data-chg="vac-pick" data-id="' + v.id + '">' + UI.cands(v.cands, "vac-" + v.id, sel) + "</div>" +
      '<div class="preview" id="vac-prev-' + v.id + '">' + vacPreview(v, sel) + "</div></article>";
  };
  function vacPreview(v, who) {
    var c = v.cands.filter(function (x) { return x.staff === who; })[0];
    if (!c) return "";
    var key = pend("vac-" + v.id, "Đã áp dụng. Đã báo cho " + c.staff + ".", "ghi ca " + v.shift + " " + v.date + " cho " + c.staff +
      ", đóng mục ca trống, lưu nhật ký sửa và báo cho " + c.staff + " trong ứng dụng.");
    return '<h4 class="sub-h">Xem trước: 1 ô thay đổi</h4>' + UI.diff([c.change]) + applyBar(key, "Áp dụng", c.errs);
  }
  SC.onChange("vac-pick", function (el, e) {
    var id = +el.getAttribute("data-id"), v = A.vacancies.filter(function (x) { return x.id === id; })[0];
    document.getElementById("vac-prev-" + id).innerHTML = vacPreview(v, e.target.value);
  });

  /* Ngày sự kiện còn thiếu người */
  V.gap = function (g) {
    var key = "gap-" + g.i + g.shift;
    var head = '<h3 class="req-h">' + esc(g.date) + " · tua " + g.shift + ": có " + g.have + "/" + g.need + " người</h3><p class=\"muted\">Ngày sự kiện</p>";
    if (ST.done[key]) return '<article class="req">' + head + doneNote(key) + "</article>";
    var sel = g.cands[0] ? g.cands[0].staff : null;
    return '<article class="req" data-key="' + key + '">' + head + '<h4 class="sub-h">Người bổ sung (máy gợi ý sẵn người phù hợp nhất)</h4>' +
      '<div data-chg="gap-pick" data-k="' + g.i + "|" + g.shift + '">' + UI.cands(g.cands, "gap-" + g.i + g.shift, sel) + "</div>" +
      '<div class="preview" id="gap-prev-' + g.i + g.shift + '">' + gapPreview(g, sel) + "</div></article>";
  };
  function gapPreview(g, who) {
    var c = g.cands.filter(function (x) { return x.staff === who; })[0];
    if (!c) return "";
    var key = pend("gap-" + g.i + g.shift, "Đã bổ sung. Đã báo cho " + c.staff + ".", "ghi ca " + g.shift + " " + g.date + " cho " + c.staff + " (làm thêm giờ, phần thừa vào sổ nghỉ bù) và báo cho người đó.");
    return UI.diff([c.change]) + applyBar(key, "Bổ sung vào tua", c.errs);
  }
  SC.onChange("gap-pick", function (el, e) {
    var k = el.getAttribute("data-k").split("|"), g = A.gaps.filter(function (x) { return String(x.i) === k[0] && x.shift === k[1]; })[0];
    document.getElementById("gap-prev-" + g.i + g.shift).innerHTML = gapPreview(g, e.target.value);
  });
  V.events = function () {
    var cap = '<p class="muted">Ngày sự kiện (ví dụ khách phòng tổng thống) cần nhiều người hơn ngày thường. Thêm hoặc bỏ ngày sự kiện ở mục điều kiện xếp lịch. ' +
      "Ở đây bổ sung người cho các ngày từ hôm nay trở đi còn thiếu; người bổ sung làm thêm giờ, phần thừa vào sổ nghỉ bù.</p>";
    if (!A.gaps.length) {
      return cap + UI.empty("calendar-check", "Không có ngày sự kiện nào còn thiếu người trong kỳ này.",
        A.upcoming_events.length ? "Các ngày sự kiện đã đủ người: " + A.upcoming_events.join(", ") + "." : "Khoa chưa nhập ngày sự kiện nào cho kỳ này.");
    }
    return cap + A.gaps.map(V.gap).join("");
  };

  /* Nghỉ đột xuất / đổi trực / sửa một ô (người xếp lịch ghi nhận) */
  V.replace = function (mode, pre) {
    mode = mode || "off";
    PRE = pre || null;
    var radios = UI.field({ type: "radios", name: "rp-mode", id: "rp-mode", label: "Tình huống", value: mode, options: [
      opt("off", "Nhân viên nghỉ đột xuất, cần người thay"), opt("swap", "Hai nhân viên đổi trực cho nhau"), opt("cell", "Sửa một ô (nâng cao)")] });
    return '<div class="replace" data-chg="rp-mode">' + radios + "</div><div id=\"rp-body\">" + replaceBody(mode) + "</div>";
  };
  SC.onChange("rp-mode", function (el, e) { if (e.target.name === "rp-mode") document.getElementById("rp-body").innerHTML = replaceBody(e.target.value); });
  var PRE = null;   /* điền sẵn người / ngày đang chọn trên lịch: {staff, i} */
  function isFuture(i) { return A.future.some(function (f) { return f.i === +i; }); }
  function replaceBody(mode) {
    if (!A.future.length) return UI.empty("calendar-x", "Kỳ này không còn ngày nào chưa qua.", "");
    var s0 = PRE && A.inpatient.indexOf(PRE.staff) >= 0 ? PRE.staff : A.inpatient[0];
    var i0 = PRE && isFuture(PRE.i) ? +PRE.i : A.future[0].i;
    if (mode === "off") {
      var first = Object.keys(A.off)[0], fs = first ? A.off[first] : null;
      var staff = PRE ? s0 : (fs ? fs.staff : s0), day = PRE ? i0 : (fs ? fs.i : A.future[0].i);
      return '<p class="muted">Dùng khi nhân viên báo nghỉ sau khi lịch đã chốt (ốm, việc gia đình…). Máy ghi mã nghỉ vào ngày đó và gợi ý người thay ca D/N bị trống. ' +
        "Nhân viên tự gửi yêu cầu nghỉ thì duyệt ở mục yêu cầu nghỉ chờ duyệt.</p>" +
        '<div class="form-row" data-chg="off-form">' +
        UI.field({ id: "off-staff", type: "select", label: "Nhân viên xin nghỉ", options: staffOpts(), value: staff }) +
        UI.field({ id: "off-day", type: "select", label: "Ngày nghỉ (từ hôm nay trở đi)", options: futureOpts(staff), value: day }) +
        UI.field({ id: "off-code", type: "select", label: "Loại nghỉ", options: codeOpts(A.leave_codes), value: "P" }) + "</div>" +
        '<div class="preview" id="off-prev">' + offPreview(staff, day, "P") + "</div>";
    }
    if (mode === "swap") {
      var sa = A.swap[s0] ? s0 : Object.keys(A.swap)[0];
      var preDay = PRE && sa === PRE.staff && isFuture(PRE.i) && /^(D|N|CN|AD)$/.test(cellOf(sa, PRE.i)) ? +PRE.i : null;
      return '<p class="muted">Dùng khi hai người thỏa thuận đổi trực trực tiếp với người xếp lịch. Người A đưa ca của mình cho người B. B có thể trả lại A một ca vào ngày khác, hoặc không trả ca. ' +
        "Nhân viên tự gửi yêu cầu trên app thì duyệt ở mục đổi ca chờ duyệt.</p>" + '<div id="sw-form">' + swapFormBody(sa, preDay) + "</div>";
    }
    return '<p class="muted">Ghi một mã bất kỳ vào một ô của lịch đã chốt. Chỉ dùng khi hai tình huống trên không phù hợp.</p>' +
      '<div class="form-row" data-chg="cell-form">' +
      UI.field({ id: "cell-staff", type: "select", label: "Nhân viên", options: staffOpts(), value: s0 }) +
      UI.field({ id: "cell-day", type: "select", label: "Ngày cần sửa (từ hôm nay trở đi)", options: futureOpts(s0), value: i0 }) +
      UI.field({ id: "cell-code", type: "select", label: "Mã ca hoặc mã nghỉ mới ghi vào ô", options: [opt("", "Để trống (nghỉ, không ghi mã)")].concat(codeOpts(A.valid_codes)), value: "P" }) + "</div>" +
      '<div class="preview" id="cell-prev">' + cellPreview(s0, i0, "P") + "</div>";
  }
  function offPreview(staff, i, code) {
    var cur = cellOf(staff, i), date = A.future.filter(function (f) { return f.i === +i; })[0].date;
    if (A.leave_codes.indexOf(cur) >= 0) return UI.banner("info", esc(staff) + " đã có mã nghỉ " + esc(cur) + " ngày " + esc(date) + ". Chọn ngày khác.");
    var change = { staff: staff, i: +i, date: date, before: cur, after: code };
    if (cur !== "D" && cur !== "N") {
      var key = pend("off-" + staff + i, "Đã áp dụng 1 ô. Đã báo cho " + staff + ".", "ghi mã " + code + " cho " + staff + " ngày " + date + ", lưu nhật ký sửa “" + staff + " nghỉ đột xuất (" + code + ")”.");
      return '<p class="muted">Ngày này ' + esc(staff) + " đang " + (cur ? "làm " + esc(cur) : "nghỉ") + ", không phải ca D/N nên không cần người thay.</p>" + UI.diff([change]) + applyBar(key, "Áp dụng", []);
    }
    var sample = A.off[staff + "|" + i];
    if (!sample) {
      return UI.banner("info", "Gợi ý người thay được tính sẵn cho 3 ca D/N đầu tiên từ hôm nay của mỗi người. Với ngày này, app thật tính ngay khi bạn chọn.",
        "Chưa có gợi ý tính sẵn") + UI.diff([change]);
    }
    return '<h4 class="sub-h">Người thay ca ' + esc(cur) + " ngày " + esc(date) + " (máy xếp người phù hợp nhất lên đầu)</h4>" +
      (code !== "P" ? '<p class="muted">Gợi ý tính sẵn với mã P; mã khác cho kết quả tương tự.</p>' : "") +
      '<div data-chg="off-pick" data-k="' + staff + "|" + i + '">' + UI.cands(sample.cands, "off-pick", sample.cands[0] && sample.cands[0].staff) + "</div>" +
      '<div id="off-pick-prev">' + offPickPreview(sample, change, sample.cands[0] && sample.cands[0].staff) + "</div>";
  }
  function offPickPreview(sample, change, who) {
    var c = sample.cands.filter(function (x) { return x.staff === who; })[0];
    var ch = [change].concat(c ? [c.change] : []);
    var names = ch.map(function (x) { return x.staff; }).join(", ");
    var key = pend("off-" + change.staff + change.i, "Đã áp dụng " + ch.length + " ô. Đã báo cho " + names + ".",
      "ghi " + ch.length + " ô vào " + A.period.label + ", lưu nhật ký sửa “" + change.staff + " nghỉ đột xuất (" + change.after + ")” và báo cho " + names + ".");
    return '<h4 class="sub-h">Xem trước: ' + ch.length + " ô thay đổi</h4>" + UI.diff(ch) + applyBar(key, "Áp dụng", c ? c.errs : []);
  }
  SC.onChange("off-form", function (el, e) {
    var staff = SC.ui.val("off-staff");
    if (e.target.id === "off-staff") {
      var sel = document.getElementById("off-day");
      sel.innerHTML = futureOpts(staff).map(function (o) { return '<option value="' + o.v + '">' + esc(o.t) + "</option>"; }).join("");
      var firstDN = A.future.filter(function (f) { return /^(D|N)$/.test(cellOf(staff, f.i)); })[0];
      if (firstDN) sel.value = firstDN.i;
    }
    document.getElementById("off-prev").innerHTML = offPreview(staff, SC.ui.val("off-day"), SC.ui.val("off-code"));
  });
  SC.onChange("off-pick", function (el, e) {
    var k = el.getAttribute("data-k").split("|"), sample = A.off[k[0] + "|" + k[1]];
    var change = { staff: k[0], i: +k[1], date: sample.date, before: sample.shift, after: SC.ui.val("off-code") || "P" };
    document.getElementById("off-pick-prev").innerHTML = offPickPreview(sample, change, e.target.value);
  });
  function swapFormBody(sa, ia, sb, ib) {
    var raw = rawAdj(), s = A.swap[sa];
    var daysA = A.future.filter(function (f) { return /^(D|N|CN|AD)$/.test(cellOf(sa, f.i)); });
    var fields = UI.field({ id: "sw-a", type: "select", label: "Người A (đưa ca)", options: staffOpts(), value: sa });
    if (!daysA.length) return '<div class="form-row" data-chg="sw-form">' + fields + "</div>" + UI.banner("info", esc(sa) + " không còn ca nào từ hôm nay trở đi trong kỳ này.");
    ia = ia != null ? +ia : daysA[0].i;
    var free = A.inpatient.filter(function (x) { return x !== sa && (!cellOf(x, ia) || cellOf(x, ia) === "AD"); });
    fields += UI.field({ id: "sw-da", type: "select", label: "Ca của A muốn đổi", options: daysA.map(function (f) { return opt(f.i, f.date + " · " + cellOf(sa, f.i)); }), value: ia });
    if (!free.length) return '<div class="form-row" data-chg="sw-form">' + fields + "</div>" + UI.banner("info", "Ngày này không còn ai rảnh để nhận ca của " + esc(sa) + ".");
    sb = sb && free.indexOf(sb) >= 0 ? sb : free[0];
    fields += UI.field({ id: "sw-b", type: "select", label: "Người B (nhận ca, chỉ người rảnh hoặc làm AD hôm đó)", options: free.map(function (x) {
      return opt(x, (A.labels[x] || x) + " · hôm đó " + (cellOf(x, ia) || "rảnh"));
    }), value: sb });
    var daysB = A.future.filter(function (f) { return f.i !== ia && /^(D|N|CN|AD)$/.test(cellOf(sb, f.i)); });
    fields += UI.field({ id: "sw-db", type: "select", label: "Ca B trả lại cho A", options: [opt("", "Không trả ca")].concat(daysB.map(function (f) { return opt(f.i, f.date + " · " + cellOf(sb, f.i)); })), value: ib == null ? "" : ib });
    var ch = SC.calc.swap(raw, sa, ia, sb, ib == null || ib === "" ? null : +ib);
    var lo = A.hours_range[0], hi = A.hours_range[1];
    var rows = [];
    [sa, sb].forEach(function (who) {
      var h0 = A.hours_now[who], h1 = SC.calc.hoursAfter(raw, who, ch);
      ch.filter(function (c) { return c.staff === who; }).forEach(function (c) {
        rows.push({ who: who, role: who === sa ? "A · đưa ca" : "B · nhận ca", day: c.date, before: c.before, after: c.after,
          h: h0 + "h → " + h1 + "h", ok: lo <= h1 && h1 <= hi });
      });
    });
    var tbl = UI.table([{ k: "who", t: "Nhân viên" }, { k: "role", t: "Vai trò" }, { k: "day", t: "Ngày" },
      { k: "before", t: "Ca trước", render: function (r) { return SC.chip(r.before); } }, { k: "after", t: "Ca sau", render: function (r) { return SC.chip(r.after); } },
      { k: "h", t: "Giờ kỳ này", render: function (r) { return esc(r.h) + (r.ok ? "" : ' <span class="newerr">' + icon("triangle-alert", 14) + "ngoài " + lo + "–" + hi + "h</span>"); } }],
      rows, { caption: "Bảng nhân viên đổi trực" });
    var exact = s && s.b === sb && s.i === ia && (ib == null || ib === "");
    var key = pend("sw-" + sa + ia + sb, "Đã áp dụng " + ch.length + " ô. Đã báo cho " + sa + ", " + sb + ".",
      "ghi " + ch.length + " ô vào " + A.period.label + ", lưu nhật ký sửa “Đổi trực " + sa + (ib ? " ⇄ " : " → ") + sb + "” và báo cho hai người.");
    var check = exact ? applyBar(key, "Áp dụng", s.errs) : UI.banner("info", "Bản xem thử chỉ tính sẵn lỗi mới cho gợi ý đầu tiên (người rảnh đầu tiên, không trả ca). App thật kiểm tra ngay khi bạn chọn.", "Kiểm tra lỗi mới") +
      '<div class="req-acts"><button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '">' + icon("check", 16) + "<span>Áp dụng</span></button></div>";
    return '<div class="form-row" data-chg="sw-form">' + fields + '</div><h4 class="sub-h">Bảng nhân viên đổi trực</h4>' + tbl + check;
  }
  SC.onChange("sw-form", function (el, e) {
    var id = e.target.id, sa = SC.ui.val("sw-a");
    var ia = id === "sw-a" ? null : SC.ui.val("sw-da"), sb = id === "sw-a" || id === "sw-da" ? null : SC.ui.val("sw-b");
    var ib = id === "sw-db" ? SC.ui.val("sw-db") : null;
    document.getElementById("sw-form").innerHTML = swapFormBody(sa, ia, sb, ib === "" ? null : ib);
  });
  function cellPreview(staff, i, code) {
    var cur = cellOf(staff, i), date = A.future.filter(function (f) { return f.i === +i; })[0].date;
    if ((cur || "") === (code || "")) return UI.banner("info", "Mã mới giống mã đang có. Chọn mã khác.");
    var key = pend("cell-" + staff + i, "Đã áp dụng 1 ô. Đã báo cho " + staff + ".", "ghi " + (code || "ô trống") + " cho " + staff + " ngày " + date + ", lưu nhật ký sửa “Sửa ô sau chốt”.");
    return UI.diff([{ staff: staff, i: +i, date: date, before: cur, after: code }]) +
      UI.banner("info", "App thật kiểm tra lỗi quy tắc bắt buộc mới ngay khi chọn; bản xem thử không chạy bộ kiểm tra.", "Kiểm tra lỗi mới") +
      '<div class="req-acts"><button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '">' + icon("check", 16) + "<span>Áp dụng</span></button></div>";
  }
  SC.onChange("cell-form", function (el, e) {
    var staff = SC.ui.val("cell-staff");
    if (e.target.id === "cell-staff") {
      var sel = document.getElementById("cell-day"), v = sel.value;
      sel.innerHTML = futureOpts(staff).map(function (o) { return '<option value="' + o.v + '">' + esc(o.t) + "</option>"; }).join("");
      sel.value = v;
    }
    document.getElementById("cell-prev").innerHTML = cellPreview(staff, SC.ui.val("cell-day"), SC.ui.val("cell-code"));
  });

  /* Nghỉ nhiều ngày: máy gợi ý người thay cho từng ca D/N bị trống (dm.replan) */
  V.multi = function (pre) {
    var s0 = pre && A.multi[pre] ? pre : Object.keys(A.multi)[0];
    if (!s0) return UI.empty("calendar-x", "Kỳ này không còn ngày nào chưa qua.", "");
    return '<p class="muted">Dùng khi một người nghỉ nhiều ngày liền. Máy ghi mã nghỉ cho cả khoảng ngày, rồi với mỗi ca D/N bị trống chọn một người thay phù hợp nhất ' +
      "(ít lỗi, cùng cọc, giờ gần định mức). Các ô khác của lịch giữ nguyên. Xem bảng trước/sau rồi mới áp dụng.</p>" +
      '<div id="mx-form">' + multiBody(s0) + "</div>";
  };
  function multiBody(staff, d0, d1, code) {
    var s = A.multi[staff];
    d0 = d0 != null ? +d0 : (s ? s.i0 : A.future[0].i);
    d1 = d1 != null ? +d1 : (s ? s.i1 : d0);
    code = code || "P";
    var to = A.future.filter(function (f) { return f.i >= d0; });
    return '<div class="form-row" data-chg="mx-form">' +
      UI.field({ id: "mx-staff", type: "select", label: "Người xin nghỉ", options: staffOpts(), value: staff }) +
      UI.field({ id: "mx-d0", type: "select", label: "Từ ngày", options: A.future.map(function (f) { return opt(f.i, f.date); }), value: d0 }) +
      UI.field({ id: "mx-d1", type: "select", label: "Đến ngày", options: to.map(function (f) { return opt(f.i, f.date); }), value: d1 }) +
      UI.field({ id: "mx-code", type: "select", label: "Loại nghỉ", options: codeOpts(A.leave_codes), value: code }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Máy đề xuất", "mx-run", { kind: "primary", icon: "wand-sparkles" }) + "</div><div id=\"mx-out\" aria-live=\"polite\"></div>";
  }
  SC.onChange("mx-form", function (el, e) {
    var id = e.target.id;
    var staff = SC.ui.val("mx-staff");
    if (id === "mx-staff") { document.getElementById("mx-form").innerHTML = multiBody(staff); return; }
    document.getElementById("mx-form").innerHTML = multiBody(staff, SC.ui.val("mx-d0"), Math.max(+SC.ui.val("mx-d0"), +SC.ui.val("mx-d1")), SC.ui.val("mx-code"));
  });
  SC.on("mx-run", function () {
    var staff = SC.ui.val("mx-staff"), d0 = +SC.ui.val("mx-d0"), d1 = +SC.ui.val("mx-d1"), code = SC.ui.val("mx-code");
    var out = document.getElementById("mx-out"), s = A.multi[staff];
    SC.loading(out, "Máy đang tìm người thay…", 700, function () {
      if (!s || s.i0 !== d0 || s.i1 !== d1 || code !== "P") {
        out.innerHTML = UI.banner("info", "Đề xuất được tính sẵn cho 3 ngày bắt đầu từ ca D/N đầu tiên của mỗi người, mã P" +
          (s ? " (với " + esc(staff) + ": " + esc(s.d0) + " – " + esc(s.d1) + ")" : "") + ". Với khoảng ngày khác, app thật chạy dm.replan ngay khi bấm.", "Chưa có đề xuất tính sẵn") +
          (s ? '<div class="req-acts">' + UI.btn("Dùng khoảng ngày có sẵn", "mx-sample", { icon: "calendar-range" }) + "</div>" : "");
        return;
      }
      var people = s.names.length;
      if (!s.changes.length) { out.innerHTML = UI.banner("info", esc(staff) + " đã có mã " + code + " ở các ngày này. Không cần đổi."); return; }
      var key = pend("mx-" + staff, "Đã áp dụng " + s.changes.length + " ô. Đã báo cho " + s.names.join(", ") + ".",
        "ghi " + s.changes.length + " ô vào " + A.period.label + " với lý do “Nghỉ nhiều ngày (máy gợi ý người thay)” và báo cho " + s.names.join(", ") + ".");
      out.innerHTML = '<p class="muted">Máy đổi ' + s.changes.length + " ô của " + people + " người (càng ít càng tốt). Mỗi ca D/N bị trống được giao cho một người phù hợp nhất.</p>" +
        UI.diff(s.changes) + applyBar(key, "Áp dụng đề xuất", s.errs);
    });
  });
  SC.on("mx-sample", function () {
    var staff = SC.ui.val("mx-staff"), s = A.multi[staff];
    document.getElementById("mx-form").innerHTML = multiBody(staff, s.i0, s.i1, "P");
    SC.acts["mx-run"]();
  });

  /* CN bị gọi vào trực N */
  V.callIn = function () {
    var cap = '<p class="muted">Khi đông bệnh nhân, người trực CN (gọi tại nhà) bị gọi vào làm ca N. Ghi nhận ở đây: ô đổi thành N, tô xanh, tính giờ như ca N; người đó vẫn là người CN của ngày ' +
      "và không tính vào số người tua N. Ghi nhận được cho hôm nay hoặc ngày đã qua của kỳ.</p>";
    var done = A.called.length ? '<h4 class="sub-h">Đã ghi nhận trong ' + esc(A.period.label) + ": " + A.called.length + " lần</h4><ul class=\"list\">" +
      A.called.map(function (c) { return "<li><span>" + esc(c.date) + " · " + esc(c.staff) + " trực CN, bị gọi vào làm N</span>" + UI.btn("Bỏ ghi nhận", "uncall", { data: { s: c.staff, d: c.date } }) + "</li>"; }).join("") + "</ul>" : "";
    if (!A.calls.length) return cap + done + UI.empty("phone-call", "Chưa có ngày nào (từ đầu kỳ đến hôm nay) có người đang trực CN để ghi nhận.", "");
    var first = A.calls[0];
    return cap + done + '<div class="form-row" data-chg="call-form">' +
      UI.field({ id: "call-pick", type: "select", label: "Ngày và người trực CN bị gọi vào", options: A.calls.map(function (c, k) { return opt(k, c.date + " · " + c.staff + " trực CN"); }), value: 0 }) +
      UI.field({ id: "call-reason", label: "Lý do", optional: true, placeholder: "vd. Đông sản phụ chuyển dạ", hint: "Ghi vào nhật ký sửa." }) + "</div>" +
      '<div id="call-prev">' + callPreview(first) + "</div>";
  };
  function callPreview(c) {
    var key = pend("call-" + c.staff + c.i, "Đã ghi nhận " + c.staff + " trực CN bị gọi vào làm N ngày " + c.date.slice(-5) + ". Đã báo cho " + c.staff + ".",
      "đổi ô CN của " + c.staff + " ngày " + c.date + " thành N (tô xanh, tính giờ như ca N), ghi nhật ký và đếm số lần bị gọi.");
    return UI.newErrs(c.errs, "call-ok-" + c.i) + '<div class="req-acts"><button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '"' +
      (c.errs.length ? ' data-cb="call-ok-' + c.i + '" disabled' : "") + ">" + icon("phone-call", 16) + "<span>Ghi nhận gọi vào trực N</span></button></div>";
  }
  SC.onChange("call-form", function (el, e) {
    if (e.target.id !== "call-pick") return;
    document.getElementById("call-prev").innerHTML = callPreview(A.calls[+e.target.value]);
  });
  SC.on("uncall", function (el) { SC.sim("Đã bỏ ghi nhận " + el.getAttribute("data-s") + " ngày " + el.getAttribute("data-d"), "đổi ô về CN và ghi nhật ký."); });
  V.callCounts = function () {
    var c = A.call_counts || {}, ks = Object.keys(c);
    return ks.length ? '<p class="muted">Số lần bị gọi trong năm: ' + ks.sort().map(function (k) { return esc(k) + " " + c[k]; }).join(", ") + ".</p>" : "";
  };
  V.lockedRoster = function (me) {
    return UI.rosterLegend() + '<div class="roster-host">' + UI.roster(A.roster_html, me) + "</div>";
  };

  // ============================== Yêu cầu nghỉ chờ duyệt ==============================
  V.leaveReq = function (r) {
    var key = "leave-" + r.id;
    var vac = r.period && r.period.locked ? r.affected.filter(function (a) { return a.code === "D" || a.code === "N"; }).length : 0;
    PENDING[key] = { done: "Đã duyệt nghỉ cho " + r.staff + ". " + (vac ? vac + " ca bị trống, chọn người thay ở mục ca trống do nghỉ." : ""),
      what: r.period ? (r.period.locked ? "điền " + r.code + " vào " + r.period.label + " (đã chốt), báo cho " + r.staff + (vac ? " và tạo " + vac + " mục ca trống để chọn người thay." : ".")
        : "điền " + r.code + " vào " + r.period.label + " (Nháp) và báo cho " + r.staff + ".") : "ghi trạng thái Đã duyệt; khi tạo kỳ chứa ngày nghỉ, nhập ngày nghỉ vào bảng." };
    PENDING[key + "-rj"] = { done: "Đã từ chối. " + r.staff + " đã nhận thông báo.", what: "ghi trạng thái Từ chối kèm ghi chú và báo cho " + r.staff + " trong ứng dụng." };
    var head = '<h3 class="req-h">' + esc(r.staff) + " xin " + esc(r.label || r.code) + " · " + esc(r.range) + "</h3>" +
      '<p class="req-tags">' + SC.chip(r.code) + (r.late ? UI.pill("Gửi muộn", "late", "clock") : "") + '<span class="muted">Gửi ' + esc(r.created) + "</span></p>";
    if (ST.done[key] || ST.done[key + "-rj"]) return '<article class="req">' + head + doneNote(ST.done[key] ? key : key + "-rj") + "</article>";
    return '<article class="req req-leave" data-key="' + key + '">' + head +
      kv([["Lý do", esc(r.reason)], ["Kỳ", r.period ? esc(r.period.label) + " · " + (r.period.locked ? "Đã chốt" : "Nháp") : "chưa tạo"],
        ["Ca bị ảnh hưởng", r.affected.length ? chips(r.affected) : ""]]) +
      (r.warnings || []).map(function (w) { return UI.banner("warn", SC.md(w)); }).join("") +
      UI.field({ id: "ln-" + r.id, label: "Ghi chú cho " + esc(r.staff), optional: true }) +
      '<div class="req-acts"><button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '">' + icon("check", 16) + "<span>Duyệt</span></button>" +
      '<button type="button" class="btn btn-secondary" data-act="apply" data-key="' + key + '-rj">' + icon("x", 16) + "<span>Từ chối</span></button></div></article>";
  };
  V.leaveConsequence = function (r) {
    var vac = r.period && r.period.locked ? r.affected.filter(function (a) { return a.code === "D" || a.code === "N"; }) : [];
    return vac.length ? "Duyệt: ca " + vac.map(function (a) { return a.code + " " + a.date; }).join(", ") + " thành ca trống, cần chọn người thay."
      : r.period ? "Duyệt: ghi mã " + r.code + " vào " + r.period.label + "." : "Duyệt: kỳ chứa ngày nghỉ chưa được tạo.";
  };
  V.leavesDone = function () {
    var rows = D.leaves_done.map(function (r) { return { staff: r.staff, range: r.range, code: r.code, res: r.status === "approved" ? "Đã duyệt" : "Từ chối", by: r.decided_by, note: r.note }; });
    ST.decided.forEach(function (d) { rows.unshift({ staff: "", range: "", code: "", res: d.text, by: "Bạn (bản xem thử)", note: "" }); });
    return UI.table([{ k: "staff", t: "Mã NV" }, { k: "range", t: "Ngày" }, { k: "code", t: "Loại", render: function (r) { return r.code ? SC.chip(r.code) : ""; } },
      { k: "res", t: "Kết quả" }, { k: "by", t: "Người duyệt" }, { k: "note", t: "Ghi chú" }], rows, { caption: "Đã xử lý",
      empty: UI.empty("check-check", "Chưa có yêu cầu nào được xử lý.", "") });
  };

  // ============================== Kỳ lịch: danh sách, tạo kỳ ==============================
  V.periods = function (dept, o) {
    o = o || {};
    var ps = SC.periodsOf(dept), r = SC.rules(dept);
    var list = ps.length ? UI.table([
      { k: "label", t: "Kỳ", render: function (p) { return "<strong>" + esc(p.label) + "</strong><br><span class=\"muted\">" + esc(p.range) + "</span>"; } },
      { k: "st", t: "Trạng thái", render: function (p) { return (p.locked && !ST.unlocked[p.id]) || ST.locked[p.id] ? UI.pill("Đã chốt", "ok", "lock") : UI.pill("Nháp", "draft", "square-pen"); } },
      { k: "prev", t: "Kỳ trước", render: function (p) { return esc(p.prev || "–"); } }, { k: "next", t: "Kỳ sau", render: function (p) { return esc(p.next || "–"); } },
      { k: "by", t: "Người chốt", render: function (p) { return esc(p.locked_by || "–"); } }, { k: "at", t: "Lúc chốt", render: function (p) { return esc(p.locked_at || "–"); } },
      { k: "go", t: "", render: function (p) { return UI.btn(p.locked ? "Mở để xem" : "Mở để xếp/sửa", o.openAct || "open-period", { kind: p.locked ? "" : "primary", data: { pid: p.id } }); } },
    ], ps, { caption: "Các kỳ lịch" }) : UI.empty("calendar-plus", "Chưa có kỳ nào. Tạo kỳ đầu tiên ở dưới.", "Kỳ mới ở trạng thái Nháp. Nhân viên chưa thấy cho đến khi chốt.");
    return (o.noList ? "" : list) + V.createPeriod(dept);
  };
  V.createPeriod = function (dept) {
    var r = SC.rules(dept), nd = r.next_period, sn = r.staff_names;
    return blk("Tạo kỳ mới", '<div data-chg="ky-mode">' + UI.field({ id: "ky-mode", type: "radios", name: "ky-mode", label: "Cách tạo", value: "next", options: [
      opt("next", "Kỳ kế tiếp (" + nd[0] + " – " + nd[1] + "), nối tiếp danh sách nhân sự của kỳ gần nhất"),
      opt("file", "Từ file Excel đúng mẫu của khoa (.xlsx, tối đa 5 MB)"),
      opt("syn", "Nhân sự giả lập (" + sn[0] + "1–4, " + sn[1] + "1–12, HC1–7, OUT1–5), chọn ngày bắt đầu và kết thúc")] }) + "</div>" +
      '<div id="ky-extra"></div><div class="req-acts">' + UI.btn("Tạo kỳ mới", "create-period", { kind: "primary", icon: "calendar-plus", data: { dept: dept } }) +
      '<span class="muted">Kỳ mới ở trạng thái Nháp. Nhân viên chưa thấy cho đến khi chốt.</span></div>', { icon: "calendar-plus", cls: "create-period" });
  };
  SC.onChange("ky-mode", function (el, e) {
    var m = e.target.value, x = document.getElementById("ky-extra");
    var nd = SC.rules(SC.session.dept).next_period;
    function toIso(s) { var p = s.split("/"); return p[2] + "-" + p[1] + "-" + p[0]; }
    x.innerHTML = m === "file" ? UI.field({ id: "ky-file", type: "file", label: "File lịch (.xlsx)", accept: ".xlsx" })
      : m === "syn" ? '<div class="form-row">' + UI.field({ id: "ky-s", type: "date", label: "Ngày bắt đầu", value: toIso(nd[0]) }) +
        UI.field({ id: "ky-e", type: "date", label: "Ngày kết thúc", value: toIso(nd[1]) }) + "</div>" : "";
  });
  SC.on("create-period", function (el) {
    var dept = el.getAttribute("data-dept"), r = SC.rules(dept), m = (SC.qs('input[name="ky-mode"]:checked') || {}).value || "next";
    if (m === "file") {
      var f = document.getElementById("ky-file");
      if (!f || !f.files.length) { UI.setError("ky-file", "Chưa chọn file. Bấm chọn tệp để chọn file .xlsx."); return; }
      SC.sim("Đã tạo kỳ từ " + f.files[0].name, "đọc file theo mẫu của khoa, tạo kỳ Nháp rồi mở bảng để bấm “Xếp lịch giúp tôi”.");
      return;
    }
    if (m === "syn") {
      var s = SC.ui.val("ky-s"), e = SC.ui.val("ky-e");
      if (!s || !e || e < s) { UI.setError("ky-e", "Ngày kết thúc phải từ ngày bắt đầu trở đi."); return; }
    }
    SC.sim("Đã tạo kỳ mới " + (m === "next" ? "(" + r.next_period[0] + " – " + r.next_period[1] + ")" : ""),
      "tạo kỳ Nháp, chép danh sách nhân sự, rồi mở bảng để bấm “Xếp lịch giúp tôi” cho khối nội trú.");
  });

  // ============================== Giờ thừa, nghỉ bù ==============================
  V.overtime = function (dept, o) {
    o = o || {};
    if (!SC.isSan(dept)) {
      return UI.banner("info", UI.otHow(SC.rules(dept).deadline_month)) + UI.empty("scale", "Chưa có kỳ nào được chốt.", "Nhập số dư đầu nếu khoa đã có sổ ghi nợ từ trước, sau khi khoa có kỳ lịch.");
    }
    var OT = D.overtime, drafts = !!ST.otDrafts, t = drafts ? OT.drafts : OT.locked;
    var late = t.rows.filter(function (r) { return r.overdue; });
    var picks = ST.otPick || t.rows.slice(0, 3).map(function (r) { return r.staff; });
    var who = ST.otWho || (t.rows[0] && t.rows[0].staff);
    var row = t.rows.filter(function (r) { return r.staff === who; })[0];
    var chart = UI.lineChart(t.cols, t.rows.filter(function (r) { return picks.indexOf(r.staff) >= 0; }).map(function (r) { return { name: r.staff, values: r.vals }; }),
      { title: "Số dư giờ thừa cuối mỗi kỳ (giờ)" });
    return '<div class="ot">' + UI.banner("info", UI.otHow(OT.deadline), "Cách tính") +
      '<p class="muted">Sổ ghi nợ giờ theo người. Dương: làm thừa giờ, được nghỉ bù (NB). Âm: còn nợ giờ.</p>' +
      UI.field({ id: "ot-drafts", type: "switch", label: "Tính cả kỳ Nháp (dự kiến)", value: drafts }) +
      '<div class="ot-grid"><div class="ot-table">' + UI.otTable(t) +
      (late.length ? UI.banner("warn", "Có giờ thừa quá hạn nghỉ bù: " + late.map(function (r) { return esc(r.staff + " " + r.overdue); }).join(", ") +
        ". Xếp nghỉ bù (NB), hoặc ghi điều chỉnh tay theo quyết định của khoa.") : "") + "</div>" +
      '<div class="ot-chart"><fieldset class="fld picks" data-chg="ot-picks"><legend>Người trên biểu đồ (tối đa 5)</legend>' +
      t.rows.map(function (r) { var on = picks.indexOf(r.staff) >= 0; return '<label><input type="checkbox" value="' + esc(r.staff) + '"' + (on ? " checked" : "") + (!on && picks.length >= 5 ? " disabled" : "") + "><span>" + esc(r.staff) + "</span></label>"; }).join("") +
      "</fieldset>" + chart + "</div></div>" +
      '<details class="more"' + (o.openDetail ? " open" : "") + "><summary>Chi tiết từng kỳ của một người</summary>" +
      '<div data-chg="ot-who">' + UI.field({ id: "ot-who", type: "select", label: "Mã NV", options: t.rows.map(function (r) { return r.staff; }), value: who }) + "</div>" +
      (row ? UI.otDetail(row) : "") + "</details>" + V.otForms() + "</div>";
  };
  SC.onChange("ot-drafts", function () {});
  document.addEventListener("change", function (e) {
    if (e.target.id === "ot-drafts") { ST.otDrafts = e.target.checked; rerender(); }
  });
  SC.onChange("ot-picks", function (el) {
    ST.otPick = SC.qsa('input[type="checkbox"]:checked', el).map(function (x) { return x.value; }).slice(0, 5);
    rerender();
  });
  SC.onChange("ot-who", function (el, e) { ST.otWho = e.target.value; rerender(); });
  V.otForms = function () {
    var OT = D.overtime, adj = OT.adjustments;
    return '<div class="ot-forms">' +
      blk("Số dư đầu", '<p class="muted">Số dư giờ thừa trước kỳ đã chốt đầu tiên (lấy từ sổ ghi nợ của khoa). Âm nếu còn nợ giờ. 0 = xóa.</p>' +
        UI.field({ id: "ot-open-who", type: "select", label: "Mã NV", options: OT.staff }) +
        UI.field({ id: "ot-open-h", type: "number", label: "Số giờ", value: 0, min: -400, max: 400, step: 1 }) +
        UI.field({ id: "ot-open-note", label: "Ghi chú", placeholder: "vd. Theo sổ ghi nợ tháng 11/2026", optional: true }) +
        '<div class="req-acts">' + UI.btn("Lưu số dư đầu", "ot-open", { kind: "primary", icon: "save" }) + "</div>", { cls: "ot-form" }) +
      blk("Điều chỉnh tay", '<p class="muted">Cộng hoặc trừ số dư ở cuối một kỳ đã chốt, ví dụ quy ra tiền hoặc xóa giờ quá hạn theo quyết định của khoa. Bắt buộc ghi lý do.</p>' +
        UI.field({ id: "ot-adj-who", type: "select", label: "Mã NV", options: OT.staff }) +
        UI.field({ id: "ot-adj-p", type: "select", label: "Kỳ", options: OT.locked_periods }) +
        UI.field({ id: "ot-adj-h", type: "number", label: "Số giờ (âm để trừ)", value: 0, min: -400, max: 400, step: 1 }) +
        UI.field({ id: "ot-adj-r", label: "Lý do", placeholder: "vd. Quy ra tiền 16h theo quyết định ngày …", required: true }) +
        '<div class="req-acts">' + UI.btn("Thêm điều chỉnh", "ot-adj", { kind: "primary", icon: "plus" }) + "</div>", { cls: "ot-form" }) +
      (adj.length ? '<details class="more"><summary>Các điều chỉnh tay (' + adj.length + ")</summary>" + adj.map(function (a) {
        return "<p>" + esc(a.staff + " · " + a.period + " · " + SC.signed(a.hours) + " · " + a.reason + " · " + a.by + ", " + a.at) + " " + UI.btn("Xóa", "ot-adj-rm") + "</p>";
      }).join("") + "</details>" : "") + "</div>";
  };
  SC.on("ot-open", function () {
    var who = SC.ui.val("ot-open-who"), h = +SC.ui.val("ot-open-h");
    if (isNaN(h) || h < -400 || h > 400) { UI.setError("ot-open-h", "Số giờ phải từ -400 đến 400."); return; }
    SC.sim("Đã lưu số dư đầu của " + who + ": " + SC.signed(h), "ghi số dư đầu vào sổ ghi nợ và tính lại số dư các kỳ sau.");
  });
  SC.on("ot-adj", function () {
    var who = SC.ui.val("ot-adj-who"), h = +SC.ui.val("ot-adj-h"), r = (SC.ui.val("ot-adj-r") || "").trim();
    if (!h) { UI.setError("ot-adj-h", "Nhập số giờ khác 0."); return; }
    if (!r) { UI.setError("ot-adj-r", "Ghi lý do điều chỉnh."); return; }
    SC.sim("Đã ghi điều chỉnh " + SC.signed(h) + " cho " + who, "cộng " + SC.signed(h) + " vào số dư cuối " + SC.ui.val("ot-adj-p") + " với lý do “" + r + "”.");
  });
  SC.on("ot-adj-rm", function () { SC.sim("Đã xóa điều chỉnh", "xóa dòng điều chỉnh và tính lại số dư."); });

  // ============================== Nhân sự ==============================
  V.staff = function (dept, o) {
    o = o || {};
    if (!SC.isSan(dept)) return UI.empty("users", SC.dept(dept).label + " chưa có kỳ lịch nào.", "Danh sách nhân sự lấy từ file Excel hoặc kỳ trước. Tạo kỳ ở mục kỳ lịch trước.");
    var S = D.staff;
    var table = UI.table([{ k: "block", t: "Khối" }, { k: "code", t: "Mã NV", render: function (r) { return o.personAct ? '<button type="button" class="link" data-act="' + o.personAct + '" data-code="' + esc(r.code) + '">' + esc(r.code) + "</button>" : "<strong>" + esc(r.code) + "</strong>"; } },
      { k: "title", t: "Chức danh" }, { k: "kind", t: "Loại" }, { k: "tua", t: "Tua", num: true }, { k: "coc", t: "Cọc", num: true },
      { k: "account", t: "Tài khoản" }, { k: "year", t: "Năm vào làm", num: true }].concat(o.extraCols || []), S.rows, { caption: "Danh sách nhân sự " + S.period });
    var codes = S.rows.map(function (r) { return r.code; });
    var id = SC.uid("ns");
    var pick = ST.nsPick || codes[0];
    return '<p class="muted">Danh sách nhân sự của từng kỳ lấy từ file Excel hoặc từ kỳ trước. Sửa ở kỳ Nháp; kỳ tạo sau nối tiếp danh sách của kỳ gần nhất. ' +
      "Thứ tự dòng quyết định tua và cọc: Lead mở đầu một tua, người nội trú sau Lead thuộc tua đó, lần lượt cọc 2, 3, 4.</p>" +
      kv([["Kỳ Nháp đang sửa", esc(S.period)]]) + table + (o.noForms ? "" : '<div class="ns-tabs" data-tabs>' + SC.tabsHtml(id, [{ key: "sua", label: "Sửa một người", icon: "user-cog" }, { key: "them", label: "Thêm người", icon: "user-plus" }], "sua") +
      SC.panelHtml(id, "sua", "sua", '<div id="ns-edit">' + staffEdit(pick) + "</div>") + SC.panelHtml(id, "them", "sua", staffAdd("member")) + "</div>");
  };
  function staffEdit(code) {
    var S = D.staff, r = S.rows.filter(function (x) { return x.code === code; })[0];
    var warns = S.remove_warn[code] || [];
    var cb = SC.uid("rm");
    return '<div data-chg="ns-pick">' + UI.field({ id: "ns-pick", type: "select", label: "Người", options: S.rows.map(function (x) {
      return opt(x.code, x.code + " · " + x.kind + (x.coc ? " · tua " + x.tua + " cọc " + x.coc : ""));
    }), value: code }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Lên một dòng", "ns-move", { icon: "arrow-up", data: { d: "lên" } }) + UI.btn("Xuống một dòng", "ns-move", { icon: "arrow-down", data: { d: "xuống" } }) + "</div>" +
      '<div class="form-row">' + UI.field({ id: "ns-title", label: "Chức danh", value: r.title }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Lưu chức danh", "ns-title") + "</div>" +
      '<div class="form-row">' + UI.field({ id: "ns-year", type: "number", label: "Năm vào làm (để cộng phép thâm niên)", value: r.year || D.year, min: 1960, max: D.year }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Lưu năm vào làm", "ns-year") + (r.year ? UI.btn("Xóa năm vào làm", "ns-year-clear", { kind: "ghost" }) : "") + "</div>" +
      blk("Bỏ " + code + " khỏi danh sách của " + S.period_label, (warns.length ? '<ul class="msgs is-warn">' + warns.map(function (w) { return "<li>" + icon("triangle-alert", 14) + "<span>" + SC.md(w) + "</span></li>"; }).join("") + "</ul>" : "") +
        UI.field({ id: cb, type: "checkbox", label: "Tôi muốn bỏ " + code + " khỏi danh sách của kỳ này." }) +
        '<div class="req-acts"><button type="button" class="btn btn-danger" data-act="ns-remove" data-code="' + esc(code) + '" data-cb="' + cb + '" disabled>' + icon("user-minus", 16) + "<span>Bỏ " + esc(code) + "</span></button></div>", { cls: "danger-zone" });
  }
  function staffAdd(kind) {
    var S = D.staff, sug = S.suggest[kind] || "";
    var codes = S.rows.map(function (r) { return r.code; });
    return '<div data-chg="ns-kind">' + UI.field({ id: "ns-kind", type: "select", label: "Loại", options: Object.keys(S.kinds).map(function (k) { return opt(k, S.kinds[k]); }), value: kind }) + "</div>" +
      (sug ? "" : UI.banner("warn", "Bộ quy tắc của khoa không còn mã nào cho loại này (ví dụ dự phòng chỉ có OUT4, OUT5). Nhờ nhóm sửa bộ quy tắc nếu khoa cần thêm.")) +
      '<div class="form-row">' + UI.field({ id: "ns-code", label: "Mã NV", value: sug, hint: "Mã giả lập, không dùng tên thật. Mã quyết định loại nhân sự theo bộ quy tắc của khoa (ví dụ NV13 là nội trú)." }) +
      UI.field({ id: "ns-ttl", label: "Chức danh", placeholder: "vd. Hs" }) + "</div>" +
      UI.field({ id: "ns-after", type: "select", label: "Thêm vào sau dòng", options: ["(đầu danh sách)"].concat(codes), value: codes[codes.length - 1], hint: "Thành viên nội trú thêm sau Lead hoặc sau thành viên của tua muốn vào." }) +
      '<div class="req-acts">' + UI.btn("Thêm người", "ns-add", { kind: "primary", icon: "user-plus" }) + "</div>" +
      '<p class="muted">Sau khi thêm, gán tài khoản cho mã mới ở trang quản trị “Gán vai trò” (nếu người đó cần xem lịch).</p>';
  }
  SC.onChange("ns-pick", function (el, e) { ST.nsPick = e.target.value; document.getElementById("ns-edit").innerHTML = staffEdit(e.target.value); });
  SC.onChange("ns-kind", function (el, e) { el.parentNode.innerHTML = staffAdd(e.target.value); });
  SC.on("ns-move", function (el) { var c = SC.ui.val("ns-pick"); SC.sim("Đã chuyển " + c + " " + el.getAttribute("data-d"), "đổi thứ tự dòng trong danh sách kỳ Nháp (thứ tự quyết định tua và cọc)."); });
  SC.on("ns-title", function () { var c = SC.ui.val("ns-pick"); SC.sim("Đã đổi chức danh của " + c, "lưu chức danh mới “" + SC.ui.val("ns-title") + "” vào danh sách kỳ Nháp."); });
  SC.on("ns-year", function () {
    var c = SC.ui.val("ns-pick"), y = +SC.ui.val("ns-year");
    if (!(y >= 1960 && y <= D.year)) { UI.setError("ns-year", "Năm vào làm phải từ 1960 đến " + D.year + "."); return; }
    SC.sim("Đã lưu năm vào làm của " + c + ": " + y, "lưu năm vào làm để cộng phép thâm niên.");
  });
  SC.on("ns-year-clear", function () { SC.sim("Đã xóa năm vào làm của " + SC.ui.val("ns-pick"), "xóa năm vào làm (không cộng phép thâm niên)."); });
  SC.on("ns-remove", function (el) { var c = el.getAttribute("data-code"); SC.sim("Đã bỏ " + c + " khỏi danh sách " + D.staff.period_label, "bỏ dòng của " + c + " ở kỳ Nháp. Bấm Xếp lịch lại nếu cần."); });
  SC.on("ns-add", function () {
    var code = (SC.ui.val("ns-code") || "").trim();
    if (!code) { UI.setError("ns-code", "Nhập mã NV."); return; }
    if (D.staff.rows.some(function (r) { return r.code.toLowerCase() === code.toLowerCase(); })) { UI.setError("ns-code", "Mã " + code + " đã có trong danh sách. Chọn mã khác."); return; }
    SC.sim("Đã thêm " + code + " vào " + D.staff.period_label, "thêm dòng mới vào danh sách kỳ Nháp. Bấm Xếp lịch lại để máy xếp ca cho người mới.");
  });

  // ============================== Nhập / xuất Excel ==============================
  V.excel = function (dept) {
    var ps = SC.periodsOf(dept);
    var dl1 = ps.length ? '<div data-chg="ex-p">' + UI.field({ id: "ex-pid", type: "select", label: "Kỳ", options: ps.map(function (p) { return opt(p.id, p.label + " · " + (p.locked ? "Đã chốt" : "Nháp")); }), value: ps[0].id }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Tải file Excel", "ex-xlsx", { kind: "primary", icon: "file-spreadsheet" }) + UI.btn("Tải bảng dài (.csv)", "ex-csv", { icon: "file-text" }) + "</div>" +
      '<p class="muted">Excel: đúng mẫu của khoa, thêm sheet Kiem_tra (lỗi, cảnh báo), Thong_ke (giờ, số ca, số lần CN bị gọi) và Ghi_no (sổ giờ thừa, nghỉ bù). Kỳ Nháp có chữ NHAP ở tên file.</p>' +
      '<p class="muted">CSV: mỗi dòng một người một ngày (mã ca, giờ, nghỉ, ngày lễ, ghi chú), để KHTH đọc bằng Excel hoặc phần mềm khác. <strong>Chưa phải định dạng nhập SAP</strong>: KHTH chưa gửi định dạng.</p>'
      : UI.empty("file-spreadsheet", "Chưa có kỳ nào.", "Tạo kỳ trước, rồi tải lịch về máy ở đây.");
    return blk("Tải lịch về máy", dl1, { icon: "download" }) +
      blk("Tải file lên để tạo kỳ mới", UI.field({ id: "ex-up", type: "file", label: "File .xlsx đúng mẫu của khoa (tối đa 5 MB, chỉ dữ liệu giả lập)", accept: ".xlsx" }) +
        '<div class="req-acts">' + UI.btn("Tạo kỳ từ file", "ex-create", { kind: "primary", icon: "upload" }) + UI.btn("Tải file mẫu giả lập", "ex-sample", { icon: "download" }) + "</div>", { icon: "upload" });
  };
  function exPeriod() { var pid = SC.ui.val("ex-pid"); return SC.period(pid); }
  SC.on("ex-xlsx", function () { var P = exPeriod(); SC.download(P.file); });
  SC.on("ex-csv", function () { var P = exPeriod(); SC.download(P.file.replace(".xlsx", ".csv"), "tạo bảng dài .csv (mỗi dòng một người một ngày) và tải về máy."); });
  SC.on("ex-create", function () {
    var f = document.getElementById("ex-up");
    if (!f.files.length) { UI.setError("ex-up", "Chưa chọn file. Chọn một file .xlsx đúng mẫu của khoa."); return; }
    SC.sim("Đã tạo kỳ từ " + f.files[0].name, "đọc file, kiểm tra đúng mẫu, tạo kỳ Nháp rồi mở bảng lịch của kỳ đó.");
  });
  SC.on("ex-sample", function () { SC.download("vao_binh_thuong.xlsx", "tải file mẫu giả lập data/synthetic/vao_binh_thuong.xlsx."); });

  // ============================== Điều kiện xếp lịch, ngày lễ, ngày sự kiện ==============================
  V.rules = function (dept, o) {
    o = o || {};
    var R = SC.rules(dept), groups = [];
    R.params.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });
    var form = groups.map(function (g) {
      return '<fieldset class="param-group"><legend>' + esc(g) + "</legend>" + R.params.filter(function (p) { return p.group === g; }).map(function (p) {
        var base = p.bool ? (p.base ? "bật" : "tắt") : p.base;
        var lbl = esc(p.label) + (p.changed ? ' <span class="changed" title="Đã chỉnh so với bộ gốc">' + icon("pencil", 14) + "đã chỉnh</span>" : "");
        var hint = esc(p.help) + " Gốc: " + esc(base) + ".";
        return p.bool ? UI.field({ id: "rp-" + p.path, type: "switch", label: lbl, value: p.value, hint: hint })
          : UI.field({ id: "rp-" + p.path, type: "number", label: lbl, value: p.value, min: p.min, max: p.max, step: 1, hint: hint });
      }).join("") + "</fieldset>";
    }).join("");
    var changed = R.params.filter(function (p) { return p.changed; });
    var head = '<p class="muted">Bộ quy tắc gốc của khoa: <strong>' + esc(R.name) + "</strong> (v" + esc(R.version) + "). Bạn chỉnh các điều kiện dưới đây cho riêng khoa mình; bộ quy tắc gốc không đổi.</p>" +
      (R.updated && R.n_custom ? UI.banner("info", "Khoa đang chỉnh " + R.n_custom + " điều kiện so với bộ gốc · lần sửa cuối " + esc(R.updated.at) + " bởi " + esc(R.updated.by) + ".") : "") +
      UI.banner("warn", "Điều kiện mới áp dụng cho <strong>mọi kỳ</strong> của khoa, kể cả khi kiểm tra kỳ đã chốt. Sau khi đổi, mở kỳ Nháp và bấm “Xếp lịch giúp tôi” để máy xếp lại theo điều kiện mới.");
    var parts = {
      params: head + '<form class="rules-form" data-dept="' + dept + '" onsubmit="return false">' + form + '<div class="req-acts">' + UI.btn("Lưu điều kiện", "rules-save", { kind: "primary", icon: "save", data: { dept: dept } }) + "</div></form>" +
        (changed.length ? blk("Đang khác bộ gốc", UI.table([{ k: "label", t: "Điều kiện" }, { k: "base", t: "Gốc" }, { k: "value", t: "Khoa đang dùng" }], changed) +
          '<div class="req-acts">' + UI.btn("Khôi phục toàn bộ về bộ gốc", "rules-reset", { icon: "rotate-ccw" }) + "</div>") : ""),
      holidays: V.holidays(dept), events: V.eventDays(dept),
    };
    if (o.part) return parts[o.part];
    return parts.params + parts.holidays + parts.events;
  };
  SC.on("rules-save", function (el) {
    var dept = el.getAttribute("data-dept"), R = SC.rules(dept), n = 0, bad = null;
    R.params.forEach(function (p) {
      var inp = document.getElementById("rp-" + p.path);
      if (!inp) return;
      var v = p.bool ? inp.checked : +inp.value;
      if (!p.bool && (isNaN(v) || v < p.min || v > p.max) && !bad) bad = [inp, "“" + p.label + "” phải từ " + p.min + " đến " + p.max + "."];
      if (v !== p.base) n += 1;
    });
    var get = function (path) { var i = document.getElementById("rp-" + path); return i ? +i.value : 0; };
    if (!bad && get("hours_target.min_hours") > get("hours_target.max_hours")) bad = [document.getElementById("rp-hours_target.min_hours"), "Giờ tối thiểu mỗi kỳ đang lớn hơn giờ tối đa. Sửa lại một trong hai."];
    if (bad) { UI.setError(bad[0], bad[1]); return; }
    SC.sim("Đã lưu. Khoa đang chỉnh " + n + " điều kiện so với bộ gốc", "lưu phần khác bộ gốc cho riêng khoa. Mở kỳ Nháp và bấm Xếp lịch để áp dụng.");
  });
  SC.on("rules-reset", function () { SC.sim("Đã khôi phục điều kiện theo bộ quy tắc gốc", "xóa mọi điều kiện khoa đã chỉnh."); });
  V.holidays = function (dept) {
    var R = SC.rules(dept);
    return blk("Ngày lễ của khoa", '<p class="muted">Ngày lễ không tính vào định mức giờ và cần tối thiểu 1 điều dưỡng nội trú làm AD như Chủ nhật. Máy còn đọc ngày lễ từ cột tô tím hồng trong file Excel. ' +
      "Cách tính giờ ngày lễ (công, dư giờ) chờ khoa trả lời.</p>" +
      (R.holidays.length ? '<ul class="list">' + R.holidays.map(function (h) { return "<li><span>" + esc(h.day) + (h.name ? " · " + esc(h.name) : "") + "</span>" + UI.btn("Bỏ", "hol-rm", { data: { d: h.day } }) + "</li>"; }).join("") + "</ul>"
        : '<p class="muted">Khoa chưa nhập ngày lễ nào.</p>') +
      '<div class="form-row">' + UI.field({ id: "hol-day", type: "date", label: "Ngày lễ", value: SC.date.iso(SC.date.add(TODAY, 30)) }) +
      UI.field({ id: "hol-name", label: "Tên", optional: true, placeholder: "vd. Tết Dương lịch" }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Thêm ngày lễ", "hol-add", { icon: "plus" }) + "</div>", { icon: "calendar-fold" });
  };
  V.eventDays = function (dept) {
    var R = SC.rules(dept), bd = R.cov.D_per_day, bn = R.cov.N_per_day;
    return blk("Ngày sự kiện (cần thêm người)", '<p class="muted">Ngày có sự kiện phát sinh (ví dụ khách phòng tổng thống) cần nhiều người hơn ngày thường (' + bd + "D + " + bn + "N). " +
      "Kỳ Nháp: bấm Xếp lịch lại. Kỳ đã chốt: bổ sung người ở mục ngày sự kiện của phần điều chỉnh sau chốt. Số người ngày sự kiện do khoa đặt " + UI.assume() + ".</p>" +
      (R.events.length ? '<ul class="list">' + R.events.map(function (e) { return "<li><span>" + esc(e.day) + " · cần " + e.d + "D + " + e.n + "N" + (e.note ? " · " + esc(e.note) : "") + (e.past ? " · đã qua" : "") + "</span>" + UI.btn("Bỏ", "ev-rm", { data: { d: e.day } }) + "</li>"; }).join("") + "</ul>"
        : '<p class="muted">Chưa có ngày sự kiện nào.</p>') +
      '<div class="form-row">' + UI.field({ id: "ev-day", type: "date", label: "Ngày", value: D.today, min: D.today }) +
      UI.field({ id: "ev-d", type: "number", label: "Số người tua D", value: bd + 1, min: bd, max: bd + 10 }) +
      UI.field({ id: "ev-n", type: "number", label: "Số người tua N", value: bn + 1, min: bn, max: bn + 10 }) + "</div>" +
      UI.field({ id: "ev-note", label: "Ghi chú", optional: true, placeholder: "vd. Khách phòng tổng thống" }) +
      '<div class="req-acts">' + UI.btn("Lưu ngày sự kiện", "ev-add", { icon: "save" }) + "</div>", { icon: "flag" });
  };
  SC.on("hol-add", function () {
    var v = SC.ui.val("hol-day");
    if (!v) { UI.setError("hol-day", "Chọn ngày lễ."); return; }
    SC.sim("Đã thêm ngày lễ " + dmy(parseIso(v)), "lưu ngày lễ cho khoa. Kỳ Nháp chứa ngày này cần bấm Xếp lịch lại.");
  });
  SC.on("hol-rm", function (el) { SC.sim("Đã bỏ ngày lễ " + el.getAttribute("data-d"), "xóa ngày lễ khỏi danh sách của khoa."); });
  SC.on("ev-add", function () {
    var v = SC.ui.val("ev-day");
    if (!v || v < D.today) { UI.setError("ev-day", "Chọn ngày từ hôm nay trở đi."); return; }
    SC.sim("Đã lưu ngày sự kiện " + dmy(parseIso(v)) + ": " + SC.ui.val("ev-d") + "D + " + SC.ui.val("ev-n") + "N", "lưu ngày sự kiện. Kỳ Nháp: bấm Xếp lịch lại; kỳ đã chốt: bổ sung người ở mục ngày sự kiện.");
  });
  SC.on("ev-rm", function (el) { SC.sim("Đã bỏ ngày sự kiện " + el.getAttribute("data-d"), "xóa ngày sự kiện."); });

  // ============================== Tài khoản của tôi (mọi vai trò) ==============================
  V.account = function () {
    var s = SC.session;
    return '<p class="muted">' + esc(s.display) + " · tên đăng nhập <strong>" + esc(s.user) + "</strong> · phiên hết hạn lúc " + SC.expiresText() + "</p>" +
      blk("Đổi mật khẩu", '<form onsubmit="return false" class="pw-form">' +
        UI.field({ id: "pw-old", type: "password", label: "Mật khẩu hiện tại", autocomplete: "current-password" }) +
        UI.field({ id: "pw-new", type: "password", label: "Mật khẩu mới", autocomplete: "new-password", hint: "Ít nhất " + D.min_password + " ký tự, không chứa tên đăng nhập, khác mật khẩu hiện tại." }) +
        UI.field({ id: "pw-new2", type: "password", label: "Nhập lại mật khẩu mới", autocomplete: "new-password" }) +
        '<div class="req-acts">' + UI.btn("Đổi mật khẩu", "pw-change", { kind: "primary", icon: "key-round" }) + "</div></form>" +
        '<p class="muted">Bản dùng thử: tài khoản demo dùng chung mật khẩu “demo”. Đổi mật khẩu trước buổi thử nếu dùng chung máy.</p>', { icon: "key-round" }) +
      blk("Đăng xuất khỏi các nơi khác", '<p class="muted">Dùng khi bạn đã đăng nhập ở máy hoặc trình duyệt khác và quên đăng xuất. Phiên đang dùng ở đây vẫn giữ.</p>' +
        '<div class="req-acts">' + UI.btn("Đăng xuất các nơi khác", "logout-others", { icon: "log-out" }) + "</div>", { icon: "monitor" });
  };
  SC.on("pw-change", function () {
    var u = SC.session.user, old = SC.ui.val("pw-old"), nw = SC.ui.val("pw-new"), nw2 = SC.ui.val("pw-new2");
    UI.setError("pw-old", ""); UI.setError("pw-new", ""); UI.setError("pw-new2", "");
    var name = u.split(".")[0].toLowerCase();
    if (old !== D.demo_password) return UI.setError("pw-old", "Mật khẩu hiện tại chưa đúng. Nhập lại.");
    if (nw.length < D.min_password) return UI.setError("pw-new", "Mật khẩu mới cần ít nhất " + D.min_password + " ký tự.");
    if (nw.toLowerCase().indexOf(u.toLowerCase()) >= 0 || (name.length >= 3 && nw.toLowerCase().indexOf(name) >= 0)) return UI.setError("pw-new", "Mật khẩu mới không được chứa tên đăng nhập. Chọn mật khẩu khác.");
    if (nw === old) return UI.setError("pw-new", "Mật khẩu mới phải khác mật khẩu hiện tại.");
    if (nw !== nw2) return UI.setError("pw-new2", "Hai lần nhập mật khẩu mới chưa giống nhau. Nhập lại.");
    SC.sim("Đã đổi mật khẩu", "lưu mật khẩu mới (đã băm) và đăng xuất các nơi khác đang dùng tài khoản này.");
  });
  SC.on("logout-others", function () { SC.toast("Không có nơi nào khác đang đăng nhập.", "info", "Bản xem thử không có phiên ở máy khác."); });

  // ============================== Nhân viên ==============================
  V.noStaffCode = function () {
    return UI.empty("user-x", "Tài khoản chưa được gán mã nhân viên trong lịch của khoa này.", "Nhờ quản trị gán mã NV ở trang Gán vai trò.");
  };
  V.noLocked = function () { return UI.empty("calendar-clock", "Chưa có kỳ nào được chốt.", "Lịch sẽ hiện ở đây sau khi người xếp lịch chốt."); };
  V.notices = function (sv) {
    if (!sv.notices.length || ST.seen[sv.code]) return "";
    return '<div class="notices" role="region" aria-label="Thông báo mới"><h3 class="blk-h">' + icon("bell-dot", 20) + "<span>" + sv.notices.length + " thông báo mới</span></h3><ul>" +
      sv.notices.map(function (n) { return "<li><span>" + esc(n.text) + '</span> <span class="muted">' + esc(n.at) + "</span></li>"; }).join("") + "</ul>" +
      '<div class="req-acts">' + UI.btn("Đã xem", "seen", { data: { code: sv.code } }) + "</div></div>";
  };
  SC.on("seen", function (el) { ST.seen[el.getAttribute("data-code")] = true; SC.toast("Đã đánh dấu đã xem", "ok"); rerender(); });
  V.upcoming = function (sv) {
    var t = UI.table([{ k: "day", t: "Ngày" }, { k: "code", t: "Ca", render: function (r) { return SC.chip(r.code); } }, { k: "time", t: "Giờ" },
      { k: "mates", t: "Cùng tua", render: function (r) { return r.mates.length ? esc(r.mates.join(", ")) : "–"; } },
      { k: "adj", t: "Đã điều chỉnh", render: function (r) { return r.adj ? icon("pencil", 14) + " " + esc(r.adj) : ""; } }], sv.upcoming,
      { caption: "Các ca sắp tới (14 ngày)", empty: UI.empty("calendar", "Không có ca nào trong 14 ngày tới.", "") });
    return t + '<div class="req-acts">' + UI.btn("Thêm vào lịch điện thoại (.ics)", "ics", { icon: "calendar-plus", data: { code: sv.code } }) + "</div>" +
      (sv.ot_line ? '<p class="muted">Giờ thừa: đầu kỳ <strong>' + SC.signed(sv.ot_line.start) + "</strong> · cuối kỳ <strong>" + SC.signed(sv.ot_line.end) + "</strong> " + UI.assume() + "</p>" : "") +
      (sv.called.length ? '<p class="muted">CN bị gọi vào làm N: ' + esc(sv.called.join(", ")) + ".</p>" : "");
  };
  SC.on("ics", function (el) { SC.download("lich_truc_" + el.getAttribute("data-code") + ".ics", "tạo file lịch .ics gồm các ca D/N/AD đã chốt (giờ bắt đầu, kết thúc) để thêm vào lịch điện thoại."); });
  /* Lịch tháng của tôi: dữ liệu ngày cho mỗi bản tự vẽ */
  V.myDays = function (sv, pid) { var p = sv.periods[pid]; return p ? p.days : []; };

  /* Xin nghỉ: hạn gửi, phép còn lại, điền sẵn ngày đã chọn */
  V.leaveForm = function (sv, isoDay) {
    var start = isoDay ? parseIso(isoDay) : addDays(TODAY, 30);
    var dl0 = leaveDeadline(start, sv.dept), b = sv.balance;
    return '<form class="leave-form" onsubmit="return false">' +
      UI.banner("info", "Hạn gửi cho kỳ chứa ngày " + dm(start) + ": <strong>" + dmy(dl0) + "</strong>. Gửi sau hạn vẫn được nhận, có nhãn “Gửi muộn”.") +
      '<p class="muted">Phép năm ' + b.year + ": được <strong>" + b.total + "</strong> ngày (" + esc(b.why) + "), đã dùng hoặc đã xếp <strong>" + b.used + "</strong>, còn <strong>" + b.left + "</strong>" +
      (b.pending ? ", đang chờ duyệt " + b.pending : "") + ". " + UI.assume() + "</p>" +
      '<div class="form-row">' + UI.field({ id: "lv-d0", type: "date", label: "Từ ngày", value: iso(start), min: iso(addDays(TODAY, 1)) }) +
      UI.field({ id: "lv-d1", type: "date", label: "Đến ngày", value: iso(start), min: iso(addDays(TODAY, 1)) }) + "</div>" +
      UI.field({ id: "lv-code", type: "select", label: "Loại nghỉ", options: codeOpts(D.leave_codes), value: "P" }) +
      UI.field({ id: "lv-reason", type: "textarea", label: "Lý do", placeholder: "vd. Về quê", optional: true, rows: 2 }) +
      '<div class="req-acts">' + UI.btn("Gửi yêu cầu nghỉ", "leave-submit", { kind: "primary", icon: "send", data: { dept: sv.dept } }) + "</div></form>";
  };
  SC.on("leave-submit", function (el) {
    var a = SC.ui.val("lv-d0"), b = SC.ui.val("lv-d1"), tomorrow = iso(addDays(TODAY, 1));
    UI.setError("lv-d0", ""); UI.setError("lv-d1", "");
    if (!a || a < tomorrow) return UI.setError("lv-d0", "Chọn từ ngày mai trở đi.");
    if (!b || b < a) return UI.setError("lv-d1", "Ngày kết thúc phải từ ngày bắt đầu trở đi.");
    var d0 = parseIso(a), d1 = parseIso(b), dl0 = leaveDeadline(d0, el.getAttribute("data-dept"));
    var rng = a === b ? dm(d0) : dm(d0) + "–" + dm(d1);
    if (TODAY > dl0) SC.toast("Đã quá hạn " + dmy(dl0) + ". Yêu cầu vẫn được gửi, kèm nhãn “Gửi muộn” (bản xem thử)", "info", "Chưa lưu gì. App thật sẽ gửi yêu cầu nghỉ " + rng + " cho người xếp lịch duyệt.");
    else SC.sim("Đã gửi yêu cầu nghỉ " + rng + ". Bạn sẽ nhận thông báo khi được duyệt", "lưu yêu cầu " + SC.ui.val("lv-code") + " " + rng + " ở trạng thái Chờ duyệt và báo cho người xếp lịch.");
  });
  V.myLeaves = function (sv) {
    if (!sv.my_leaves.length) return UI.empty("inbox", "Bạn chưa gửi yêu cầu nghỉ nào.", "");
    return '<ul class="mine">' + sv.my_leaves.map(function (r) {
      return '<li class="mine-item">' + SC.chip(r.code) + '<div><strong>' + esc(r.range) + "</strong> " + (r.late ? UI.pill("Gửi muộn", "late", "clock") : "") + UI.pill(r.pill[0], r.pill[1]) +
        '<p class="muted">Gửi ' + esc(r.created) + (r.note ? " · Ghi chú: " + esc(r.note) : "") + "</p></div>" +
        (r.pending && !ST.done["wl-" + r.id] ? UI.btn("Rút", "withdraw", { data: { k: "wl-" + r.id, what: "yêu cầu nghỉ" } }) : "") + "</li>";
    }).join("") + "</ul>";
  };
  SC.on("withdraw", function (el) {
    var k = el.getAttribute("data-k"), what = el.getAttribute("data-what");
    markDone(k, "Đã rút " + what + ".");
    SC.sim("Đã rút " + what, "đổi trạng thái yêu cầu thành Đã rút và báo cho người liên quan.");
    rerender();
  });

  /* Đổi ca: đồng nghiệp được gợi ý (rảnh trước, cùng cọc trước, như pages_xem) */
  V.staffSwap = function (sv, isoDay) {
    if (!sv.gives.length) return UI.empty("repeat", "Bạn không còn ca D/N nào sắp tới trong lịch đã chốt.", "");
    var gi = 0;
    if (isoDay) sv.gives.forEach(function (g, k) { if (g.iso === isoDay) gi = k; });
    return (isoDay ? UI.banner("info", "Đã chọn sẵn ca của bạn ngày " + esc(sv.gives[gi].date) + ".") : "") + '<div id="ss-form">' + swapStaffBody(sv, gi) + "</div>";
  };
  function swapStaffBody(sv, gi, peer) {
    var g = sv.gives[gi], P = SC.period(g.pid), raw = P.raw;
    var me = SC.calc.row(raw, sv.code);
    peer = peer || g.peers[0].code;
    var pr = SC.calc.row(raw, peer);
    var takes = [];
    raw.days.forEach(function (d, i) {
      if (i === g.i || d.iso <= D.today) return;
      var c = pr.cells[i];
      if ((c === "D" || c === "N") && me.cells[i] !== "D" && me.cells[i] !== "N") takes.push(opt(i, c + " · " + d.label));
    });
    return '<div class="form-row" data-chg="ss-form" data-code="' + sv.code + '">' +
      UI.field({ id: "ss-give", type: "select", label: "Ca của tôi", options: sv.gives.map(function (x, k) { return opt(k, x.code + " · " + x.date); }), value: gi }) +
      UI.field({ id: "ss-to", type: "select", label: "Đồng nghiệp", value: peer, hint: "Máy xếp người rảnh hôm đó và cùng cọc lên đầu.", options: g.peers.map(function (x) {
        return opt(x.code, x.code + " · cọc " + (x.tier || "–") + " · " + (x.cur ? "đang làm " + x.cur : "rảnh") + " ngày " + g.date.slice(-5));
      }) }) +
      UI.field({ id: "ss-take", type: "select", label: "Ngày tôi nhận lại ca của " + esc(peer), options: [opt("", "Không nhận lại ca (đồng nghiệp trực thay)")].concat(takes), value: "" }) + "</div>" +
      UI.field({ id: "ss-reason", label: "Lý do", placeholder: "vd. Đi khám bệnh", optional: true }) +
      '<div class="req-acts">' + UI.btn("Gửi cho " + peer, "ss-send", { kind: "primary", icon: "send", data: { code: sv.code } }) + "</div>";
  }
  SC.onChange("ss-form", function (el, e) {
    var sv = SC.staffView(SC.session.user, SC.session.dept);
    var gi = +SC.ui.val("ss-give"), peer = e.target.id === "ss-give" ? null : SC.ui.val("ss-to");
    if (e.target.id === "ss-take") return;
    document.getElementById("ss-form").innerHTML = swapStaffBody(sv, gi, peer);
  });
  SC.on("ss-send", function () {
    var sv = SC.staffView(SC.session.user, SC.session.dept), g = sv.gives[+SC.ui.val("ss-give")], to = SC.ui.val("ss-to");
    var p = g.peers.filter(function (x) { return x.code === to; })[0];
    if (p && p.cur && p.cur !== "AD") { UI.setError("ss-to", to + " đã làm ca " + p.cur + " ngày " + g.date.slice(-5) + ". Chọn đồng nghiệp khác."); return; }
    SC.sim("Đã gửi cho " + to + ". Sau khi " + to + " đồng ý, người xếp lịch sẽ duyệt", "tạo yêu cầu đổi ca " + g.code + " " + g.date + ", báo cho " + to + " (bước 1/2), rồi chuyển cho người xếp lịch (bước 2/2).");
  });
  V.mySwaps = function (sv) {
    if (!sv.my_swaps.length) return UI.empty("repeat", "Bạn chưa gửi yêu cầu đổi ca nào.", "");
    return '<ul class="mine">' + sv.my_swaps.map(function (r) {
      return '<li class="mine-item">' + icon("repeat", 20) + "<div><strong>" + esc(r.what) + "</strong> " + UI.pill(r.pill[0], r.pill[1]) + '<p class="muted">' + esc(r.step) + "</p></div>" +
        (r.open && !ST.done["ws-" + r.id] ? UI.btn("Rút", "withdraw", { data: { k: "ws-" + r.id, what: "yêu cầu đổi ca" } }) : "") +
        (r.approved ? UI.btn("Phiếu đổi trực", "dl-slip", { icon: "download", data: { name: r.slip } }) : "") + "</li>";
    }).join("") + "</ul>";
  };
  /* Đồng nghiệp hỏi tôi */
  V.asks = function (sv) {
    if (!sv.asks.length) return UI.empty("message-square", "Không có đồng nghiệp nào đang nhờ bạn.", "");
    return sv.asks.map(V.ask).join("");
  };
  V.ask = function (r) {
    var key = "ask-" + r.id;
    PENDING[key] = { done: "Đã đồng ý. Yêu cầu chuyển sang người xếp lịch duyệt.", what: "ghi bạn đồng ý (bước 1/2) và chuyển yêu cầu cho người xếp lịch duyệt (bước 2/2)." };
    PENDING[key + "-rj"] = { done: "Đã từ chối. " + r.from + " đã nhận thông báo.", what: "đổi trạng thái thành Từ chối và báo cho " + r.from + "." };
    var head = '<h3 class="req-h">' + esc(r.from) + " nhờ bạn " + esc(r.what) + "</h3>" + UI.pill("Chờ bạn trả lời", "info");
    if (ST.done[key] || ST.done[key + "-rj"]) return '<article class="req">' + head + doneNote(ST.done[key] ? key : key + "-rj") + "</article>";
    return '<article class="req req-ask" data-key="' + key + '">' + head + UI.diff(r.changes, "Ca của bạn thay đổi") +
      '<p class="muted">Lý do của ' + esc(r.from) + ": “" + esc(r.reason) + "” · Sau khi bạn đồng ý, người xếp lịch duyệt lần cuối.</p>" +
      (r.ok ? '<p class="muted">Giờ kỳ này của bạn sau khi nhận: ' + r.h_after + "h.</p>" : UI.banner("warn", "Nhận ca này, giờ kỳ này của bạn thành <strong>" + r.h_after + "h</strong> (ngoài " + r.lo + "–" + r.hi + "h).")) +
      '<div class="req-acts"><button type="button" class="btn btn-secondary" data-act="apply" data-key="' + key + '-rj">' + icon("x", 16) + "<span>Từ chối</span></button>" +
      '<button type="button" class="btn btn-primary" data-act="apply" data-key="' + key + '">' + icon("check", 16) + "<span>Đồng ý</span></button></div></article>";
  };
  /* Nguyện vọng ca */
  V.prefs = function (sv) {
    var info = UI.banner("info", "Nguyện vọng <strong>không phải đơn nghỉ</strong>: máy cố xếp theo khi xếp lịch, nhưng không bảo đảm, vì quy tắc của khoa (đủ người mỗi tua, Lead, cọc…) luôn được ưu tiên. Cần chắc chắn được nghỉ thì gửi ở mục xin nghỉ.");
    if (!sv.pref_periods.length) return info + UI.empty("calendar-clock", "Chưa có kỳ lịch nào sắp tới.", "Chờ người xếp lịch tạo kỳ mới rồi gửi nguyện vọng.");
    var k = ST.prefPick != null ? ST.prefPick : sv.pref_pick, p = sv.pref_periods[k];
    var sel = '<div data-chg="pf-period">' + UI.field({ id: "pf-period", type: "select", label: "Kỳ", options: sv.pref_periods.map(function (x, j) {
      return opt(j, x.label + " · " + (x.locked ? "Đã chốt" : "Nháp, đang nhận nguyện vọng"));
    }), value: k }) + "</div>";
    var form = p.locked ? '<p class="muted">Kỳ này đã chốt: không gửi hoặc rút nguyện vọng được nữa. Dưới đây là kết quả.</p>'
      : '<p class="muted">Đã gửi <strong>' + p.mine.length + "/" + sv.pref_limit + "</strong> nguyện vọng cho kỳ này. Gửi lại cùng một ngày thì nguyện vọng cũ được thay.</p>" +
        (p.days.length ? '<form onsubmit="return false"><div class="form-row">' + UI.field({ id: "pf-day", type: "select", label: "Ngày", options: p.days }) +
          UI.field({ id: "pf-kind", type: "select", label: "Nguyện vọng", options: Object.keys(D.pref_kinds).map(function (x) { return opt(x, D.pref_kinds[x]); }) }) + "</div>" +
          UI.field({ id: "pf-note", label: "Ghi chú", optional: true, placeholder: "vd. Đưa con đi tiêm" }) +
          '<div class="req-acts">' + UI.btn("Gửi nguyện vọng", "pf-send", { kind: "primary", icon: "send", data: { n: p.mine.length } }) + "</div></form>" : "");
    var mine = p.mine.length ? '<ul class="mine">' + p.mine.map(function (r) {
      var tag = r.met == null ? UI.pill("Chờ xếp lịch", "wait") : r.met ? UI.pill("Được đáp ứng", "ok") : UI.pill("Chưa đáp ứng", "err");
      return '<li class="mine-item">' + icon("message-square", 20) + "<div><strong>" + esc(r.day) + " · " + esc(r.kind) + "</strong> " + tag +
        '<p class="muted">' + (r.note ? "Ghi chú: " + esc(r.note) : "") + (r.got != null ? " · Lịch đã chốt: " + SC.chip(r.got) : "") + "</p></div>" +
        (!p.locked && !ST.done["pf-" + r.id] ? UI.btn("Rút", "withdraw", { data: { k: "pf-" + r.id, what: "nguyện vọng" } }) : "") + "</li>";
    }).join("") + "</ul>" : UI.empty("message-square", "Bạn chưa gửi nguyện vọng nào cho kỳ này.", "");
    return info + sel + form + '<h4 class="sub-h">Nguyện vọng của tôi</h4>' + mine;
  };
  SC.onChange("pf-period", function (el, e) { ST.prefPick = +e.target.value; rerender(); });
  SC.on("pf-send", function (el) {
    var sv = SC.staffView(SC.session.user, SC.session.dept);
    if (+el.getAttribute("data-n") >= sv.pref_limit) { UI.setError("pf-day", "Mỗi người gửi tối đa " + sv.pref_limit + " nguyện vọng mỗi kỳ. Rút bớt một nguyện vọng rồi gửi lại."); return; }
    var kind = D.pref_kinds[SC.ui.val("pf-kind")];
    SC.sim("Đã gửi nguyện vọng “" + kind + "” ngày " + SC.ui.val("pf-day"), "lưu nguyện vọng cho kỳ Nháp; máy cố đáp ứng khi người xếp lịch bấm “Xếp lịch giúp tôi”.");
  });
  /* Lịch cả khoa: bảng chỉ xem của app, dòng của tôi tô vàng */
  V.team = function (sv) {
    var lp = SC.lockedOf(sv.dept);
    if (!lp.length) return V.noLocked();
    var pid = ST.teamPid || sv.view_period || lp[0].id, P = SC.period(pid);
    var draft = SC.periodsOf(sv.dept).filter(function (p) { return !p.locked; })[0];
    return '<div data-chg="team-p">' + UI.field({ id: "team-pid", type: "select", label: "Kỳ", options: lp.map(function (p) { return opt(p.id, p.label + " · " + p.range); }), value: pid }) + "</div>" +
      (draft ? '<p class="muted">' + esc(draft.label) + " chưa chốt. Lịch sẽ hiện ở đây sau khi người xếp lịch chốt.</p>" : "") +
      '<p class="muted">Lịch đã chốt, chỉ xem. Dòng của bạn tô vàng.</p>' +
      UI.legend("<li><span>✎</span><span>đổi sau chốt</span></li>") + '<div class="roster-host">' + UI.roster(P.roster_past, sv.code) + "</div>" +
      '<p class="muted">Trên điện thoại: vuốt ngang trong bảng để xem các ngày khác.</p>';
  };
  SC.onChange("team-p", function (el, e) { ST.teamPid = +e.target.value; rerender(); });
  /* Giờ, phép của tôi */
  V.hoursKpis = function (sv) {
    var h = sv.hours, b = sv.balance;
    return [
      { t: "Số dư giờ thừa", v: h.balance == null ? "–" : SC.signed(h.balance), s: h.balance == null ? "chưa có kỳ đã chốt" : "cuối " + h.balance_period + ". Dương: được nghỉ bù; âm: còn nợ giờ.", k: "", assume: true },
      { t: "Phép năm " + b.year + " còn lại", v: b.left + "/" + b.total, s: "đã dùng hoặc đã xếp " + b.used + " ngày" + (b.pending ? ", chờ duyệt " + b.pending : ""), k: b.left < 0 ? "warn" : "", assume: true },
      { t: "CN bị gọi vào năm " + h.year, v: String(h.calls), s: "số lần trực CN bị gọi vào làm N", k: "" },
      { t: "Quá hạn nghỉ bù", v: (h.overdue || 0) + "h", s: h.overdue ? "giờ thừa năm " + h.overdue_year + " chưa nghỉ" : "không có", k: h.overdue ? "warn" : "" }];
  };
  V.hours = function (sv) {
    var h = sv.hours;
    var kp = '<dl class="metrics">' + V.hoursKpis(sv).map(function (x) {
      return '<div class="metric' + (x.k ? " is-" + x.k : "") + '"><dt>' + esc(x.t) + (x.assume ? " " + UI.assume() : "") + "</dt><dd>" + esc(x.v) + '</dd><dd class="sub">' + esc(x.s) + "</dd></div>";
    }).join("") + "</dl>";
    var body = h.rows.length ? UI.lineChart(h.rows.map(function (r) { return r.period; }), [{ name: sv.code, values: h.rows.map(function (r) { return r.end; }) }], { title: "Số dư giờ cuối mỗi kỳ" }) +
      UI.table([{ k: "period", t: "Kỳ" }, { k: "start", t: "Số dư đầu", num: true, render: function (r) { return SC.signed(r.start); } }, { k: "hours", t: "Giờ tính", num: true },
        { k: "nb", t: "Nghỉ bù (NB)", num: true }, { k: "quota", t: "Định mức", num: true }, { k: "delta", t: "Thừa / thiếu", num: true, render: function (r) { return SC.signed(r.delta); } },
        { k: "adjust", t: "Điều chỉnh", num: true, render: function (r) { return r.adjust ? SC.signed(r.adjust) : ""; } }, { k: "end", t: "Số dư cuối", num: true, render: function (r) { return SC.signed(r.end); } }],
        h.rows, { caption: "Giờ của tôi theo kỳ" }) : UI.empty("scale", "Chưa có kỳ nào được chốt có tên bạn.", "");
    return kp + '<p class="muted">Phép năm: ' + esc(sv.balance.why) + ".</p>" + body +
      '<p class="muted">Thừa / thiếu của kỳ = giờ tính − giờ nghỉ bù (NB) − định mức. Số dư cuối kỳ = số dư đầu kỳ + thừa / thiếu + điều chỉnh của người xếp lịch. Chỉ tính các kỳ đã chốt. Khoa chưa xác nhận cách tính.</p>';
  };

  // ============================== Quản trị ==============================
  V.adminKpis = function () {
    var ds = D.depts;
    return [
      { t: "Số khoa", v: String(SC.khoas().length), s: ds.length + " lịch theo chức danh" },
      { t: "Có lịch kỳ hiện tại", v: SC.count(ds, function (d) { return d.cur; }) + "/" + ds.length, s: "lịch đã có kỳ chứa hôm nay" },
      { t: "Quy tắc chưa xác nhận", v: String(SC.count(ds, function (d) { return d.rs_unconfirmed; })), s: "bộ giả lập hoặc mẫu, lịch chỉ để thử", k: "warn" },
      { t: "Yêu cầu đang chờ duyệt", v: String(ds.reduce(function (s, d) { return s + d.pending; }, 0)), s: "nghỉ và đổi ca, cả bệnh viện" }];
  };
  function periodText(p) { return p ? p.label + " · " + (p.locked ? "Đã chốt" : "Nháp") : "Chưa có"; }
  V.periodText = periodText;
  V.deptTable = function (list, o) {
    o = o || {};
    return UI.table([{ k: "khoa", t: "Khoa" }, { k: "cd_label", t: "Chức danh" }, { k: "rs", t: "Bộ quy tắc", render: function (d) { return esc(d.rs_label) + (d.rs_unconfirmed ? " " + UI.pill(d.rs_template ? "Quy tắc mẫu" : "Quy tắc giả lập", "warn") : ""); } },
      { k: "cur", t: "Kỳ hiện tại", render: function (d) { return esc(periodText(d.cur)); } }, { k: "next", t: "Kỳ sau", render: function (d) { return esc(periodText(d.next)); } },
      { k: "xep", t: "Người xếp lịch", num: true }, { k: "xem", t: "Người xem", num: true }, { k: "pending", t: "Chờ duyệt", num: true }].concat(o.extra || []), list,
      { caption: "Các khoa và lịch", empty: UI.empty("search", "Không có khoa nào khớp.", "Xóa ô tìm kiếm để xem tất cả.") });
  };
  V.deptForms = function () {
    var rs = D.rulesets, tpl = rs.filter(function (r) { return r.template; })[0];
    return '<div class="admin-forms">' + blk("Thêm khoa", UI.field({ id: "nd-name", label: "Tên khoa", placeholder: "vd. Khoa Mắt (giả lập)" }) +
      UI.field({ id: "nd-cd", type: "select", label: "Chức danh của lịch", options: Object.keys(D.chuc_danh).map(function (k) { return opt(k, D.chuc_danh[k]); }), value: "DD",
        hint: "Mỗi khoa có thể có lịch riêng cho Bác sĩ, Điều dưỡng, Dược sĩ. Thêm từng lịch một." }) +
      UI.field({ id: "nd-rs", type: "select", label: "Bộ quy tắc", options: rs.map(function (r) { return opt(r.id, r.label); }), value: tpl ? tpl.id : rs[0].id }) +
      '<div class="req-acts">' + UI.btn("Thêm khoa", "dept-add", { kind: "primary", icon: "plus" }) + "</div>", { icon: "building-2" }) +
      blk("Đổi bộ quy tắc của khoa", UI.field({ id: "cr-dept", type: "select", label: "Khoa", options: D.depts.map(function (d) { return opt(d.id, d.label); }) }) +
        UI.field({ id: "cr-rs", type: "select", label: "Bộ quy tắc mới", options: rs.map(function (r) { return opt(r.id, r.label); }) }) +
        '<p class="muted">Áp dụng cho mọi kỳ của khoa, kể cả khi kiểm tra kỳ đã chốt. Nên đổi trước khi xếp kỳ mới.</p>' +
        '<div class="req-acts">' + UI.btn("Đổi bộ quy tắc", "dept-rs") + "</div>", { icon: "shield-check" }) + "</div>";
  };
  V.rulesetList = function () {
    return '<details class="more"><summary>Các bộ quy tắc có trong hệ thống (' + D.rulesets.length + ")</summary>" + D.rulesets.map(function (r) {
      return '<div class="rs-item"><p><strong>' + esc(r.label) + "</strong> · file <code>" + esc(r.file) + "</code></p><p class=\"muted\">" + esc(r.status) + "</p>" +
        "<p>Đang dùng: " + esc(r.used.length ? r.used.join(", ") : "chưa khoa nào") + "</p>" + (r.diff.length ? "<ul>" + r.diff.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }).join("") + '<p class="muted">Thêm bộ quy tắc cho khoa mới: sao chép file mẫu trong thư mục rulesets/, sửa theo kết quả phỏng vấn khoa, rồi chọn ở ô “Đổi bộ quy tắc”.</p></details>';
  };
  V.noScheduler = function () {
    var no = D.depts.filter(function (d) { return d.xep === 0; });
    return no.length ? UI.banner("warn", "Chưa có người xếp lịch: " + esc(no.map(function (d) { return d.label; }).join(", ")) + ". Gán vai trò XEP_LICH ở trang “Gán vai trò”.")
      : UI.banner("ok", "Mọi lịch đều đã có ít nhất một người xếp lịch.");
  };
  SC.on("dept-add", function () {
    var name = (SC.ui.val("nd-name") || "").trim(), cd = SC.ui.val("nd-cd");
    if (!name) { UI.setError("nd-name", "Nhập tên khoa."); return; }
    if (D.depts.some(function (d) { return d.khoa.toLowerCase() === name.toLowerCase() && d.cd === cd; })) { UI.setError("nd-name", name + " đã có lịch " + D.chuc_danh[cd] + ". Chọn khoa hoặc chức danh khác."); return; }
    SC.sim("Đã thêm " + name + " · " + D.chuc_danh[cd], "tạo lịch mới với bộ quy tắc đã chọn. Gán người xếp lịch ở trang “Gán vai trò”.");
  });
  SC.on("dept-rs", function () {
    var d = SC.dept(SC.ui.val("cr-dept"));
    SC.sim("Đã đổi bộ quy tắc của " + d.label, "dùng bộ quy tắc mới cho mọi kỳ của khoa từ lần mở sau, kể cả khi kiểm tra kỳ đã chốt.");
  });

  function roleText(u) {
    var a = SC.account(u);
    if (a.admin) return "Quản trị";
    var asg = SC.assignsOf(u);
    return asg.length ? asg.map(function (x) { return SC.dept(x.dept).label + " · " + x.role; }).join(", ") : "–";
  }
  V.roleText = roleText;
  function accState(a) { return !a.active ? ["Đã tắt", "draft"] : a.locked ? ["Bị khóa", "err"] : ["Đang bật", "ok"]; }
  V.accState = accState;
  V.accountsAdmin = function (o) {
    o = o || {};
    var create = blk("Tạo tài khoản", '<div class="form-row">' + UI.field({ id: "na-user", label: "Tên đăng nhập", placeholder: "vd. nv13.demo", autocomplete: "off" }) +
      UI.field({ id: "na-name", label: "Tên hiển thị", placeholder: "vd. Điều dưỡng NV13 (giả lập)" }) + "</div>" +
      '<div class="req-acts">' + UI.btn("Tạo tài khoản", "acc-create", { kind: "primary", icon: "user-plus" }) + "</div>", { icon: "user-plus" });
    var list = UI.table([{ k: "user", t: "Tên đăng nhập" }, { k: "display", t: "Tên hiển thị" }, { k: "roles", t: "Vai trò", render: function (a) { return esc(roleText(a.user)); } },
      { k: "st", t: "Trạng thái", render: function (a) { var s = accState(a); return UI.pill(s[0], s[1]); } },
      { k: "act", t: "Thao tác", render: function (a) {
        return '<span class="row-acts">' + (a.locked ? UI.btn("Mở khóa", "acc-unlock", { data: { u: a.user }, icon: "lock-open" }) : "") +
          (a.admin ? "" : UI.btn("Đặt lại mật khẩu", "acc-reset", { data: { u: a.user }, icon: "key-round" }) + UI.btn(a.active ? "Tắt" : "Bật", "acc-toggle", { data: { u: a.user }, icon: "power" })) + "</span>";
      } }], D.accounts, { caption: "Danh sách tài khoản" });
    return (o.noCreate ? "" : create) + (o.noList ? "" : list);
  };
  function randomPw() {
    var cs = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    var buf = new Uint32Array(12);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < 12; i++) s += cs[buf[i] % cs.length];
    return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8);
  }
  /* Mật khẩu mới chỉ hiện đúng một lần, trong hộp thoại; đóng là không xem lại được */
  function showPwOnce(user, pw) {
    SC.dialog({
      title: "Mật khẩu của " + user + " (chỉ hiện một lần)", modal: true,
      html: '<p class="pw-once"><code>' + esc(pw) + "</code></p>" + UI.btn("Chép mật khẩu", "pw-copy", { icon: "clipboard-check", data: { pw: pw } }) +
        '<p class="muted">Đưa mật khẩu này cho người dùng ngay. Đóng hộp này thì không xem lại được; nếu mất, bấm “Đặt lại mật khẩu”.</p>' +
        '<p class="muted">Bản xem thử: mật khẩu được tạo ngẫu nhiên trong trình duyệt và không lưu ở đâu.</p>',
      actions: [{ label: "Đã đưa mật khẩu, đóng", kind: "primary" }],
    });
  }
  SC.on("pw-copy", function (el) {
    var pw = el.getAttribute("data-pw");
    if (navigator.clipboard) navigator.clipboard.writeText(pw).then(function () { SC.toast("Đã chép mật khẩu", "ok"); }, function () { SC.toast("Không chép được, hãy chép tay.", "warn"); });
  });
  SC.on("acc-create", function () {
    var u = (SC.ui.val("na-user") || "").trim().toLowerCase(), n = (SC.ui.val("na-name") || "").trim();
    UI.setError("na-user", ""); UI.setError("na-name", "");
    if (!/^[a-z0-9._-]{3,30}$/.test(u)) return UI.setError("na-user", "Tên đăng nhập 3–30 ký tự, chỉ chữ thường không dấu, số, dấu chấm, gạch.");
    if (SC.account(u)) return UI.setError("na-user", "Tên đăng nhập đã có. Chọn tên khác.");
    if (!n) return UI.setError("na-name", "Nhập tên hiển thị.");
    SC.toast("Đã tạo " + u + " (bản xem thử)", "info", "Chưa lưu gì. App thật sẽ tạo tài khoản; gán khoa và vai trò ở trang “Gán vai trò”.");
    showPwOnce(u, randomPw());
  });
  SC.on("acc-reset", function (el) {
    var u = el.getAttribute("data-u");
    SC.toast("Đã đặt lại mật khẩu của " + u + " (bản xem thử)", "info", "App thật sẽ đổi mật khẩu và đăng xuất " + u + " khỏi mọi nơi.");
    showPwOnce(u, randomPw());
  });
  SC.on("acc-unlock", function (el) { SC.sim("Đã mở khóa " + el.getAttribute("data-u"), "xóa số lần sai mật khẩu và mở khóa tài khoản."); });
  SC.on("acc-toggle", function (el) {
    var u = el.getAttribute("data-u"), a = SC.account(u);
    if (u === SC.session.user) { SC.toast("Không tắt được chính tài khoản đang dùng.", "err"); return; }
    SC.sim(a.active ? "Đã tắt " + u + ". Người này không đăng nhập được nữa" : "Đã bật " + u, a.active ? "tắt tài khoản và đăng xuất người đó khỏi mọi nơi." : "bật lại tài khoản.");
  });

  /* Gán vai trò: mã NV lọc theo khoa, mã đã gán cho người khác trong cùng khoa không hiện */
  V.roles = function (pre) {
    var accs = D.accounts.filter(function (a) { return !a.admin; }).map(function (a) { return a.user; });
    var u = pre && pre.user && accs.indexOf(pre.user) >= 0 ? pre.user : accs[0];
    var d = pre && pre.dept || D.depts[0].id;
    return blk("Gán vai trò", '<p class="muted">Một người có thể có vai trò ở nhiều khoa. Vai trò tính riêng cho từng khoa.</p><div id="rl-form">' + roleForm(u, d) + "</div>", { icon: "user-cog" }) +
      UI.table([{ k: "user", t: "Tài khoản" }, { k: "dept", t: "Khoa", render: function (a) { return esc(SC.dept(a.dept).label); } }, { k: "role", t: "Vai trò" },
        { k: "staff", t: "Mã NV", render: function (a) { return esc(a.staff || "–"); } },
        { k: "x", t: "", render: function (a) { return UI.btn("Bỏ khỏi khoa", "rl-unassign", { data: { u: a.user, d: a.dept }, icon: "user-minus" }); } }],
        D.assigns.slice().sort(function (a, b) { return a.dept === b.dept ? (a.role < b.role ? 1 : -1) : (a.dept < b.dept ? -1 : 1); }), { caption: "Vai trò đã gán" });
  };
  function roleForm(u, d, role, staff) {
    var accs = D.accounts.filter(function (a) { return !a.admin; }).map(function (a) { return a.user; });
    var old = SC.assign(u, d);
    role = role || (old ? old.role : D.roles[0]);
    var taken = D.assigns.filter(function (a) { return a.dept === d && a.user !== u && a.staff; }).map(function (a) { return a.staff; });
    var codes = (SC.rules(d).codes || []).filter(function (c) { return taken.indexOf(c) < 0; });
    staff = staff != null ? staff : (old ? old.staff : "");
    return '<div class="form-row" data-chg="rl-form">' + UI.field({ id: "rl-u", type: "select", label: "Tài khoản", options: accs, value: u }) +
      UI.field({ id: "rl-d", type: "select", label: "Khoa", options: D.depts.map(function (x) { return opt(x.id, x.label); }), value: d }) +
      UI.field({ id: "rl-r", type: "select", label: "Vai trò", options: D.roles, value: role }) +
      UI.field({ id: "rl-s", type: "select", label: "Mã NV trong lịch", options: [opt("", "– Không có –")].concat(codes.map(function (c) { return opt(c, c); })), value: staff,
        hint: codes.length ? "Mã đã gán cho người khác trong cùng khoa không hiện trong danh sách." : "Lịch này chưa có kỳ nên chưa có mã NV để gán." }) + "</div>" +
      (old ? '<p class="muted">' + esc(u) + " đang là <strong>" + esc(old.role) + "</strong>" + (old.staff ? " (mã " + esc(old.staff) + ")" : "") + " ở " + esc(SC.dept(d).label) + ".</p>" : "") +
      '<div class="req-acts">' + UI.btn("Gán", "rl-assign", { kind: "primary", icon: "user-check" }) + "</div>";
  }
  SC.onChange("rl-form", function (el, e) {
    var id = e.target.id, u = SC.ui.val("rl-u"), d = SC.ui.val("rl-d");
    if (id === "rl-u" || id === "rl-d") document.getElementById("rl-form").innerHTML = roleForm(u, d);
  });
  SC.on("rl-assign", function () {
    var u = SC.ui.val("rl-u"), d = SC.ui.val("rl-d"), role = SC.ui.val("rl-r"), staff = SC.ui.val("rl-s"), old = SC.assign(u, d), label = SC.dept(d).label;
    if (old && (old.role !== role || (old.staff || "") !== staff)) {
      SC.dialog({ title: "Đổi vai trò?", html: "<p>" + esc(u) + " đang là <strong>" + esc(old.role) + "</strong>" + (old.staff ? " (mã " + esc(old.staff) + ")" : "") + " ở " + esc(label) +
        ". Đổi thành <strong>" + esc(role) + "</strong>" + (staff ? " (mã " + esc(staff) + ")" : "") + "?</p>",
        actions: [{ label: "Đổi vai trò", kind: "primary", onClick: function () { SC.sim("Đã đổi vai trò của " + u + " thành " + role, "lưu vai trò mới ở " + label + "."); } }, { label: "Hủy" }] });
    } else if (old) {
      SC.toast(u + " đã có vai trò " + role + " ở " + label + ". Không có gì thay đổi.", "info");
    } else {
      SC.sim("Đã gán " + u + " vào " + label + " với vai trò " + role, "lưu vai trò; người đó thấy lịch này ở bước chọn khoa.");
    }
  });
  SC.on("rl-unassign", function (el) {
    var u = el.getAttribute("data-u"), d = SC.dept(el.getAttribute("data-d"));
    SC.dialog({ title: "Bỏ khỏi khoa?", html: "<p>" + esc(u) + " sẽ không vào được " + esc(d.label) + " nữa.</p>",
      actions: [{ label: "Bỏ khỏi khoa", kind: "danger", onClick: function () { SC.sim("Đã bỏ " + u + " khỏi " + d.label, "xóa vai trò của " + u + " ở lịch này."); } }, { label: "Hủy" }] });
  });

  /* Sao lưu dữ liệu */
  V.backup = function () {
    var B = D.data_page;
    return '<p class="muted">Toàn bộ dữ liệu của app (khoa, tài khoản, kỳ lịch, yêu cầu, nhật ký) nằm trong một file CSDL trên máy chạy app: <code>' + esc(B.db) +
      "</code>. Chỉ dữ liệu giả lập; không đưa file này lên GitHub hay dịch vụ ngoài.</p>" +
      blk("Tải file sao lưu", '<p class="muted">Nên tải trước và sau mỗi buổi thử với người dùng. File .db mở lại được bằng nút “Khôi phục” bên dưới.</p>' +
        '<div class="req-acts">' + UI.btn("Tải file sao lưu (.db)", "bk-dl", { kind: "primary", icon: "database-backup" }) + "</div>", { icon: "database-backup" }) +
      blk("Khôi phục từ file sao lưu", UI.banner("warn", "Khôi phục <strong>thay toàn bộ</strong> dữ liệu hiện tại bằng dữ liệu trong file. Máy tự sao lưu dữ liệu hiện tại trước. Mọi người, kể cả bạn, phải đăng nhập lại.") +
        '<div data-chg="bk-restore">' + UI.field({ id: "bk-file", type: "file", label: "File sao lưu (.db, tối đa 5 MB)", accept: ".db" }) +
        UI.field({ id: "bk-ok", type: "checkbox", label: "Tôi hiểu dữ liệu hiện tại sẽ được thay bằng file này." }) + "</div>" +
        '<div class="req-acts">' + UI.btn("Khôi phục", "bk-restore", { icon: "rotate-ccw", disabled: true }) + "</div>", { icon: "rotate-ccw" }) +
      blk("Đặt lại dữ liệu demo", '<p class="muted">Xóa toàn bộ dữ liệu, tạo lại khoa, tài khoản demo (mật khẩu “demo”) và các kỳ lịch giả lập như lúc mới cài. Máy tự sao lưu dữ liệu hiện tại trước. Mất khoảng 20–30 giây.</p>' +
        '<div data-inp="bk-word">' + UI.field({ id: "bk-word", label: "Gõ " + B.reset_word + " để xác nhận", autocomplete: "off" }) + "</div>" +
        '<div class="req-acts">' + UI.btn("Đặt lại dữ liệu demo", "bk-reset", { kind: "danger", icon: "refresh-cw", disabled: true }) + '</div><div id="bk-reset-out" aria-live="polite"></div>', { icon: "refresh-cw", cls: "danger-zone" }) +
      '<details class="more"><summary>Bản tự sao lưu trước khi khôi phục / đặt lại</summary>' +
      (B.auto.length ? '<ul class="list">' + B.auto.map(function (f) { return "<li><span>" + esc(f.name + " · " + f.at + " · " + f.kb + " KB") + "</span>" + UI.btn("Tải", "bk-auto", { data: { n: f.name } }) + "</li>"; }).join("") + "</ul>"
        : '<p class="muted">Chưa có bản nào.</p>') + '<p class="muted">Giữ ' + B.keep + " bản mới nhất trong <code>" + esc(B.backup_dir) + "</code>.</p></details>";
  };
  SC.onChange("bk-restore", function () {
    var f = document.getElementById("bk-file"), ok = document.getElementById("bk-ok");
    var b = SC.qs('[data-act="bk-restore"]');
    if (b) b.disabled = !(f.files.length && ok.checked);
  });
  SC.onChange("bk-word", function () {
    var v = (SC.ui.val("bk-word") || "").trim().toUpperCase();
    var b = SC.qs('[data-act="bk-reset"]');
    if (b) b.disabled = v !== D.data_page.reset_word;
  });
  SC.on("bk-dl", function () { SC.download("sc04_sao_luu_" + D.today.replace(/-/g, "") + ".db", "chép file CSDL đang chạy thành file .db và tải về máy."); });
  SC.on("bk-restore", function () { SC.sim("Đã khôi phục dữ liệu từ file sao lưu. Đăng nhập lại", "tự sao lưu dữ liệu hiện tại, thay CSDL bằng file đã chọn, rồi đăng xuất mọi người."); });
  SC.on("bk-reset", function () {
    var out = document.getElementById("bk-reset-out");
    SC.loading(out, "Đang tạo lại dữ liệu giả lập (xếp 2 kỳ lịch)…", 1200, function () {
      out.innerHTML = "";
      SC.sim("Đã đặt lại dữ liệu demo. Đăng nhập lại (mật khẩu “demo”)", "tự sao lưu, xóa toàn bộ dữ liệu, tạo lại khoa, tài khoản demo và các kỳ lịch giả lập, rồi đăng xuất mọi người.");
    });
  });
  SC.on("bk-auto", function (el) { SC.download(el.getAttribute("data-n"), "tải bản tự sao lưu này về máy."); });

  // ============================== Cảnh báo bộ quy tắc mẫu / giả lập ==============================
  V.rulesetWarning = function (dept) {
    var d = SC.dept(dept);
    if (!d || !d.rs_unconfirmed) return "";
    var kind = d.rs_template ? "<strong>bộ quy tắc mẫu</strong> (sao chép từ Khoa Sản)" : "<strong>bộ quy tắc giả lập</strong> do nhóm tự đặt";
    return UI.banner("warn", "Khoa này đang dùng " + kind + ", chưa được khoa xác nhận. Lịch máy xếp chỉ để thử." +
      (d.rs_diff.length ? '<details class="more"><summary>Khác Khoa Sản (' + d.rs_diff.length + ")</summary><ul>" + d.rs_diff.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details>" : ""));
  };
})();
