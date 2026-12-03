/* Bản A · Hàng đợi việc (skill: frontend-design-repo · màu: Facebook)
 * Mọi thứ cần quyết định nằm trong một hàng đợi; mở việc ra là xử lý được ngay.
 * Công cụ không phải "việc" (bảng lịch, kỳ, nhân sự, giờ thừa, Excel, điều kiện) mở bằng Ctrl+K hoặc nút Công cụ,
 * hiện dạng tấm trượt đè lên hàng đợi.
 */
(function () {
  "use strict";
  var SC = window.SC, D = SC.D, UI = SC.ui, esc = SC.esc, icon = SC.icon;
  var root = document.getElementById("app");
  if (!D) { root.innerHTML = '<p class="boot">Không tải được dữ liệu (core/data.js). Chạy lại html_redesign/_build/export_data.py.</p>'; return; }
  var V = SC.view, ST = SC.state;
  var LS = { loginMsg: null, loginInfo: null, lastUser: "" };

  // ============================== Tiện ích ==============================
  function strip(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase(); }
  function dept() { return SC.session && SC.session.dept; }
  function sv() { return SC.staffView(SC.session.user, dept()); }
  function meta(list) { return '<span class="q-meta">' + list.filter(Boolean).map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</span>"; }

  // ============================== Đăng nhập ==============================
  function whereText(u) {
    var a = SC.account(u);
    if (a.admin) return "Quản trị hệ thống";
    var asg = SC.assignsOf(u);
    var xep = asg.filter(function (x) { return x.role === D.XEP; }), xem = asg.filter(function (x) { return x.role === D.XEM; });
    var khoa = {};
    asg.forEach(function (x) { khoa[SC.dept(x.dept).khoa] = 1; });
    var parts = [];
    if (xep.length) parts.push("Xếp lịch " + xep.length + " lịch");
    if (xem.length) parts.push("Xem " + xem.map(function (x) { return SC.dept(x.dept).label + (x.staff ? " (" + x.staff + ")" : ""); }).join(", "));
    return parts.join("; ") + (Object.keys(khoa).length > 1 ? " ở " + Object.keys(khoa).length + " khoa" : "");
  }
  function renderLogin() {
    document.title = "Đăng nhập · Xếp lịch trực";
    var quick = [[D.demo_scheduler, "Xếp lịch", "calendar-days"]].concat(D.demo_staff.map(function (s) { return [s[0], s[1], "user-round"]; }))
      .concat([["admin.demo", "Quản trị", "shield"]]);
    var others = D.accounts.filter(function (a) { return quick.every(function (q) { return q[0] !== a.user; }); });
    root.innerHTML = '<div class="login">' +
      '<header class="login-brand">' + icon("calendar-days", 20) + "<span>Xếp lịch trực</span></header>" +
      '<main id="main" class="login-main" tabindex="-1">' +
      '<section class="login-form" aria-labelledby="lg-h"><h1 id="lg-h">Đăng nhập</h1>' +
      '<p class="muted">Đăng nhập để xem và xếp lịch của khoa. Bản demo chỉ dùng tài khoản giả lập; bản thật đăng nhập bằng tài khoản bệnh viện (SSO).</p>' +
      (LS.loginInfo ? UI.banner("ok", esc(LS.loginInfo)) : "") + (LS.loginMsg ? UI.banner("err", esc(LS.loginMsg)) : "") +
      '<form id="lg-form" novalidate>' + UI.field({ id: "lg-u", label: "Tên đăng nhập", placeholder: "vd. nv3.demo", autocomplete: "username", value: LS.lastUser }) +
      UI.field({ id: "lg-p", type: "password", label: "Mật khẩu", autocomplete: "current-password", hint: "Mật khẩu demo: demo. Sai " + D.max_fails + " lần, tài khoản bị khóa " + D.lock_minutes + " phút." }) +
      '<button type="submit" class="btn btn-primary btn-wide">' + icon("log-in", 16) + "<span>Đăng nhập</span></button></form></section>" +
      '<section class="login-quick" aria-labelledby="lq-h"><h2 id="lq-h">Vào nhanh bằng tài khoản demo</h2>' +
      '<table class="tbl tbl-quick"><thead><tr><th scope="col">Vai trò</th><th scope="col">Tài khoản</th><th scope="col">Vào được</th><th scope="col"><span class="sr-only">Vào</span></th></tr></thead><tbody>' +
      quick.map(function (q) {
        return "<tr><th scope=\"row\">" + icon(q[2], 16) + " " + esc(q[1]) + "</th><td><code>" + esc(q[0]) + "</code></td><td>" + esc(whereText(q[0])) + "</td><td>" +
          UI.btn("Vào", "quick", { data: { u: q[0] }, kind: q[0] === D.demo_scheduler ? "primary" : "", aria: "Vào bằng " + q[0] }) + "</td></tr>";
      }).join("") + "</tbody></table>" +
      '<details class="more"><summary>Tài khoản demo khác (gõ tên ở ô bên trái, mật khẩu demo)</summary><ul class="plain">' +
      others.map(function (a) { return "<li><code>" + esc(a.user) + "</code> " + esc(a.display) + ": " + esc(whereText(a.user)) + "</li>"; }).join("") + "</ul></details></section></main></div>";
    var f = document.getElementById("lg-form");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      doLogin(SC.ui.val("lg-u"), SC.ui.val("lg-p"));
    });
    setTimeout(function () { var u = document.getElementById(LS.lastUser ? "lg-p" : "lg-u"); if (u) u.focus(); }, 0);
  }
  function doLogin(u, p) {
    var r = SC.login(u, p);
    LS.lastUser = u || "";
    if (r.err) { LS.loginMsg = r.err; LS.loginInfo = null; renderLogin(); return; }
    LS.loginMsg = LS.loginInfo = null;
    SC.start(r.acc);
    location.hash = "#/";
    SC.rerender();
  }
  SC.on("quick", function (el) { doLogin(el.getAttribute("data-u"), D.demo_password); });
  SC.on("logout", function () {
    SC.logout();
    LS.loginInfo = "Đã đăng xuất."; LS.loginMsg = null;
    location.hash = "#/";
    SC.rerender();
  });

  // ============================== Chọn khoa, chọn lịch ==============================
  function chooserBody(q) {
    var list = SC.khoaOf(SC.session.user);
    if (!list.length) return UI.empty("building-2", "Tài khoản chưa được gán vào khoa nào.", "Nhờ quản trị gán khoa và vai trò.") ;
    var shown = list.filter(function (k) { return !q || strip(k.khoa).indexOf(strip(q)) >= 0; });
    return (list.length > 6 ? '<div class="ch-search">' + UI.field({ id: "ch-q", label: "Tìm khoa", placeholder: "Gõ một phần tên khoa", value: q || "" }) + "</div>" : "") +
      (shown.length ? '<ul class="ch-list">' + shown.map(function (k) {
        return '<li class="ch-row"><div class="ch-k"><strong>' + esc(k.khoa) + "</strong>" + (k.wait ? '<span class="ch-wait">' + icon("inbox", 14) + k.wait + " việc đang chờ bạn</span>" : "") + "</div>" +
          '<div class="ch-units">' + k.units.map(function (u) {
            var d = u.dept, m = u.mine;
            var rs = d.rs_unconfirmed ? '<span class="tiny">' + (d.rs_template ? "quy tắc mẫu" : "quy tắc giả lập") + "</span>" : "";
            if (!m) return '<button type="button" class="unit is-off" disabled title="Bạn chưa được gán vào lịch này. Nhờ quản trị gán vai trò.">' + icon("lock", 14) + "<span>" + esc(d.cd_label) + "</span><span class=\"tiny\">chưa có quyền</span></button>";
            var cur = d.cur ? d.cur.label + (d.cur.locked ? " · đã chốt" : " · nháp") : "chưa có kỳ";
            return '<button type="button" class="unit' + (m.role === D.XEP ? " is-xep" : "") + '" data-act="pick-unit" data-d="' + d.id + '">' + icon(d.cd === "BS" ? "stethoscope" : d.cd === "DS" ? "pill" : "heart-pulse", 16) +
              "<span>" + esc(d.cd_label) + '</span><span class="tiny">' + esc(D.role_label[m.role]) + (m.staff ? " · mã " + esc(m.staff) : "") + "</span><span class=\"tiny\">" + esc(cur) + "</span>" + rs + "</button>";
          }).join("") + "</div></li>";
      }).join("") + "</ul>" : UI.empty("search", "Không có khoa nào khớp.", "Xóa ô tìm kiếm để xem tất cả."));
  }
  function renderChooser() {
    document.title = "Chọn lịch · Xếp lịch trực";
    root.innerHTML = topbar(true) + '<main id="main" class="chooser" tabindex="-1"><h1>Chọn lịch để làm việc</h1>' +
      '<p class="muted">Mỗi khoa có lịch riêng theo chức danh (Điều dưỡng, Bác sĩ; Dược sĩ với Khoa Dược). Lịch bạn chưa có quyền hiện mờ. Đổi lịch bất cứ lúc nào ở nút tên khoa trên thanh trên.</p>' +
      '<div id="ch-body">' + chooserBody("") + "</div></main>";
  }
  document.addEventListener("input", function (e) {
    if (e.target.id === "ch-q") {
      var box = e.target.closest("#ch-body, .sc-dlg-body"), v = e.target.value;
      var host = box.id === "ch-body" ? box : box.querySelector("#ch-pop");
      host.innerHTML = chooserBody(v);
      var i = document.getElementById("ch-q"); i.focus(); i.setSelectionRange(v.length, v.length);
    }
  });
  SC.on("pick-unit", function (el) {
    SC.setDept(el.getAttribute("data-d"));
    var dlg = document.querySelector(".sc-dlg-backdrop .sc-dlg-x");
    if (dlg) dlg.click();
    location.hash = "#/";
    SC.rerender();
  });
  SC.on("switch-unit", function () {
    SC.dialog({ title: "Đổi lịch, đổi khoa", wide: true, html: '<div id="ch-pop">' + chooserBody("") + "</div>", actions: [{ label: "Đóng" }] });
  });

  // ============================== Thanh trên ==============================
  function topbar(bare) {
    var s = SC.session, d = dept() ? SC.dept(dept()) : null, role = SC.role();
    var ctx = s.admin ? '<span class="ctx is-static">' + icon("shield", 16) + "<span>Quản trị hệ thống</span></span>"
      : d ? '<button type="button" class="ctx" data-act="switch-unit" aria-label="Đổi lịch hoặc khoa (đang ở ' + esc(d.label) + ")\">" +
        icon(d.cd === "BS" ? "stethoscope" : d.cd === "DS" ? "pill" : "heart-pulse", 16) + '<span class="ctx-k">' + esc(d.khoa) + '</span><span class="ctx-cd">' + esc(d.cd_label) + "</span>" +
        '<span class="ctx-role">' + esc(D.role_label[role] || "") + "</span>" + icon("chevron-down", 16) + "</button>" : "";
    var n = 0;
    if (!bare) n = activeTasks().length;
    document.title = (n ? "(" + n + ") " : "") + "Xếp lịch trực";
    return '<header class="topbar"><div class="tb-brand">' + icon("calendar-days", 20) + "<span>Xếp lịch trực</span></div>" + ctx +
      (bare ? '<span class="tb-fill"></span>' : '<button type="button" class="tb-search" data-act="palette" aria-keyshortcuts="Control+K">' + icon("search", 16) +
        '<span>Tìm việc, mã NV, công cụ…</span><kbd>Ctrl K</kbd></button>' +
        UI.btn("Công cụ", "palette", { icon: "layout-grid", cls: "tb-tools", data: { mode: "tools" } })) +
      '<span class="tb-session" title="Phiên đăng nhập hết hạn lúc ' + SC.expiresText() + '">' + icon("clock", 16) + "<span>Hết phiên " + SC.expiresText() + "</span></span>" +
      '<details class="tb-user"><summary aria-label="Tài khoản: ' + esc(s.display) + '">' + icon("user-round", 20) + '<span class="tb-name">' + esc(s.display) + "</span></summary>" +
      '<div class="menu" role="menu"><p class="menu-who"><strong>' + esc(s.display) + "</strong><span>" + esc(s.user) + "</span></p>" +
      (bare ? "" : '<a role="menuitem" href="#/cong-cu/tai-khoan">' + icon("key-round", 16) + "<span>Tài khoản của tôi</span></a>") +
      (!s.admin && SC.assignsOf(s.user).length > 1 ? '<button type="button" role="menuitem" data-act="switch-unit">' + icon("building-2", 16) + "<span>Đổi lịch, đổi khoa</span></button>" : "") +
      '<button type="button" role="menuitem" data-act="logout">' + icon("log-out", 16) + "<span>Đăng xuất</span></button>" +
      '<p class="menu-note">Phiên hết hạn lúc ' + SC.expiresText() + ". Bản xem thử không lưu phiên; đường dẫn có ?as= để mở lại.</p></div></details></header>";
  }

  // ============================== Việc: người xếp lịch ==============================
  var TYPES = {
    ky: ["Kỳ lịch", "calendar-range"], loi: ["Lỗi quy tắc", "circle-alert"], cb: ["Cảnh báo", "triangle-alert"], nghi: ["Nghỉ", "calendar-x"],
    doica: ["Đổi ca", "repeat"], trong: ["Ca trống", "user-x"], sk: ["Sự kiện", "flag"], gio: ["Giờ thừa", "scale"], nv: ["Nguyện vọng", "message-square"],
    hoi: ["Nhờ tôi", "message-square"], tb: ["Thông báo", "bell"], yc: ["Yêu cầu của tôi", "send"], han: ["Hạn gửi", "alarm-clock"], ca: ["Ca tới", "calendar-clock"],
    qt: ["Quản trị", "shield"],
  };
  function groupBy(list, key) { var o = {}; list.forEach(function (x) { (o[x[key]] = o[x[key]] || []).push(x); }); return o; }
  function schedTasks(dp) {
    var out = [];
    if (!SC.isSan(dp)) {
      out.push({ id: "ky-new", type: "ky", title: "Chưa có kỳ lịch nào", meta: [esc(SC.dept(dp).label), "tạo kỳ đầu tiên"], urg: 1,
        body: function () { return V.periods(dp); }, bar: "Tạo kỳ: kỳ mới ở trạng thái Nháp, nhân viên chưa thấy cho đến khi chốt." });
      return out;
    }
    var dr = SC.draftOf(dp);
    if (dr && !ST.locked[dr.info.id]) {
      var pid = dr.info.id, ck = V.checksOf(pid), solved = V.isSolved(pid), m = ck.metrics;
      out.push({ id: "ky-" + pid, type: "ky", urg: 1, pid: pid,
        title: dr.info.label + (solved ? (ST.saved[pid] ? ": đã xếp, chờ chốt" : ": đã xếp, chờ lưu nháp") : ": chưa xếp"),
        meta: [esc(dr.info.range), m.ok + "/" + m.total + " quy tắc bắt buộc đạt", m.warns + " cảnh báo"],
        tags: [UI.pill("Nháp", "draft", "square-pen")], body: function () { return kyBody(pid); },
        bar: solved ? (ST.saved[pid] ? "Chốt: nhân viên thấy lịch ngay sau khi chốt." : "Lưu nháp " + V.baseDirty(pid) + " ô máy vừa xếp, rồi chốt.")
          : "Xếp lịch giúp tôi: máy giữ ô có sẵn và ô bạn đã nhập, xếp các ô còn lại của khối nội trú." });
      ruleTasks(out, pid, ck, true);
      if (ck.prefs.some(function (x) { return !x.met; })) {
        var un = ck.prefs.filter(function (x) { return !x.met; });
        out.push({ id: "nv-" + pid, type: "nv", urg: 3, title: un.length + " nguyện vọng ca chưa đáp ứng", meta: [esc(dr.info.label)],
          body: function () { return UI.prefs(ck.prefs); }, bar: "Nguyện vọng không bắt buộc; sửa trên bảng nếu muốn đáp ứng." });
      }
    }
    D.periods.filter(function (p) { return p.locked; }).forEach(function (p) { ruleTasks(out, p.id, SC.period(p.id).checks, false); });
    D.leaves_pending.forEach(function (r) {
      var key = "leave-" + r.id;
      if (ST.done[key] || ST.done[key + "-rj"]) return;
      out.push({ id: key, type: "nghi", urg: r.late ? 0 : 1, title: r.staff + " xin " + (r.label || r.code),
        meta: [esc(r.range), r.period ? esc(r.period.label) : "kỳ chưa tạo", "gửi " + esc(r.created)],
        tags: (r.late ? [UI.pill("Gửi muộn", "late", "clock")] : []).concat((r.warnings || []).length ? [UI.pill(r.warnings.length + " cảnh báo", "warn")] : []),
        body: function () { return V.leaveReq(r); }, bar: V.leaveConsequence(r) });
    });
    if (D.adjust) {
      D.adjust.swaps.forEach(function (sw) {
        var key = "swap-" + sw.id;
        if (ST.done[key] || ST.done[key + "-rj"]) return;
        out.push({ id: key, type: "doica", urg: 1, title: sw.from + " đổi ca với " + sw.to, meta: [esc(sw.give_label), sw.take ? "nhận lại " + esc(sw.take) : sw.to + " trực thay", "gửi " + esc(sw.created)],
          tags: sw.new_errors.length ? [UI.pill(sw.new_errors.length + " lỗi mới", "err")] : [],
          body: function () { return V.swapReq(sw); },
          bar: "Duyệt: " + sw.changes.map(function (c) { return c.staff + " " + (c.after || "nghỉ") + " " + c.date; }).join(", ") + ". Hai người nhận thông báo ngay." });
      });
      D.adjust.vacancies.forEach(function (v) {
        var key = "vac-" + v.id;
        if (ST.done[key]) return;
        out.push({ id: key, type: "trong", urg: 0, title: "Ca " + v.shift + " " + v.date + " đang trống", meta: [v.left + " nghỉ đã duyệt", "chỗ cọc " + (v.tier || "–"), v.cands.length + " người thay gợi ý"],
          tags: v.past ? [UI.pill("Đã qua", "draft")] : [], vac: v, body: function () { return V.vacancy(v); }, bar: "" });
      });
      D.adjust.gaps.forEach(function (g) {
        var key = "gap-" + g.i + g.shift;
        if (ST.done[key]) return;
        out.push({ id: key, type: "sk", urg: 0, title: "Ngày sự kiện " + g.date + " thiếu người tua " + g.shift, meta: ["có " + g.have + "/" + g.need],
          body: function () { return V.gap(g); }, bar: "Bổ sung: người được chọn làm thêm giờ, phần thừa vào sổ nghỉ bù." });
      });
    }
    D.overtime.locked.rows.filter(function (r) { return r.overdue_h > 0; }).forEach(function (r) {
      out.push({ id: "ot-" + r.staff, type: "gio", urg: 2, title: r.staff + " có giờ thừa quá hạn nghỉ bù", meta: [r.overdue],
        body: function () { return UI.otDetail(r) + '<p class="muted">Xếp nghỉ bù (NB) trong kỳ nháp, hoặc ghi điều chỉnh tay theo quyết định của khoa.</p>'; },
        bar: "Mở Giờ thừa, nghỉ bù để ghi điều chỉnh tay." });
    });
    return out;
  }
  var HINT = {
    V1: "Thiếu người tua D/N.", V2: "Tua không có Lead hoặc người thay Lead.", V3: "Sau ca N, hôm sau phải nghỉ ban ngày.", V6: "Thiếu người trực CN, hoặc người CN đi làm ca khác.",
    V7: "Chủ nhật, ngày lễ cần ít nhất 1 điều dưỡng nội trú làm AD.", V12: "Người nội trú chưa đủ giờ tối thiểu của tuần trọn T2–CN.", V11: "Người nội trú chưa đủ giờ tối thiểu của kỳ.",
  };
  function ruleTasks(out, pid, ck, draft) {
    var P = SC.period(pid), loi = ck.vio.filter(function (v) { return v.sev === "loi"; }), g = groupBy(loi, "rule");
    Object.keys(g).sort().forEach(function (rule) {
      var list = g[rule];
      out.push({ id: "loi-" + pid + "-" + rule, type: "loi", urg: draft ? 2 : 0, pid: pid, rule: rule,
        title: rule + " · " + D.rules_text[rule], meta: [esc(P.info.label), list.length + " chỗ vi phạm", draft ? "kỳ nháp" : "kỳ đã chốt"],
        tags: [UI.pill(list.length + " lỗi", "err")], body: function () { return ruleBody(pid, rule, list, draft); },
        bar: draft ? "Xếp lịch giúp tôi: máy điền ô trống để hết lỗi, hoặc mở bảng tại chỗ lỗi để sửa tay." : "Kỳ đã chốt: sửa bằng điều chỉnh sau chốt (ca trống, nghỉ đột xuất, đổi trực)." });
    });
    var w = ck.vio.filter(function (v) { return v.sev === "cb"; });
    if (w.length) {
      var rules = Object.keys(groupBy(w, "rule")).sort().join(", ");
      out.push({ id: "cb-" + pid, type: "cb", urg: 3, pid: pid, title: w.length + " cảnh báo (" + rules + ")", meta: [esc(P.info.label), "quy tắc nên có"],
        body: function () { return '<ul class="msgs is-warn">' + w.map(function (v) { return "<li>" + icon("triangle-alert", 14) + "<span>" + SC.md(v.msg) + "</span></li>"; }).join("") + "</ul>"; },
        bar: "Cảnh báo không chặn việc chốt lịch." });
    }
  }
  function ruleBody(pid, rule, list, draft) {
    var P = SC.period(pid), raw = V.rawOf(pid);
    var rows = list.slice(0, 80).map(function (v) {
      var r = v.staff ? raw.rows.map(function (x) { return x.code; }).indexOf(v.staff) : -1;
      return { date: v.date || "–", staff: v.staff || "cả ngày", msg: v.msg, r: r, day: v.day };
    });
    return '<p class="rule-hint">' + icon("info", 16) + "<span>" + esc(HINT[rule] || D.rules_text[rule]) + (D.assumed.indexOf(rule) >= 0 ? " " + UI.assume() : "") + "</span></p>" +
      UI.table([{ k: "date", t: "Ngày" }, { k: "staff", t: "Mã NV" }, { k: "msg", t: "Nội dung", render: function (x) { return SC.md(x.msg.replace(/^[^:]+: /, "")); } },
        { k: "go", t: "", render: function (x) {
          return draft && x.day != null ? '<a class="btn btn-ghost btn-sm" href="#/cong-cu/bang-lich/' + pid + "?o=" + (x.r >= 0 ? x.r : 0) + "|" + x.day + '">' + icon("table", 14) + "<span>Mở ô</span></a>"
            : '<a class="btn btn-ghost btn-sm" href="#/cong-cu/bang-lich/' + pid + '">' + icon("table", 14) + "<span>Xem bảng</span></a>";
        } }], rows, { caption: "Các chỗ vi phạm " + rule }) +
      (list.length > 80 ? '<p class="muted">… và ' + (list.length - 80) + " chỗ khác.</p>" : "") +
      '<div class="req-acts">' + (draft ? UI.btn("Xếp lịch giúp tôi", "solve", { kind: "primary", icon: "wand-sparkles", data: { pid: pid } }) +
        '<a class="btn btn-secondary" href="#/cong-cu/bang-lich/' + pid + '">' + icon("table", 16) + "<span>Mở bảng lịch</span></a>"
        : relatedVacancy(list) + '<a class="btn btn-secondary" href="#/ghi/nghi-dot-xuat">' + icon("user-x", 16) + "<span>Ghi nhận nghỉ đột xuất</span></a>") + "</div>";
  }
  /* Lỗi của kỳ đã chốt thường do ca trống sau khi duyệt nghỉ: dẫn thẳng tới việc ca trống cùng ngày */
  function relatedVacancy(list) {
    if (!D.adjust) return "";
    var days = list.map(function (v) { return v.day; });
    var v = D.adjust.vacancies.filter(function (x) { return days.indexOf(x.i) >= 0 && !ST.done["vac-" + x.id]; })[0];
    return v ? '<a class="btn btn-primary" href="#/viec/vac-' + v.id + '">' + icon("user-x", 16) + "<span>Chọn người thay ca " + esc(v.shift + " " + v.date) + "</span></a>" : "";
  }
  function kyBody(pid) {
    var P = SC.period(pid), ck = V.checksOf(pid), solved = V.isSolved(pid);
    var groups = groupBy(ck.vio.filter(function (v) { return v.sev === "loi"; }), "rule");
    var msg = solved ? UI.banner("ok", "Đã xếp xong trong " + String(P.solved.wall_time).replace(".", ",") + " giây. " + esc(P.solved.status_text) +
      " Kiểm tra độc lập ngay sau khi xếp: đạt " + P.solved.verified[0] + "/" + P.solved.verified[1] + " quy tắc bắt buộc.", "Kết quả Xếp lịch giúp tôi") : "";
    var acts = solved && !ST.saved[pid] ? UI.btn("Lưu nháp (" + V.baseDirty(pid) + ")", "save-draft", { kind: "primary", icon: "save", data: { pid: pid } })
      : solved ? UI.btn("Chốt lịch", "lock", { kind: "primary", icon: "lock", data: { pid: pid } })
        : UI.btn("Xếp lịch giúp tôi", "solve", { kind: "primary", icon: "wand-sparkles", data: { pid: pid } });
    return V.periodLine(P) + msg + UI.metrics(ck.metrics) +
      (Object.keys(groups).length ? '<h4 class="sub-h">Lỗi theo quy tắc</h4><ul class="rule-links">' + Object.keys(groups).sort().map(function (r) {
        return '<li><a href="#/viec/loi-' + pid + "-" + r + '">' + UI.pill(groups[r].length + " lỗi", "err") + "<span>" + esc(r + " · " + D.rules_text[r]) + "</span></a></li>";
      }).join("") + "</ul>" : UI.banner("ok", "Không còn lỗi quy tắc bắt buộc.")) +
      '<details class="more"><summary>' + esc(V.prefsTitle(ck.prefs)) + "</summary>" + UI.prefs(ck.prefs) + "</details>" +
      '<div class="req-acts">' + acts + '<a class="btn btn-secondary" href="#/cong-cu/bang-lich/' + pid + '">' + icon("table", 16) + "<span>Mở bảng lịch</span></a>" +
      (solved ? UI.btn("Bỏ " + V.baseDirty(pid) + " ô chưa lưu", "discard", { kind: "ghost", icon: "undo-2", data: { pid: pid } }) : "") + "</div>";
  }

  // ============================== Việc: nhân viên ==============================
  function staffTasks() {
    var me = SC.me(), s = sv(), out = [];
    if (!me || !me.staff || !s) return out;
    s.asks.forEach(function (r) {
      if (ST.done["ask-" + r.id] || ST.done["ask-" + r.id + "-rj"]) return;
      var c = r.changes[0];
      out.push({ id: "ask-" + r.id, type: "hoi", urg: 0, title: r.from + " nhờ bạn " + r.what, meta: [c ? esc(c.date) + " " + esc(c.after || "nghỉ") : "", "lý do: " + esc(r.reason)],
        tags: r.ok ? [] : [UI.pill("ngoài khoảng giờ", "warn")], body: function () { return V.ask(r); },
        bar: "Đồng ý: " + r.changes.map(function (x) { return "bạn " + (x.after ? "nhận ca " + x.after : "nghỉ") + " " + x.date; }).join(", ") + ". Giờ kỳ này " + r.h_now + "h → " + r.h_after + "h." });
    });
    if (s.notices.length && !ST.seen[s.code]) {
      out.push({ id: "tb", type: "tb", urg: 0, title: s.notices.length + " thông báo mới", meta: [esc(s.notices[0].text)], body: function () { return V.notices(s); }, bar: "Đánh dấu đã xem khi bạn đã đọc." });
    }
    s.my_swaps.filter(function (r) { return r.open && !ST.done["ws-" + r.id]; }).forEach(function (r) {
      out.push({ id: "ws-" + r.id, type: "yc", urg: 2, title: r.what, meta: [esc(r.step)], tags: [UI.pill(r.pill[0], r.pill[1])],
        body: function () { return V.kv([["Trạng thái", UI.pill(r.pill[0], r.pill[1])], ["Bước", esc(r.step)]]) + '<div class="req-acts">' + UI.btn("Rút yêu cầu đổi ca", "withdraw", { data: { k: "ws-" + r.id, what: "yêu cầu đổi ca" } }) + "</div>"; },
        bar: "Rút: yêu cầu dừng ở bước hiện tại, đồng nghiệp và người xếp lịch nhận thông báo." });
    });
    s.my_leaves.filter(function (r) { return r.pending && !ST.done["wl-" + r.id]; }).forEach(function (r) {
      out.push({ id: "wl-" + r.id, type: "yc", urg: 2, title: "Xin nghỉ " + r.code + " " + r.range, meta: ["gửi " + esc(r.created)], tags: [UI.pill(r.pill[0], r.pill[1])],
        body: function () { return V.myLeaves(s); }, bar: "Đang chờ người xếp lịch duyệt." });
    });
    var open = s.pref_periods.filter(function (p) { return !p.locked; })[0];
    if (open) out.push({ id: "pf", type: "nv", urg: 2, title: open.plabel + " đang nhận nguyện vọng ca", meta: ["đã gửi " + open.mine.length + "/" + s.pref_limit],
      body: function () { return V.prefs(s); }, bar: "Nguyện vọng không phải đơn nghỉ: máy cố đáp ứng nhưng không bảo đảm." });
    out.push({ id: "han", type: "han", urg: 3, title: "Hạn gửi đơn nghỉ: " + s.deadline.date, meta: ["cho kỳ chứa ngày " + s.deadline.for],
      body: function () { return V.leaveForm(s) + '<h4 class="sub-h">Đã gửi</h4>' + V.myLeaves(s); }, bar: "Gửi sau hạn vẫn được nhận, có nhãn “Gửi muộn”." });
    var k = s.kpis;
    if (k && k.next) out.push({ id: "ca", type: "ca", urg: 4, title: "Ca tới: " + k.next.code + " " + k.next.date, meta: [esc(k.next.time), "còn " + k.next.in_days + " ngày"],
      body: function () { return V.upcoming(s); }, bar: "Thêm các ca vào lịch điện thoại bằng file .ics." });
    return out;
  }

  // ============================== Việc: quản trị ==============================
  function adminTasks() {
    var out = [];
    var unc = D.depts.filter(function (d) { return d.rs_unconfirmed; });
    var noXep = D.depts.filter(function (d) { return d.xep === 0; });
    var noCur = D.depts.filter(function (d) { return !d.cur; });
    var wait = D.depts.filter(function (d) { return d.pending; });
    var accs = D.accounts.filter(function (a) { return a.locked || !a.active; });
    if (noXep.length) out.push({ id: "qt-xep", type: "qt", urg: 0, title: noXep.length + " lịch chưa có người xếp lịch", meta: ["gán vai trò XEP_LICH"],
      body: function () { return V.noScheduler() + V.roles(); }, bar: "Gán người xếp lịch để khoa tạo được kỳ." });
    if (accs.length) out.push({ id: "qt-acc", type: "qt", urg: 0, title: accs.length + " tài khoản bị khóa hoặc đang tắt", meta: [],
      body: function () { return V.accountsAdmin({ noCreate: true }); }, bar: "" });
    if (unc.length) out.push({ id: "qt-rs", type: "qt", urg: 1, title: unc.length + " lịch dùng bộ quy tắc mẫu hoặc giả lập", meta: ["chưa được khoa xác nhận", "lịch máy xếp chỉ để thử"],
      tags: [UI.pill("cần xác nhận", "warn")], body: function () { return V.deptTable(unc) + V.deptForms(); }, bar: "Đổi bộ quy tắc khi khoa đã phỏng vấn xong và xác nhận." });
    out.push({ id: "qt-cur", type: "qt", urg: 2, title: noCur.length + " lịch chưa có kỳ chứa hôm nay", meta: [D.depts.length - noCur.length + "/" + D.depts.length + " lịch có kỳ hiện tại"],
      body: function () { return V.deptTable(noCur); }, bar: "Người xếp lịch của khoa tạo kỳ ở công cụ Các kỳ lịch." });
    if (wait.length) out.push({ id: "qt-wait", type: "qt", urg: 3, title: wait.reduce(function (s, d) { return s + d.pending; }, 0) + " yêu cầu đang chờ duyệt (cả bệnh viện)", meta: ["để theo dõi"],
      body: function () { return V.deptTable(wait) + '<p class="muted">Người xếp lịch của từng khoa duyệt; quản trị chỉ theo dõi.</p>'; }, bar: "" });
    return out;
  }

  function activeTasks() {
    var role = SC.role();
    var list = role === "ADMIN" ? adminTasks() : role === D.XEP ? schedTasks(dept()) : staffTasks();
    return list.sort(function (a, b) { return a.urg - b.urg; });
  }

  // ============================== Ghi nhận nhanh (người xếp lịch) ==============================
  var COMPOSE = {
    "nghi-dot-xuat": ["Nghỉ đột xuất", "user-x", function () { return V.replace("off"); }],
    "doi-truc": ["Đổi trực", "arrow-left-right", function () { return V.replace("swap"); }],
    "sua-o": ["Sửa một ô", "pencil", function () { return V.replace("cell"); }],
    "nghi-nhieu-ngay": ["Nghỉ nhiều ngày", "calendar-range", function () { return V.multi(); }],
    "goi-cn": ["CN bị gọi vào trực", "phone-call", function () { return V.callIn() + V.callCounts(); }],
    "su-kien": ["Bổ sung ngày sự kiện", "flag", function () { return V.events(); }],
  };

  // ============================== Công cụ ==============================
  function toolsFor(role) {
    var dp = dept();
    if (role === "ADMIN") return [
      { k: "khoa", t: "Các khoa", ic: "building-2", d: "Chỉ số, tìm khoa, thêm khoa, đổi bộ quy tắc", r: toolDepts },
      { k: "tai-khoan-ql", t: "Tài khoản", ic: "users", d: "Tạo, khóa / mở khóa, tắt / bật, đặt lại mật khẩu", r: function () { return V.accountsAdmin(); } },
      { k: "vai-tro", t: "Gán vai trò", ic: "user-cog", d: "Gán khoa, vai trò, mã NV lọc theo khoa", r: function () { return V.roles(); } },
      { k: "sao-luu", t: "Sao lưu dữ liệu", ic: "database-backup", d: "Sao lưu, khôi phục, đặt lại dữ liệu demo", r: V.backup },
      { k: "tai-khoan", t: "Tài khoản của tôi", ic: "key-round", d: "Đổi mật khẩu, đăng xuất nơi khác", r: V.account }];
    if (role === D.XEP) return [
      { k: "bang-lich", t: "Bảng lịch", ic: "table", d: "Xếp, sửa trên bảng Excel; xem kỳ đã chốt; 3 tab kiểm tra", r: toolGrid },
      { k: "ky-lich", t: "Các kỳ lịch", ic: "calendar-range", d: "Danh sách kỳ, người chốt, tạo kỳ mới", r: function () { return V.periods(dp, { openAct: "tool-period" }); } },
      { k: "gio-thua", t: "Giờ thừa, nghỉ bù", ic: "scale", d: "Số dư theo kỳ, quá hạn, biểu đồ, điều chỉnh tay", r: function () { return V.overtime(dp); } },
      { k: "nhan-su", t: "Nhân sự", ic: "users", d: "Khối, loại, tua, cọc, tài khoản; sửa, thêm, bỏ người", r: function () { return V.staff(dp); } },
      { k: "excel", t: "Nhập / xuất Excel", ic: "file-spreadsheet", d: "Tải Excel, CSV; tạo kỳ từ file; file mẫu", r: function () { return V.excel(dp); } },
      { k: "dieu-kien", t: "Điều kiện xếp lịch", ic: "sliders-horizontal", d: "Tham số theo nhóm, ngày lễ, ngày sự kiện", r: function () { return V.rules(dp); } },
      { k: "lich-chot", t: "Xem lịch kỳ đang chạy", ic: "rows-3", d: "Bảng chỉ xem của kỳ đã chốt chứa hôm nay", r: function () { return D.adjust && SC.isSan(dp) ? V.adjustCaption() + V.lockedRoster() : V.noLocked(); } },
      { k: "da-xu-ly", t: "Yêu cầu đã xử lý", ic: "check-check", d: "Nghỉ đã duyệt / từ chối", r: function () { return SC.isSan(dp) ? V.leavesDone() : UI.empty("check-check", "Chưa có yêu cầu nào.", ""); } },
      { k: "tai-khoan", t: "Tài khoản của tôi", ic: "key-round", d: "Đổi mật khẩu, đăng xuất nơi khác", r: V.account }];
    var s = sv(), me = SC.me();
    var need = function (fn) { return function (arg) { if (!me || !me.staff || !s) return V.noStaffCode(); return fn(arg); }; };
    return [
      { k: "lich-thang", t: "Lịch tháng của tôi", ic: "calendar-days", d: "Chọn một ngày để xin nghỉ hoặc đổi ca", r: need(toolMonth) },
      { k: "xin-nghi", t: "Xin nghỉ", ic: "calendar-x", d: "Hạn gửi, phép còn lại, đơn đã gửi", r: need(function (a) { return V.leaveForm(s, a) + '<h3 class="sub-h">Đã gửi</h3>' + V.myLeaves(s); }) },
      { k: "doi-ca", t: "Đổi ca", ic: "repeat", d: "Đồng nghiệp được gợi ý, yêu cầu đã gửi", r: need(function (a) { return V.staffSwap(s, a) + '<h3 class="sub-h">Đã gửi</h3>' + V.mySwaps(s); }) },
      { k: "dong-nghiep", t: "Đồng nghiệp hỏi tôi", ic: "message-square", d: "Đồng ý hoặc từ chối nhận ca", r: need(function () { return V.asks(s); }) },
      { k: "nguyen-vong", t: "Nguyện vọng ca", ic: "list-todo", d: "Gửi, rút, xem nguyện vọng được đáp ứng", r: need(function () { return V.prefs(s); }) },
      { k: "ca-toi", t: "Ca 14 ngày tới", ic: "calendar-clock", d: "Người cùng tua, thêm vào lịch điện thoại", r: need(function () { return s.kpis ? V.upcoming(s) : V.noLocked(); }) },
      { k: "lich-khoa", t: "Lịch cả khoa", ic: "rows-3", d: "Bảng đã chốt, dòng của tôi tô vàng", r: need(function () { return V.team(s); }) },
      { k: "gio-phep", t: "Giờ, phép của tôi", ic: "scale", d: "Số dư giờ thừa, phép năm, CN bị gọi vào", r: need(function () { return V.hours(s); }) },
      { k: "tai-khoan", t: "Tài khoản của tôi", ic: "key-round", d: "Đổi mật khẩu, đăng xuất nơi khác", r: V.account }];
  }
  function toolDepts() {
    var k = V.adminKpis();
    return '<dl class="metrics">' + k.map(function (x) { return '<div class="metric' + (x.k ? " is-" + x.k : "") + '"><dt>' + esc(x.t) + "</dt><dd>" + esc(x.v) + '</dd><dd class="sub">' + esc(x.s) + "</dd></div>"; }).join("") + "</dl>" +
      '<div class="dept-search">' + UI.field({ id: "dq", label: "Tìm khoa", placeholder: "Gõ một phần tên khoa" }) + '</div><div id="dept-tbl">' + V.deptTable(D.depts) + "</div>" +
      V.noScheduler() + V.deptForms() + V.rulesetList();
  }
  document.addEventListener("input", function (e) {
    if (e.target.id !== "dq") return;
    var q = strip(e.target.value);
    document.getElementById("dept-tbl").innerHTML = V.deptTable(D.depts.filter(function (d) { return strip(d.label).indexOf(q) >= 0; }));
  });
  function toolGrid(arg, q) {
    var dp = dept();
    var ps = SC.periodsOf(dp);
    if (!ps.length) return UI.empty("calendar-plus", SC.dept(dp).label + " chưa có kỳ lịch nào.", "Tạo kỳ ở công cụ Các kỳ lịch.") + V.periods(dp, { noList: true });
    var pid = +(arg || (SC.draftOf(dp) ? SC.draftOf(dp).info.id : ps[0].id));
    return '<nav class="seg" aria-label="Chọn kỳ">' + ps.map(function (p) {
      return '<a href="#/cong-cu/bang-lich/' + p.id + '"' + (p.id === pid ? ' aria-current="page"' : "") + ">" + esc(p.label) + '<span class="tiny">' + ((p.locked && !ST.unlocked[p.id]) || ST.locked[p.id] ? "đã chốt" : "nháp") + "</span></a>";
    }).join("") + "</nav>" + V.periodLine(SC.period(pid)) + V.editor(pid);
  }
  SC.on("tool-period", function (el) { location.hash = "#/cong-cu/bang-lich/" + el.getAttribute("data-pid"); });
  SC.on("open-period", function (el) { location.hash = "#/cong-cu/bang-lich/" + el.getAttribute("data-pid"); });

  /* Lịch tháng của tôi: chọn một ngày rồi xin nghỉ / đổi ca (điền sẵn ngày đã chọn) */
  function toolMonth() {
    var s = sv(), lp = SC.lockedOf(s.dept);
    if (!lp.length) return V.noLocked();
    var pid = ST.monthPid || s.view_period || lp[0].id, days = V.myDays(s, pid);
    var pick = ST.monthPick || (days.filter(function (d) { return d.today; })[0] || days[0]).iso;
    var first = SC.date.parse(days[0].iso).getDay(), lead = (first + 6) % 7;
    var cells = "";
    for (var k = 0; k < lead; k++) cells += '<span class="mc is-blank" aria-hidden="true"></span>';
    days.forEach(function (d) {
      cells += '<button type="button" class="mc' + (d.past ? " is-past" : "") + (d.today ? " is-today" : "") + (d.iso === pick ? " is-pick" : "") + '" data-act="month-pick" data-iso="' + d.iso + '"' +
        ' aria-pressed="' + (d.iso === pick) + '" aria-label="' + esc(d.d + ": " + (d.c ? d.c + " " + SC.label(d.c) : "nghỉ")) + '" style="' + (d.c ? "--shift:" + SC.shiftBg(d.c) : "") + '">' +
        '<span class="mc-d">' + esc(d.dd) + "</span>" + (d.c ? '<span class="mc-c">' + esc(d.c) + "</span>" : '<span class="mc-c is-off">nghỉ</span>') + (d.adj ? icon("pencil", 14) : "") + "</button>";
    });
    var pd = days.filter(function (d) { return d.iso === pick; })[0];
    var canAct = pd && pd.iso > D.today;
    return '<div class="month-head" data-chg="month-p">' + UI.field({ id: "month-pid", type: "select", label: "Kỳ", options: lp.map(function (p) { return { v: p.id, t: p.label + " · " + p.range }; }), value: pid }) + "</div>" +
      '<div class="month"><div class="mc-wd" aria-hidden="true"><span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span></div><div class="mc-grid">' + cells + "</div></div>" +
      UI.legend('<li><span class="lg-today"></span><span>Viền đậm: hôm nay</span></li><li><span>Mờ</span><span>đã qua</span></li>') +
      (pd ? '<section class="day-act" aria-live="polite"><h3>' + esc(pd.d) + " · " + SC.chip(pd.c) + " " + esc(pd.c ? SC.label(pd.c) : "Nghỉ") + "</h3>" +
        (canAct ? '<div class="req-acts"><a class="btn btn-primary" href="#/cong-cu/xin-nghi/' + pd.iso + '">' + icon("calendar-x", 16) + "<span>Xin nghỉ ngày này</span></a>" +
          (pd.c === "D" || pd.c === "N" ? '<a class="btn btn-secondary" href="#/cong-cu/doi-ca/' + pd.iso + '">' + icon("repeat", 16) + "<span>Đổi ca</span></a>"
            : '<button type="button" class="btn btn-secondary" disabled title="Chỉ đổi được ca D hoặc N.">' + icon("repeat", 16) + "<span>Đổi ca</span></button><span class=\"muted\">Chỉ đổi được ca D hoặc N.</span>") + "</div>"
          : '<p class="muted">Ngày đã qua hoặc là hôm nay, không gửi yêu cầu được.</p>') + "</section>" : "");
  }
  SC.on("month-pick", function (el) { ST.monthPick = el.getAttribute("data-iso"); SC.rerender(); setTimeout(function () { var b = SC.qs('.mc[data-iso="' + ST.monthPick + '"]'); if (b) b.focus(); }, 0); });
  SC.onChange("month-p", function (el, e) { ST.monthPid = +e.target.value; ST.monthPick = null; SC.rerender(); });

  // ============================== Bảng lệnh Ctrl+K ==============================
  function paletteItems() {
    var role = SC.role(), items = [];
    activeTasks().forEach(function (t) { items.push({ t: t.title, s: TYPES[t.type][0], ic: TYPES[t.type][1], href: "#/viec/" + t.id }); });
    if (role === D.XEP && D.adjust && SC.isSan(dept())) Object.keys(COMPOSE).forEach(function (k) { items.push({ t: "Ghi nhận: " + COMPOSE[k][0], s: "Điều chỉnh sau chốt", ic: COMPOSE[k][1], href: "#/ghi/" + k }); });
    toolsFor(role).forEach(function (t) { items.push({ t: t.t, s: "Công cụ · " + t.d, ic: t.ic, href: "#/cong-cu/" + t.k }); });
    if (role === D.XEP && SC.isSan(dept())) D.staff.rows.forEach(function (r) { items.push({ t: r.code, s: "Nhân sự · " + r.kind + (r.coc ? " · tua " + r.tua + " cọc " + r.coc : ""), ic: "user", href: "#/cong-cu/nhan-su" }); });
    return items;
  }
  SC.on("palette", function (el) {
    var tools = el && el.getAttribute && el.getAttribute("data-mode") === "tools";
    var items = paletteItems();
    if (tools) items = items.filter(function (x) { return x.s.indexOf("Công cụ") === 0; });
    var lid = SC.uid("pl");
    function list(q) {
      var f = items.filter(function (x) { return !q || strip(x.t + " " + x.s).indexOf(strip(q)) >= 0; }).slice(0, 40);
      return f.length ? f.map(function (x, k) {
        return '<li role="option" id="' + lid + "-" + k + '" aria-selected="' + (k === 0) + '"><a href="' + x.href + '" tabindex="-1">' + icon(x.ic, 16) + '<span class="pl-t">' + esc(x.t) + '</span><span class="pl-s">' + esc(x.s) + "</span></a></li>";
      }).join("") : '<li class="pl-empty">Không có kết quả. Thử gõ mã NV (vd. NV8) hoặc tên công cụ.</li>';
    }
    SC.dialog({
      title: tools ? "Công cụ" : "Tìm việc, mã NV, công cụ", wide: true,
      html: '<div class="palette">' + UI.field({ id: lid + "-q", label: "Gõ để lọc", placeholder: tools ? "vd. giờ thừa, nhân sự" : "vd. NV8, xin nghỉ, bảng lịch" }) +
        '<ul class="pl-list" role="listbox" id="' + lid + '" aria-label="Kết quả">' + list("") + "</ul></div>",
      actions: [{ label: "Đóng" }],
      onOpen: function (dlg) {
        var inp = document.getElementById(lid + "-q"), ul = document.getElementById(lid), sel = 0;
        inp.setAttribute("role", "combobox"); inp.setAttribute("aria-controls", lid); inp.setAttribute("aria-expanded", "true");
        function mark() {
          var opts = SC.qsa('[role="option"]', ul);
          opts.forEach(function (o, k) { o.setAttribute("aria-selected", k === sel ? "true" : "false"); });
          if (opts[sel]) { inp.setAttribute("aria-activedescendant", opts[sel].id); opts[sel].scrollIntoView({ block: "nearest" }); }
        }
        inp.addEventListener("input", function () { sel = 0; ul.innerHTML = list(inp.value); mark(); });
        inp.addEventListener("keydown", function (e) {
          var n = SC.qsa('[role="option"]', ul).length;
          if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(n - 1, sel + 1); mark(); }
          else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
          else if (e.key === "Enter") { e.preventDefault(); var a = SC.qsa('[role="option"] a', ul)[sel]; if (a) { dlg.close(); location.hash = a.getAttribute("href"); } }
        });
        ul.addEventListener("click", function (e) { if (e.target.closest("a")) dlg.close(); });
        mark();
      },
    });
  });

  // ============================== Màn làm việc ==============================
  var FILTERS = { XEP: ["all", "loi", "nghi", "doica", "trong", "sk", "ky", "gio", "cb", "nv"], XEM: ["all", "hoi", "tb", "yc", "nv", "han", "ca"], ADMIN: ["all", "qt"] };
  function renderWork(r) {
    var role = SC.role(), tasks = activeTasks();
    var view = r.path[0] || "";
    var sel = view === "viec" ? r.path[1] : null;
    var compose = view === "ghi" ? r.path[1] : null;
    var tool = view === "cong-cu" ? r.path[1] : null;
    var f = r.q.loc || "all";
    var keys = FILTERS[role === "ADMIN" ? "ADMIN" : role === D.XEP ? "XEP" : "XEM"];
    var shown = tasks.filter(function (t) { return f === "all" || t.type === f; });
    var isDesk = window.matchMedia("(min-width: 900px)").matches;
    if (!sel && !compose && isDesk && shown.length && !tool) sel = shown[0].id;
    var task = tasks.filter(function (t) { return t.id === sel; })[0];
    var chips = keys.map(function (k) {
      var n = k === "all" ? tasks.length : SC.count(tasks, function (t) { return t.type === k; });
      if (k !== "all" && !n) return "";
      var label = k === "all" ? "Tất cả" : TYPES[k][0];
      return '<a class="chip' + (f === k ? " is-on" : "") + '" href="#/' + (sel ? "viec/" + sel : "") + "?loc=" + k + '"' + (f === k ? ' aria-current="true"' : "") + ">" +
        (k === "all" ? "" : icon(TYPES[k][1], 14)) + "<span>" + esc(label) + '</span><span class="chip-n">' + n + "</span></a>";
    }).join("");
    var composeMenu = role === D.XEP && D.adjust && SC.isSan(dept()) ? '<details class="compose"><summary class="btn btn-secondary">' + icon("plus", 16) + "<span>Ghi nhận</span></summary>" +
      '<div class="menu" role="menu">' + Object.keys(COMPOSE).map(function (k) { return '<a role="menuitem" href="#/ghi/' + k + '">' + icon(COMPOSE[k][1], 16) + "<span>" + esc(COMPOSE[k][0]) + "</span></a>"; }).join("") +
      '<p class="menu-note">Điều chỉnh ' + esc(D.adjust.period.label) + " đã chốt, kỳ chứa hôm nay.</p></div></details>" : "";
    var list = shown.length ? '<ul class="q-list" id="q-list">' + shown.map(function (t) {
      var on = t.id === sel;
      return '<li><a class="q-row t-' + t.type + (on ? " is-sel" : "") + '" href="#/viec/' + t.id + (f !== "all" ? "?loc=" + f : "") + '"' + (on ? ' aria-current="true"' : "") + ">" +
        '<span class="q-ic">' + icon(TYPES[t.type][1], 16) + '</span><span class="q-main"><span class="q-type">' + esc(TYPES[t.type][0]) + '</span><span class="q-title">' + esc(t.title) + "</span>" + meta(t.meta || []) + "</span>" +
        '<span class="q-side">' + (t.tags || []).join("") + "</span></a></li>";
    }).join("") + "</ul>" : UI.empty("check-check", role === D.XEM ? "Không có việc nào cần bạn làm." : "Không còn việc nào trong mục này.",
      role === D.XEM ? "Yêu cầu của đồng nghiệp, thông báo và hạn gửi sẽ hiện ở đây." : "Việc mới (yêu cầu nghỉ, đổi ca, lỗi quy tắc) sẽ hiện ở đây.", '<a class="btn btn-secondary" href="#/?loc=all">Xem tất cả</a>');
    var strip14 = role === D.XEM ? staffStrip() : "";
    var detail = compose ? composeView(compose) : task ? detailView(task) : sel ? UI.empty("check-check", "Việc này đã xử lý hoặc không còn.", "", '<a class="btn btn-secondary" href="#/">Về hàng đợi</a>')
      : '<div class="detail-blank">' + UI.empty("inbox", "Chọn một việc để xem và xử lý", "Dùng phím ↑ ↓ để đi qua các việc, Enter để mở, Ctrl K để tìm.") + "</div>";
    var hasDetail = !!(compose || sel);
    var dp = dept();
    root.innerHTML = topbar() + (dp ? V.rulesetWarning(dp) : "") +
      '<main id="main" class="work' + (hasDetail ? " has-detail" : "") + (tool ? " has-tool" : "") + '" tabindex="-1">' +
      '<div class="q-head"><h1 class="q-h1">' + esc(role === "ADMIN" ? "Việc quản trị" : role === D.XEP ? "Việc cần làm" : "Việc của tôi") + "</h1>" +
      '<nav class="filters" aria-label="Lọc việc">' + chips + "</nav>" + composeMenu + "</div>" + strip14 +
      '<div class="panes"><section class="queue" aria-label="Hàng đợi việc">' + list + "</section>" +
      '<section class="detail" aria-label="Chi tiết việc">' + detail + "</section></div></main>" + (tool ? drawer(tool, r) : "");
    V.mount(root.querySelector(".detail"));
    syncBar();
    if (tool) mountDrawer(r);
    if (hasDetail && !isDesk) { var h = root.querySelector(".detail h2"); if (h) h.focus(); }
  }
  function staffStrip() {
    var s = sv();
    if (!s || !s.kpis) return "";
    var all = {};
    Object.keys(s.periods).forEach(function (pid) { s.periods[pid].days.forEach(function (d) { all[d.iso] = d; }); });
    var t = SC.date.today, cells = "";
    for (var k = 0; k < 14; k++) {
      var iso = SC.date.iso(SC.date.add(t, k)), d = all[iso];
      cells += '<li class="st-day' + (k === 0 ? " is-today" : "") + '"><span class="st-d">' + esc(d ? d.d : SC.date.dl(SC.date.add(t, k))) + "</span>" + (d ? SC.chip(d.c) : '<span class="muted tiny">chưa chốt</span>') + "</li>";
    }
    var k2 = s.kpis;
    return '<section class="strip" aria-label="14 ngày tới"><p class="strip-sum"><strong>Hôm nay ' + esc(k2.today.label) + ":</strong> " + (k2.today.code ? esc(k2.today.code + " " + k2.today.time) : "nghỉ") +
      "<span>Giờ kỳ này " + k2.hours + "h (cho phép " + k2.lo + "–" + k2.hi + "h)</span><span>Còn " + k2.off_left + " ngày nghỉ đến " + esc(k2.end) + "</span></p><ol class=\"st-list\">" + cells + "</ol></section>";
  }
  function detailView(t) {
    return '<div class="d-wrap" data-task="' + t.id + '"><header class="d-head">' + '<a class="d-back btn btn-ghost" href="#/">' + icon("arrow-left", 16) + "<span>Hàng đợi</span></a>" +
      '<p class="d-type">' + icon(TYPES[t.type][1], 16) + "<span>" + esc(TYPES[t.type][0]) + "</span></p>" +
      '<h2 tabindex="-1">' + esc(t.title) + "</h2>" + meta(t.meta || []) + "</header>" +
      '<div class="d-body">' + t.body() + "</div>" +
      '<footer class="decide" aria-label="Quyết định"><p class="decide-text">' + icon("info", 16) + '<span data-decide>' + esc(t.bar || "") + "</span></p><div class=\"decide-acts\"></div></footer></div>";
  }
  function composeView(k) {
    var c = COMPOSE[k];
    if (!c) return UI.empty("search", "Không có mục này.", "");
    if (!D.adjust || !SC.isSan(dept())) return UI.empty("calendar-x", "Không có kỳ đã chốt nào còn ngày chưa qua.", "Chốt một kỳ ở Bảng lịch trước.");
    return '<div class="d-wrap"><header class="d-head"><a class="d-back btn btn-ghost" href="#/">' + icon("arrow-left", 16) + "<span>Hàng đợi</span></a>" +
      '<p class="d-type">' + icon(c[1], 16) + "<span>Ghi nhận sau chốt · " + esc(D.adjust.period.label) + "</span></p><h2 tabindex=\"-1\">" + esc(c[0]) + "</h2></header>" +
      '<div class="d-body">' + V.adjustCaption() + c[2]() + "</div>" +
      '<footer class="decide" aria-label="Quyết định"><p class="decide-text">' + icon("info", 16) + "<span data-decide>Xem trước bảng trước / sau, rồi áp dụng. Người bị đổi ca nhận thông báo ngay.</span></p><div class=\"decide-acts\"></div></footer></div>";
  }
  /* Thanh quyết định: đưa nhóm nút chính cuối cùng của việc xuống đáy, kèm câu nói trước hậu quả */
  function syncBar() {
    var wrap = root.querySelector(".detail .d-wrap");
    if (!wrap) return;
    var bar = wrap.querySelector(".decide-acts");
    var body = wrap.querySelector(".d-body");
    var acts = SC.qsa(".req-acts", body).filter(function (x) { return !x.closest("form") && !x.closest(".blk") && !x.closest("details"); });
    var last = acts[acts.length - 1];
    bar.innerHTML = "";
    if (last && last.querySelector("[data-act='apply'],[data-act='solve'],[data-act='save-draft'],[data-act='lock'],[data-act='withdraw'],[data-act='seen']")) {
      SC.qsa(".btn", last).forEach(function (b) { bar.appendChild(b); });
      var note = last.querySelector(".muted");
      if (note && !wrap.querySelector("[data-decide]").textContent) wrap.querySelector("[data-decide]").textContent = note.textContent;
      last.parentNode.removeChild(last);
    }
    var v = root.querySelector(".detail input[type=radio]:checked");
    var task = wrap.getAttribute("data-task");
    if (task && task.indexOf("vac-") === 0 && v) {
      var vac = D.adjust.vacancies.filter(function (x) { return "vac-" + x.id === task; })[0];
      wrap.querySelector("[data-decide]").textContent = "Áp dụng: " + v.value + " nhận ca " + vac.shift + " " + vac.date + ", " + v.value + " nhận thông báo ngay.";
    }
    wrap.classList.toggle("has-bar", !!bar.children.length || !!wrap.querySelector("[data-decide]").textContent);
  }
  document.addEventListener("change", function (e) { if (e.target.closest(".detail")) setTimeout(syncBar, 0); });

  // ---------- Tấm trượt công cụ ----------
  function drawer(key, r) {
    var t = toolsFor(SC.role()).filter(function (x) { return x.k === key; })[0];
    if (!t) return "";
    return '<div class="drawer-back" data-act="close-tool"></div><section class="drawer' + (key === "bang-lich" ? " is-wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="dr-h">' +
      '<header class="dr-head">' + icon(t.ic, 20) + '<h2 id="dr-h" tabindex="-1">' + esc(t.t) + "</h2>" + '<span class="dr-sub">' + esc(t.d) + "</span>" +
      UI.btn("", "close-tool", { icon: "x", size: 20, aria: "Đóng " + t.t, cls: "dr-x" }) + "</header>" +
      '<div class="dr-body">' + t.r(r.path[2], r.q) + "</div></section>";
  }
  function mountDrawer(r) {
    var dr = root.querySelector(".drawer");
    if (!dr) return;
    root.querySelector(".work").setAttribute("inert", "");
    V.mount(dr);
    var h = dr.querySelector("#dr-h");
    if (h) h.focus();
    if (r.q.o) {
      var p = r.q.o.split("|"), host = dr.querySelector(".grid-host");
      if (host) setTimeout(function () { SC.grid.focusCell(host, +p[0], +p[1]); }, 60);
    }
  }
  SC.on("close-tool", function () { history.length > 1 && document.referrer !== "" ? location.hash = "#/" : location.hash = "#/"; });

  // ============================== Bàn phím ==============================
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { if (SC.session) { e.preventDefault(); SC.acts.palette(); } return; }
    if (document.querySelector(".sc-dlg-backdrop")) return;
    if (e.key === "Escape" && root.querySelector(".drawer")) { e.preventDefault(); location.hash = "#/"; return; }
    var row = e.target.closest && e.target.closest(".q-row");
    if (row && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      var rows = SC.qsa(".q-row", root), i = rows.indexOf(row) + (e.key === "ArrowDown" ? 1 : -1);
      if (rows[i]) rows[i].focus();
    }
  });

  // ============================== Định tuyến ==============================
  function render(r) {
    if (!SC.session) return renderLogin();
    if (!SC.session.admin && (!SC.session.dept || r.path[0] === "chon-lich")) return renderChooser();
    var hadFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest(".q-row") ? location.hash : null;
    renderWork(r);
    if (hadFocus) { var a = SC.qs('.q-row[aria-current="true"]'); if (a) a.focus(); }
    window.SC_ROUTES = routesFor();
  }
  function routesFor() {
    var role = SC.role();
    if (!role) return [];
    var list = ["#/"].concat(activeTasks().map(function (t) { return "#/viec/" + t.id; }));
    if (role === D.XEP && D.adjust && SC.isSan(dept())) list = list.concat(Object.keys(COMPOSE).map(function (k) { return "#/ghi/" + k; }));
    return list.concat(toolsFor(role).map(function (t) { return "#/cong-cu/" + t.k; }));
  }
  function renderError(e) {
    root.innerHTML = '<main id="main" class="fail" tabindex="-1">' + UI.banner("err", esc(e.message) + " Chạy lại <code>html_redesign/_build/export_data.py</code> rồi tải lại trang.", "Không mở được bản xem thử") +
      '<p><a class="btn btn-secondary" href="?">Thử lại</a></p></main>';
  }
  SC.boot(render, renderError);
})();
