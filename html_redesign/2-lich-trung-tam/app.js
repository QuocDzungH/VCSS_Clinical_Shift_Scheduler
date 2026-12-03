/* Bản B · Lịch là trung tâm (skill: frontend-design-repo · màu: Instagram)
 * Một màn lịch lớn: Tháng / Tuần / Ngày × Theo ca / Theo người. Mọi thao tác bắt đầu từ một ngày, một người,
 * một ô và hiện trong panel bên (điện thoại: tấm trượt từ đáy). Khung (thanh trên + dải trạng thái) giữ mỏng.
 * Điểm nhấn: dải đủ / thiếu người D · N · CN ở đáy mỗi ô ngày.
 */
(function () {
  "use strict";
  var SC = window.SC, D = SC.D, UI = SC.ui, esc = SC.esc, icon = SC.icon;
  var root = document.getElementById("app");
  if (!D) { root.innerHTML = '<p class="boot">Không tải được dữ liệu (core/data.js).</p>'; return; }
  var V = SC.view, ST = SC.state;
  var LS = { msg: null, info: null, user: "" };
  var WDS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  // ============================== Tiện ích định tuyến ==============================
  function H(patch, path) {
    var r = SC.route(), qq = {};
    Object.keys(r.q).forEach(function (k) { qq[k] = r.q[k]; });
    Object.keys(patch || {}).forEach(function (k) { if (patch[k] == null || patch[k] === "") delete qq[k]; else qq[k] = patch[k]; });
    var s = new URLSearchParams(qq).toString();
    return "#/" + (path || r.path[0] || "lich") + (s ? "?" + s : "");
  }
  function dept() { return SC.session && SC.session.dept; }
  function sv() { return SC.staffView(SC.session.user, dept()); }
  function strip(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase(); }
  function asc(dp) { return SC.periodsOf(dp).sort(function (a, b) { return a.start < b.start ? -1 : 1; }); }
  function isLocked(p) { var i = p.info || p; return (i.locked && !ST.unlocked[i.id]) || !!ST.locked[i.id]; }
  function defaultPid(dp, list) {
    var ps = list || asc(dp), t = ps.filter(function (p) { return p.has_today; })[0];
    return t ? t.id : ps.length ? ps[ps.length - 1].id : null;
  }
  function layers(q) { return (q.lop == null ? "yc" : q.lop).split(",").filter(Boolean); }
  function seg(label, items, cls) {
    return '<div class="seg' + (cls ? " " + cls : "") + '" role="group" aria-label="' + esc(label) + '">' + items.map(function (x) {
      return '<a href="' + x.href + '"' + (x.on ? ' aria-current="true"' : "") + (x.title ? ' title="' + esc(x.title) + '"' : "") + ">" + (x.icon ? icon(x.icon, 16) : "") + "<span>" + esc(x.t) + "</span></a>";
    }).join("") + "</div>";
  }

  // ============================== Đăng nhập ==============================
  function renderLogin() {
    document.title = "Đăng nhập · Xếp lịch trực";
    var quick = [[D.demo_scheduler, "Người xếp lịch", "calendar-days"]].concat(D.demo_staff.map(function (s) { return [s[0], s[1] + " · " + s[2].split(" · ")[0], "user-round"]; }))
      .concat([["admin.demo", "Quản trị", "shield"]]);
    var others = D.accounts.filter(function (a) { return quick.every(function (x) { return x[0] !== a.user; }); });
    root.innerHTML = '<main id="main" class="lg" tabindex="-1"><div class="lg-box"><p class="lg-brand">' + icon("calendar-days", 20) + "<span>Xếp lịch trực</span></p>" +
      '<h1>Đăng nhập để xem và xếp lịch của khoa</h1>' +
      (LS.info ? UI.banner("ok", esc(LS.info)) : "") + (LS.msg ? UI.banner("err", esc(LS.msg)) : "") +
      '<form id="lg-form" novalidate>' + UI.field({ id: "lg-u", label: "Tên đăng nhập", placeholder: "vd. nv3.demo", autocomplete: "username", value: LS.user }) +
      UI.field({ id: "lg-p", type: "password", label: "Mật khẩu", autocomplete: "current-password" }) +
      '<button type="submit" class="btn btn-primary btn-wide">Đăng nhập</button></form>' +
      '<p class="muted lg-note">Bản demo, chỉ dùng tài khoản giả lập; mật khẩu “demo”. Sai ' + D.max_fails + " lần thì tài khoản bị khóa " + D.lock_minutes + " phút. Bản thật đăng nhập bằng tài khoản bệnh viện (SSO).</p></div>" +
      '<div class="lg-box lg-quick"><h2>Vào nhanh</h2><ul class="lg-list">' + quick.map(function (x) {
        return '<li><span class="lg-av">' + icon(x[2], 20) + '</span><span class="lg-who"><strong>' + esc(x[1]) + "</strong><span>" + esc(x[0]) + "</span></span>" +
          UI.btn("Vào", "quick", { data: { u: x[0] }, kind: "primary", aria: "Vào bằng " + x[0] }) + "</li>";
      }).join("") + '</ul><details class="more"><summary>Tài khoản demo khác</summary><ul class="plain">' +
      others.map(function (a) { return "<li><code>" + esc(a.user) + "</code> " + esc(a.display) + "</li>"; }).join("") + "</ul><p class=\"muted\">Gõ tên ở trên, mật khẩu demo.</p></details></div></main>";
    document.getElementById("lg-form").addEventListener("submit", function (e) { e.preventDefault(); doLogin(SC.ui.val("lg-u"), SC.ui.val("lg-p")); });
    setTimeout(function () { var el = document.getElementById(LS.user ? "lg-p" : "lg-u"); if (el) el.focus(); }, 0);
  }
  function doLogin(u, p) {
    var r = SC.login(u, p);
    LS.user = u || "";
    if (r.err) { LS.msg = r.err; LS.info = null; renderLogin(); return; }
    LS.msg = LS.info = null;
    SC.start(r.acc);
    location.hash = "#/lich";
    SC.rerender();
  }
  SC.on("quick", function (el) { doLogin(el.getAttribute("data-u"), D.demo_password); });
  SC.on("logout", function () { SC.logout(); LS.info = "Đã đăng xuất."; location.hash = "#/"; SC.rerender(); });

  // ============================== Chọn lịch ==============================
  function chooserHtml(q) {
    var list = SC.khoaOf(SC.session.user).filter(function (k) { return !q || strip(k.khoa).indexOf(strip(q)) >= 0; });
    return (SC.khoaOf(SC.session.user).length > 6 ? UI.field({ id: "cb-q", label: "Tìm khoa", placeholder: "Gõ một phần tên khoa", value: q || "" }) : "") +
      (list.length ? '<ul class="cb-list">' + list.map(function (k) {
        return '<li><p class="cb-k">' + esc(k.khoa) + (k.wait ? ' <span class="cb-wait">' + k.wait + " việc chờ</span>" : "") + '</p><div class="cb-units">' + k.units.map(function (u) {
          var d = u.dept;
          if (!u.mine) return '<span class="cb-unit is-off" aria-disabled="true" title="Bạn chưa được gán vào lịch này. Nhờ quản trị gán vai trò.">' + icon("lock", 14) + esc(d.cd_label) + ' <span class="tiny">chưa có quyền</span></span>';
          return '<a class="cb-unit" href="#/lich" data-act="pick" data-d="' + d.id + '">' + esc(d.cd_label) + ' <span class="tiny">' + esc(D.role_label[u.mine.role]) +
            (d.cur ? " · " + esc(d.cur.label) : " · chưa có kỳ") + "</span></a>";
        }).join("") + "</div></li>";
      }).join("") + "</ul>" : UI.empty("search", "Không có khoa nào khớp.", "Xóa ô tìm kiếm để xem tất cả."));
  }
  function renderChooser() {
    document.title = "Chọn lịch · Xếp lịch trực";
    root.innerHTML = '<main id="main" class="lg" tabindex="-1"><div class="lg-box lg-wide"><p class="lg-brand">' + icon("calendar-days", 20) + "<span>Xếp lịch trực</span></p>" +
      "<h1>Chọn lịch để mở</h1><p class=\"muted\">Mỗi khoa có lịch riêng theo chức danh. Lịch bạn chưa có quyền hiện mờ.</p><div id=\"cb-body\">" + chooserHtml("") + "</div>" +
      '<p><button type="button" class="btn btn-ghost" data-act="logout">' + icon("log-out", 16) + "<span>Đăng xuất</span></button></p></div></main>";
  }
  document.addEventListener("input", function (e) {
    if (e.target.id !== "cb-q") return;
    var v = e.target.value, host = e.target.closest("#cb-body, #cb-pop");
    host.innerHTML = chooserHtml(v);
    var i = document.getElementById("cb-q"); i.focus(); i.setSelectionRange(v.length, v.length);
  });
  SC.on("pick", function (el) {
    SC.setDept(el.getAttribute("data-d"));
    var x = document.querySelector(".sc-dlg-x"); if (x) x.click();
    location.hash = "#/lich";
    SC.rerender();
  });
  SC.on("switch", function () { SC.dialog({ title: "Đổi lịch, đổi khoa", wide: true, html: '<div id="cb-pop">' + chooserHtml("") + "</div>" }); });

  // ============================== Thanh trên ==============================
  function moreMenu(items) {
    return '<details class="more-menu"><summary aria-label="Thêm công cụ">' + icon("ellipsis", 20) + '<span class="mm-t">Thêm</span></summary><div class="menu" role="menu">' +
      items.map(function (x) {
        return x.sep ? '<hr>' : x.act ? '<button type="button" role="menuitem" data-act="' + x.act + '">' + icon(x.ic, 16) + "<span>" + esc(x.t) + "</span></button>"
          : '<a role="menuitem" href="' + x.href + '">' + icon(x.ic, 16) + "<span>" + esc(x.t) + "</span>" + (x.n ? '<span class="mm-n">' + x.n + "</span>" : "") + "</a>";
      }).join("") + '<p class="menu-note">' + esc(SC.session.display) + "<br>Phiên hết hạn lúc " + SC.expiresText() + "</p></div></details>";
  }
  function ctxBtn() {
    var d = SC.dept(dept()), many = SC.assignsOf(SC.session.user).length > 1;
    if (!d) return "";
    var txt = '<span class="ctx-k">' + esc(d.khoa) + '</span><span class="ctx-cd">' + esc(d.cd_label) + "</span>";
    return many ? '<button type="button" class="ctx" data-act="switch" aria-label="Đổi lịch hoặc khoa (đang ở ' + esc(d.label) + ')">' + txt + icon("chevron-down", 16) + "</button>"
      : '<span class="ctx is-static">' + txt + "</span>";
  }
  function periodNav(list, pid, mk) {
    if (!list.length) return '<div class="pnav"><span class="pn-cur"><strong>Chưa có kỳ</strong></span></div>';
    var k = list.map(function (p) { return p.id; }).indexOf(+pid), p = list[k];
    var prev = list[k - 1], next = list[k + 1];
    return '<nav class="pnav" aria-label="Chọn kỳ">' +
      (prev ? '<a class="pn-btn" href="' + mk(prev.id) + '" aria-label="Kỳ trước: ' + esc(prev.label) + '">' + icon("chevron-left", 20) + "</a>" : '<span class="pn-btn is-off" aria-hidden="true">' + icon("chevron-left", 20) + "</span>") +
      '<span class="pn-cur"><strong>' + esc(p.label) + '</strong><span class="pn-r">' + esc(p.range) + "</span>" + (isLocked(p) ? UI.pill("Đã chốt", "ok", "lock") : UI.pill("Nháp", "draft", "square-pen")) + "</span>" +
      (next ? '<a class="pn-btn" href="' + mk(next.id) + '" aria-label="Kỳ sau: ' + esc(next.label) + '">' + icon("chevron-right", 20) + "</a>" : '<span class="pn-btn is-off" aria-hidden="true">' + icon("chevron-right", 20) + "</span>") + "</nav>";
  }

  // ============================== Yêu cầu gắn với ngày ==============================
  function reqsByDay(pid) {
    var m = {}, P = SC.period(pid);
    function add(i, x) { (m[i] = m[i] || []).push(x); }
    if (D.adjust && D.adjust.period.id === +pid) {
      D.adjust.swaps.forEach(function (s) { if (!ST.done["swap-" + s.id] && !ST.done["swap-" + s.id + "-rj"]) add(s.changes[0].i, { k: "swap-" + s.id, t: "Đổi ca " + s.from + " → " + s.to, ic: "repeat" }); });
      D.adjust.vacancies.forEach(function (v) { if (!ST.done["vac-" + v.id]) add(v.i, { k: "vac-" + v.id, t: "Ca " + v.shift + " trống (" + v.left + " nghỉ)", ic: "user-x", err: true }); });
      D.adjust.gaps.forEach(function (g) { if (!ST.done["gap-" + g.i + g.shift]) add(g.i, { k: "gap-" + g.i + g.shift, t: "Sự kiện thiếu " + g.shift, ic: "flag", err: true }); });
    }
    D.leaves_pending.forEach(function (r) {
      if (ST.done["leave-" + r.id] || ST.done["leave-" + r.id + "-rj"] || !r.period || r.period.label !== P.info.label) return;
      r.affected.forEach(function (a) {
        var i = P.raw.days.map(function (d) { return d.dd; }).indexOf(a.date);
        if (i >= 0) add(i, { k: "leave-" + r.id, t: r.staff + " xin " + r.code + (r.late ? " (gửi muộn)" : ""), ic: "calendar-x" });
      });
    });
    return m;
  }
  function allReqs() {
    var out = [];
    D.leaves_pending.forEach(function (r) { if (!ST.done["leave-" + r.id] && !ST.done["leave-" + r.id + "-rj"]) out.push({ k: "leave-" + r.id, html: function () { return V.leaveReq(r); }, day: r.affected[0], pl: r.period && r.period.label }); });
    if (D.adjust) {
      D.adjust.swaps.forEach(function (s) { if (!ST.done["swap-" + s.id] && !ST.done["swap-" + s.id + "-rj"]) out.push({ k: "swap-" + s.id, html: function () { return V.swapReq(s); }, i: s.changes[0].i }); });
      D.adjust.vacancies.forEach(function (v) { if (!ST.done["vac-" + v.id]) out.push({ k: "vac-" + v.id, html: function () { return V.vacancy(v); }, i: v.i }); });
      D.adjust.gaps.forEach(function (g) { if (!ST.done["gap-" + g.i + g.shift]) out.push({ k: "gap-" + g.i + g.shift, html: function () { return V.gap(g); }, i: g.i }); });
    }
    return out;
  }

  // ============================== Các khung lịch (người xếp lịch) ==============================
  function dayErrs(raw, i) {
    var n = (raw.day_err[i] || []).length;
    raw.rows.forEach(function (r) { if (r.err[i]) n += r.err[i].length; });
    return n;
  }
  function ribbon(cov) {
    return '<span class="rib">' + ["D", "N", "CN"].map(function (c) {
      var x = cov[c], pct = x.need ? Math.min(100, Math.round(100 * x.have / x.need)) : 100;
      return '<span class="rb' + (x.low ? " is-low" : "") + '" style="--shift:' + SC.shiftBg(c) + ";--pct:" + pct + '%"><b>' + c + '</b><i aria-hidden="true"></i><span class="rb-n">' + x.have + "/" + x.need + "</span></span>";
    }).join("") + "</span>";
  }
  function weekdayIdx(raw, i) { return raw.days[i].wd; }
  function monthShift(pid, q) {
    var raw = V.rawOf(pid), days = raw.days, lay = layers(q), reqs = lay.indexOf("yc") >= 0 ? reqsByDay(pid) : {};
    var sel = q.sel || "", cells = "";
    for (var k = 0; k < days[0].wd; k++) cells += '<span class="mday is-blank" aria-hidden="true"></span>';
    days.forEach(function (d, i) {
      var cov = SC.calc.cover(raw, i), errs = dayErrs(raw, i), rq = reqs[i] || [];
      var low = ["D", "N", "CN"].filter(function (c) { return cov[c].low; });
      var past = d.iso < D.today, today = d.iso === D.today, on = sel === "day:" + i;
      var label = d.label + ": " + ["D", "N", "CN"].map(function (c) { return c + " " + cov[c].have + "/" + cov[c].need; }).join(", ") +
        (low.length ? ", thiếu " + low.join(", ") : "") + (errs ? ", " + errs + " lỗi" : "") + (rq.length ? ", " + rq.length + " yêu cầu" : "") + (d.hol ? ", ngày lễ" : "") + (d.ev ? ", ngày sự kiện" : "");
      cells += '<a class="mday' + (past ? " is-past" : "") + (today ? " is-today" : "") + (on ? " is-sel" : "") + (d.wd === 6 ? " is-sun" : "") + (d.hol ? " is-hol" : "") + '" href="' + H({ sel: "day:" + i }) + '" aria-label="' + esc(label) + '"' + (on ? ' aria-current="true"' : "") + ">" +
        '<span class="md-top"><span class="md-n">' + d.dd.slice(0, 2) + '</span><span class="md-m">' + (d.dd.slice(0, 2) === "01" || i === 0 ? "/" + d.dd.slice(3) : "") + "</span>" +
        '<span class="md-flags">' + (d.hol ? '<span class="flag" title="Ngày lễ">lễ</span>' : "") + (d.ev ? '<span class="flag is-ev" title="Ngày sự kiện">' + icon("flag", 14) + "</span>" : "") +
        (errs ? '<span class="flag is-err" title="' + errs + ' lỗi quy tắc">' + icon("circle-alert", 14) + errs + "</span>" : "") + "</span></span>" +
        (rq.length ? '<span class="md-req">' + rq.slice(0, 2).map(function (x) { return '<span class="rq' + (x.err ? " is-err" : "") + '">' + icon(x.ic, 14) + "<span>" + esc(x.t) + "</span></span>"; }).join("") + (rq.length > 2 ? '<span class="rq">+' + (rq.length - 2) + "</span>" : "") + "</span>" : "") +
        ribbon(cov) + "</a>";
    });
    return '<div class="month" role="grid" aria-label="Lịch tháng theo ca"><div class="mhead" role="row">' + WDS.map(function (w) { return '<span role="columnheader">' + w + "</span>"; }).join("") + '</div><div class="mgrid">' + cells + "</div></div>";
  }
  function focusDay(pid, q) {
    var raw = V.rawOf(pid), n = raw.days.length;
    if (q.d != null && q.d !== "") return Math.max(0, Math.min(n - 1, +q.d));
    var t = raw.days.map(function (d) { return d.iso; }).indexOf(D.today);
    return t >= 0 ? t : 0;
  }
  function weekRange(raw, d) { var s = d - raw.days[d].wd, out = []; for (var i = s; i < s + 7; i++) if (i >= 0 && i < raw.days.length) out.push(i); return out; }
  function stepNav(pid, q, d, step, label) {
    var raw = V.rawOf(pid), n = raw.days.length;
    var a = d - step, b = d + step;
    return '<div class="stepnav">' + (a >= 0 || d > 0 ? '<a class="pn-btn" href="' + H({ d: Math.max(0, a) }) + '" aria-label="' + label + ' trước">' + icon("chevron-left", 20) + "</a>" : "") +
      '<span class="sn-t">' + esc(label === "Tuần" ? raw.days[weekRange(raw, d)[0]].label + " – " + raw.days[weekRange(raw, d).slice(-1)[0]].label : raw.days[d].label) + "</span>" +
      (b < n || d < n - 1 ? '<a class="pn-btn" href="' + H({ d: Math.min(n - 1, b) }) + '" aria-label="' + label + ' sau">' + icon("chevron-right", 20) + "</a>" : "") + "</div>";
  }
  function chipLink(code, c, i, extra) {
    return '<a class="who" href="' + H({ sel: "cell:" + code + ":" + i }) + '" style="--shift:' + SC.shiftBg(c) + '">' + esc(code) + (extra || "") + "</a>";
  }
  function weekShift(pid, q) {
    var raw = V.rawOf(pid), d = focusDay(pid, q), wk = weekRange(raw, d);
    var cols = wk.map(function (i) {
      var day = raw.days[i], s = SC.calc.day(raw, i), cov = SC.calc.cover(raw, i);
      function lane(c, list) {
        return '<div class="lane"><p class="lane-h">' + SC.chip(c) + (cov[c] ? '<span class="' + (cov[c].low ? "low" : "") + '">' + cov[c].have + "/" + cov[c].need + (cov[c].low ? " thiếu" : "") + "</span>" : '<span>' + list.length + "</span>") + "</p>" +
          '<div class="lane-b">' + list.map(function (x) { return chipLink(x.code, x.called ? "N" : x.c, i, x.lead ? '<span class="lead">Lead</span>' : x.called ? '<span class="lead">gọi vào</span>' : ""); }).join("") + "</div></div>";
      }
      return '<section class="wcol' + (day.iso === D.today ? " is-today" : "") + '" aria-label="' + esc(day.label) + '"><a class="wcol-h" href="' + H({ sel: "day:" + i }) + '">' + esc(day.label) + (day.hol ? " · lễ" : "") + (day.ev ? " · sự kiện" : "") + "</a>" +
        lane("D", s.D) + lane("N", s.N) + lane("CN", s.CN) +
        '<div class="lane is-minor"><p class="lane-h">' + SC.chip("AD") + "<span>" + s.AD.length + ' người</span></p></div>' +
        (s.leave.length ? '<div class="lane is-minor"><p class="lane-h">Nghỉ</p><div class="lane-b">' + s.leave.map(function (x) { return chipLink(x.code, x.c, i, '<span class="lead">' + esc(x.c) + "</span>"); }).join("") + "</div></div>" : "") + "</section>";
    }).join("");
    return stepNav(pid, q, d, 7, "Tuần") + '<div class="week">' + cols + "</div>";
  }
  function balanceOf(code) {
    var r = D.overtime.locked.rows.filter(function (x) { return x.staff === code; })[0];
    if (!r) return null;
    var vals = r.vals.filter(function (v) { return v != null; });
    return vals.length ? vals[vals.length - 1] : null;
  }
  function personTable(pid, q, idxs, caption) {
    var raw = V.rawOf(pid), lay = layers(q), gio = lay.indexOf("gio") >= 0;
    var rows = raw.rows.filter(function (r) { return raw.pool.indexOf(r.code) >= 0; });
    return '<div class="tbl-wrap pt-wrap" role="region" tabindex="0" aria-label="' + esc(caption) + '"><table class="ptable"><thead><tr><th scope="col">Mã NV</th>' +
      idxs.map(function (i) { var d = raw.days[i]; return '<th scope="col" class="' + (d.wd === 6 ? "is-sun" : "") + (d.iso === D.today ? " is-today" : "") + '"><a href="' + H({ sel: "day:" + i }) + '">' + esc(d.label) + "</a></th>"; }).join("") +
      '<th scope="col" class="num">Giờ kỳ</th>' + (gio ? '<th scope="col" class="num">Giờ thừa</th>' : "") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        var b = balanceOf(r.code);
        return '<tr><th scope="row"><a href="' + H({ sel: "person:" + r.code }) + '">' + esc(r.code) + "</a>" + (r.tier ? '<span class="tiny"> c' + r.tier + "</span>" : "") + "</th>" +
          idxs.map(function (i) {
            var c = r.cells[i], err = r.err[i];
            return '<td class="' + (err ? "has-err" : "") + '"><a class="pcell" href="' + H({ sel: "cell:" + r.code + ":" + i }) + '" aria-label="' + esc(r.code + " " + raw.days[i].label + ": " + (c || "nghỉ") + (err ? ", có lỗi" : "")) + '">' + SC.chip(c) + "</a></td>";
          }).join("") + '<td class="num' + (r.hours_bad ? " is-bad" : "") + '">' + r.hours + "h</td>" + (gio ? '<td class="num">' + (b == null ? "–" : SC.signed(b)) + "</td>" : "") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function dayShift(pid, q) {
    var raw = V.rawOf(pid), d = focusDay(pid, q), s = SC.calc.day(raw, d), cov = SC.calc.cover(raw, d), day = raw.days[d];
    function lane(c, list, title) {
      return '<section class="dlane"><h3>' + SC.chip(c) + "<span>" + esc(title) + "</span>" + (cov[c] ? '<span class="' + (cov[c].low ? "low" : "ok") + '">' + cov[c].have + "/" + cov[c].need + " người" + (cov[c].low ? ", thiếu " + (cov[c].need - cov[c].have) : "") + "</span>" : "") + "</h3>" +
        '<div class="lane-b">' + (list.length ? list.map(function (x) { return chipLink(x.code, x.called ? "N" : (x.c || c), d, (x.lead ? '<span class="lead">Lead</span>' : "") + (x.tier ? '<span class="lead">c' + x.tier + "</span>" : "")); }).join("") : '<span class="muted">Không có ai.</span>') + "</div></section>";
    }
    return stepNav(pid, q, d, 1, "Ngày") + '<div class="dayview"><p class="dv-h">' + esc(day.label) + (day.hol ? " · ngày lễ" : "") + (day.ev ? " · ngày sự kiện" : "") + "</p>" +
      lane("D", s.D, "Ca ngày 7h30–19h30") + lane("N", s.N, "Ca đêm 19h30–7h30") + lane("CN", s.CN, "Trực gọi tại nhà") + lane("AD", s.AD, "Hành chính") +
      '<section class="dlane"><h3><span class="shift is-off">nghỉ</span><span>Nghỉ, không có ca</span></h3><div class="lane-b">' + s.leave.concat(s.off).map(function (x) { return chipLink(x.code, x.c, d, x.c ? '<span class="lead">' + esc(x.c) + "</span>" : ""); }).join("") + "</div></section></div>";
  }
  function dayPerson(pid, q) {
    var raw = V.rawOf(pid), d = focusDay(pid, q);
    return stepNav(pid, q, d, 1, "Ngày") + personTable(pid, q, [d], "Lịch ngày theo người");
  }
  function monthPerson(pid, q) {
    var P = SC.period(pid);
    if (isLocked(P)) return UI.rosterLegend() + '<div class="roster-host" data-roster="' + pid + '">' + P.roster_html + "</div>";
    return V.editor(pid, { noChecks: true, noPrefs: true });
  }

  // ============================== Panel bên ==============================
  function panelWrap(title, body, sub) {
    return '<aside class="panel" aria-labelledby="pn-h"><header class="pn-head"><div><h2 id="pn-h" tabindex="-1">' + esc(title) + "</h2>" + (sub ? '<p class="muted">' + sub + "</p>" : "") + "</div>" +
      '<a class="pn-x" href="' + H({ sel: null }) + '" aria-label="Đóng panel">' + icon("x", 20) + "</a></header><div class=\"pn-body\">" + body + "</div></aside>";
  }
  function adjustable(pid, i) { return D.adjust && D.adjust.period.id === +pid && D.adjust.future.some(function (f) { return f.i === +i; }); }
  function schedPanel(pid, q) {
    var sel = q.sel; if (!sel || !pid) return "";
    var P = SC.period(pid), raw = V.rawOf(pid), parts = sel.split(":");
    var draft = !isLocked(P);
    if (parts[0] === "day") {
      var i = +parts[1], day = raw.days[i], s = SC.calc.day(raw, i), cov = SC.calc.cover(raw, i), rq = reqsByDay(pid)[i] || [];
      var errs = (raw.day_err[i] || []).slice();
      raw.rows.forEach(function (r) { (r.err[i] || []).forEach(function (m) { errs.push(m); }); });
      var reqBlocks = rq.map(function (x) { var it = allReqs().filter(function (y) { return y.k === x.k; })[0]; return it ? '<details class="more" open><summary>' + icon(x.ic, 16) + " " + esc(x.t) + "</summary>" + it.html() + "</details>" : ""; }).join("");
      var calls = D.adjust && D.adjust.period.id === +pid ? D.adjust.calls.filter(function (c) { return c.i === i; }) : [];
      return panelWrap(day.label, '<table class="cov"><tbody>' + ["D", "N", "CN"].map(function (c) {
        var list = c === "CN" ? s.CN : s[c];
        return "<tr><th scope=\"row\">" + SC.chip(c) + '</th><td class="num ' + (cov[c].low ? "low" : "") + '">' + cov[c].have + "/" + cov[c].need + "</td><td>" + list.map(function (x) { return '<a href="' + H({ sel: "cell:" + x.code + ":" + i }) + '">' + esc(x.code) + "</a>"; }).join(", ") + "</td></tr>";
      }).join("") + "<tr><th scope=\"row\">" + SC.chip("AD") + '</th><td class="num">' + s.AD.length + "</td><td>" + s.AD.map(function (x) { return esc(x.code); }).join(", ") + "</td></tr>" +
        (s.leave.length ? "<tr><th scope=\"row\">Nghỉ</th><td class=\"num\">" + s.leave.length + "</td><td>" + s.leave.map(function (x) { return esc(x.code + " " + x.c); }).join(", ") + "</td></tr>" : "") + "</tbody></table>" +
        (errs.length ? '<h3 class="sub-h">' + icon("circle-alert", 16) + "Lỗi quy tắc ngày này (" + errs.length + ")</h3><ul class=\"msgs is-err\">" + errs.slice(0, 12).map(function (m) { return "<li>" + icon("circle-alert", 14) + "<span>" + SC.md(m) + "</span></li>"; }).join("") + "</ul>" : "") +
        (reqBlocks ? '<h3 class="sub-h">Yêu cầu ngày này</h3>' + reqBlocks : "") +
        '<div class="req-acts">' + (draft ? '<a class="btn btn-secondary" href="' + H({ v: "thang", l: "nguoi", sel: null, o: "0|" + i }) + '">' + icon("table", 16) + "<span>Mở bảng tại ngày này</span></a>" : "") +
        (calls.length ? '<a class="btn btn-secondary" href="' + H({ sel: "ghi:cn" }) + '">' + icon("phone-call", 16) + "<span>CN bị gọi vào trực</span></a>" : "") +
        (day.ev && adjustable(pid, i) ? '<a class="btn btn-secondary" href="' + H({ sel: "ghi:sk" }) + '">' + icon("flag", 16) + "<span>Bổ sung ngày sự kiện</span></a>" : "") +
        '<a class="btn btn-ghost" href="' + H({ v: "ngay", d: i, sel: null }) + '">' + icon("calendar", 16) + "<span>Xem cả ngày</span></a></div>",
        (day.hol ? "Ngày lễ. " : "") + (day.ev ? "Ngày sự kiện: cần " + day.need.D + "D + " + day.need.N + "N." : esc(P.info.label)));
    }
    if (parts[0] === "cell") {
      var code = parts[1], ci = +parts[2], row = SC.calc.row(raw, code), c = row ? row.cells[ci] : "", d2 = raw.days[ci];
      var mates = c === "D" || c === "N" ? SC.calc.day(raw, ci)[c].filter(function (x) { return x.code !== code; }).map(function (x) { return x.code; }) : [];
      var acts = "";
      if (draft) acts = '<a class="btn btn-primary" href="' + H({ v: "thang", l: "nguoi", sel: null, o: raw.rows.indexOf(row) + "|" + ci }) + '">' + icon("table", 16) + "<span>Sửa ô này trên bảng</span></a>";
      else if (adjustable(pid, ci)) acts = '<a class="btn btn-primary" href="' + H({ sel: "ghi:off:" + code + ":" + ci }) + '">' + icon("user-x", 16) + "<span>Nghỉ đột xuất</span></a>" +
        '<a class="btn btn-secondary" href="' + H({ sel: "ghi:swap:" + code + ":" + ci }) + '">' + icon("arrow-left-right", 16) + "<span>Đổi trực</span></a>" +
        '<a class="btn btn-secondary" href="' + H({ sel: "ghi:cell:" + code + ":" + ci }) + '">' + icon("pencil", 16) + "<span>Sửa một ô</span></a>" +
        '<a class="btn btn-ghost" href="' + H({ sel: "ghi:multi:" + code }) + '">' + icon("calendar-range", 16) + "<span>Nghỉ nhiều ngày</span></a>";
      else acts = '<p class="muted">' + (d2.iso < D.today ? "Ngày đã qua, không sửa được." : "Kỳ đã chốt khác kỳ đang chạy: mở lại chốt nếu cần sửa.") + "</p>";
      return panelWrap(code + " · " + d2.label, '<p class="cell-big">' + SC.chip(c, "is-big") + "<span><strong>" + esc(c ? SC.label(c) : "Nghỉ") + "</strong>" + (c && D.time[c] ? "<br>" + esc(D.time[c]) : "") + "</span></p>" +
        V.kv([["Người cùng tua", mates.length ? esc(mates.join(", ")) : "–"], ["Giờ kỳ này", row.hours + "h (cho phép " + raw.hours_range[0] + "–" + raw.hours_range[1] + "h)"],
          ["Đổi sau chốt", SC.calc.adjusted(raw, code, ci) ? "có" : ""], ["CN bị gọi vào", SC.calc.called(raw, code, ci) ? "có, ô tính như ca N" : ""],
          ["Lỗi", row.err[ci] ? row.err[ci].map(SC.md).join("<br>") : ""]]) + '<div class="req-acts">' + acts + "</div>" +
        '<p><a href="' + H({ sel: "person:" + code }) + '">' + icon("user", 16) + " Xem cả kỳ của " + esc(code) + "</a></p>", esc(P.info.label));
    }
    if (parts[0] === "person") {
      var pc = parts[1], pr = SC.calc.row(raw, pc);
      if (!pr) return panelWrap(pc, UI.empty("user", "Không có mã này trong kỳ.", ""));
      var ot = D.overtime.locked.rows.filter(function (x) { return x.staff === pc; })[0];
      var mine = D.leaves_pending.filter(function (r) { return r.staff === pc; });
      return panelWrap(pc, V.kv([["Khối", esc(pr.block)], ["Loại", esc(pr.kind === "noi_tru" ? "Nội trú" : pr.kind === "du_phong" ? "Dự phòng" : "Cố định")], ["Tua", pr.tua || "–"], ["Cọc", pr.tier || "–"],
        ["Giờ kỳ này", pr.hours + "h" + (pr.hours_bad ? " (ngoài " + raw.hours_range[0] + "–" + raw.hours_range[1] + "h)" : "")]]) +
        '<ol class="pstrip" aria-label="Ca trong kỳ">' + pr.cells.map(function (c, i) { return '<li><a href="' + H({ sel: "cell:" + pc + ":" + i }) + '" title="' + esc(raw.days[i].label + ": " + (c || "nghỉ")) + '" style="--shift:' + (SC.shiftBg(c) || "#fff") + '"><span>' + raw.days[i].dd.slice(0, 2) + "</span><b>" + esc(c || "") + "</b></a></li>"; }).join("") + "</ol>" +
        (ot ? '<h3 class="sub-h">Sổ giờ thừa</h3>' + UI.otDetail(ot) : "") +
        (mine.length ? '<h3 class="sub-h">Yêu cầu nghỉ đang chờ</h3>' + mine.map(V.leaveReq).join("") : "") +
        (D.adjust && D.adjust.period.id === +pid && D.adjust.multi[pc] ? '<div class="req-acts"><a class="btn btn-secondary" href="' + H({ sel: "ghi:multi:" + pc }) + '">' + icon("calendar-range", 16) + "<span>Nghỉ nhiều ngày</span></a></div>" : ""),
        esc(P.info.label));
    }
    if (parts[0] === "ghi") {
      var kind = parts[1], pre = { staff: parts[2], i: parts[3] };
      var titles = { off: "Nghỉ đột xuất", swap: "Đổi trực", cell: "Sửa một ô", multi: "Nghỉ nhiều ngày", cn: "CN bị gọi vào trực", sk: "Bổ sung ngày sự kiện" };
      var body = kind === "multi" ? V.multi(pre.staff) : kind === "cn" ? V.callIn() + V.callCounts() : kind === "sk" ? V.events() : V.replace(kind, pre.staff ? pre : null);
      return panelWrap(titles[kind] || "Ghi nhận", V.adjustCaption() + body, esc(D.adjust.period.label) + " đã chốt");
    }
    if (parts[0] === "yc") {
      var list = allReqs();
      return panelWrap("Yêu cầu đang chờ (" + list.length + ")", list.length ? list.map(function (x) {
        return '<div class="req-wrap">' + x.html() + (x.i != null ? '<a class="tiny" href="' + H({ p: D.adjust.period.id, sel: "day:" + x.i }) + '">' + icon("calendar", 14) + " Xem ngày trên lịch</a>" : "") + "</div>";
      }).join("") + '<details class="more"><summary>Đã xử lý</summary>' + V.leavesDone() + "</details>" : UI.empty("check-check", "Không có yêu cầu nào đang chờ.", "Yêu cầu mới hiện thành chấm trên ngày của lịch.") +
        '<details class="more"><summary>Đã xử lý</summary>' + V.leavesDone() + "</details>");
    }
    return "";
  }

  // ============================== Dải trạng thái + tấm kiểm tra ==============================
  function statusStrip(pid, q) {
    var P = SC.period(pid), ck = V.checksOf(pid), m = ck.metrics, locked = isLocked(P), lens = q.l || "ca";
    var ok = m.ok === m.total;
    var acts = locked ? UI.btn("Tải Excel", "dl-period", { icon: "file-spreadsheet", data: { pid: pid } }) + UI.btn("Mở lại chốt", "unlock", { icon: "lock-open", data: { pid: pid } })
      : lens === "nguoi" && (q.v || "thang") === "thang" ? "" : UI.btn("Xếp lịch giúp tôi", "solve", { icon: "wand-sparkles", kind: V.isSolved(pid) ? "" : "primary", data: { pid: pid } }) +
        (V.baseDirty(pid) ? UI.btn("Lưu nháp (" + V.baseDirty(pid) + ")", "save-draft", { icon: "save", kind: "primary", data: { pid: pid } }) : "") +
        UI.btn("Chốt lịch", "lock", { icon: "lock", data: { pid: pid } });
    var unmet = SC.count(ck.prefs, function (x) { return !x.met; });
    return '<footer class="status" aria-label="Tình trạng kỳ">' +
      '<a class="st-item ' + (ok ? "is-ok" : "is-err") + '" href="' + H({ k: "kt" }) + '">' + icon(ok ? "circle-check" : "circle-alert", 16) + "<span>" + m.ok + "/" + m.total + " quy tắc bắt buộc</span></a>" +
      '<a class="st-item' + (m.warns ? " is-warn" : "") + '" href="' + H({ k: "kt" }) + '">' + icon("triangle-alert", 16) + "<span>" + m.warns + " cảnh báo</span></a>" +
      '<a class="st-item" href="' + H({ k: "tk" }) + '">' + icon("chart-column", 16) + "<span>Giờ " + (m.hmin == null ? "–" : m.hmin + "–" + m.hmax + "h") + " (cho phép " + m.lo + "–" + m.hi + "h)</span></a>" +
      '<a class="st-item" href="' + H({ k: "nk" }) + '">' + icon("history", 16) + "<span>Nhật ký " + ck.log.length + "</span></a>" +
      '<a class="st-item' + (unmet ? " is-warn" : "") + '" href="' + H({ k: "nv" }) + '">' + icon("message-square", 16) + "<span>Nguyện vọng " + (ck.prefs.length - unmet) + "/" + ck.prefs.length + "</span></a>" +
      '<span class="st-item is-muted">' + icon("timer", 16) + "<span>Máy xếp " + (m.solve != null ? String(m.solve).replace(".", ",") + " giây" : "chưa xếp") + "</span></span>" +
      '<span class="st-acts">' + acts + "</span></footer>";
  }
  function checkSheet(pid, k) {
    if (!k) return "";
    var ck = V.checksOf(pid), raw = V.rawOf(pid);
    var body = k === "nv" ? UI.prefs(ck.prefs) : V.checks(ck, raw, { tab: k });
    return '<section class="sheet" aria-labelledby="sh-h"><header class="sh-head"><h2 id="sh-h" tabindex="-1">' + (k === "nv" ? esc(V.prefsTitle(ck.prefs)) : "Kiểm tra " + esc(SC.period(pid).info.label)) + "</h2>" +
      '<a class="pn-x" href="' + H({ k: null }) + '" aria-label="Đóng">' + icon("x", 20) + '</a></header><div class="sh-body">' + UI.metrics(ck.metrics) + body + "</div></section>";
  }

  // ============================== Tấm công cụ ("⋯ Thêm") ==============================
  function toolSheet(key) {
    var role = SC.role(), dp = dept(), s = role === D.XEM ? sv() : null, me = SC.me();
    var noCode = role === D.XEM && (!me || !me.staff || !s);
    var T = {
      "ky-lich": ["Các kỳ lịch", function () { return V.periods(dp, { openAct: "b-open-period" }); }],
      "nhan-su": ["Nhân sự", function () { return V.staff(dp, { personAct: "b-person" }); }],
      "dieu-kien": ["Điều kiện xếp lịch, ngày lễ, ngày sự kiện", function () { return V.rules(dp); }],
      "excel": ["Nhập / xuất Excel", function () { return V.excel(dp); }],
      "so-gio": ["Sổ giờ thừa, nghỉ bù", function () { return V.overtime(dp); }],
      "tai-khoan": ["Tài khoản của tôi", V.account],
      "yeu-cau": ["Yêu cầu của tôi", function () { return noCode ? V.noStaffCode() : '<h3 class="sub-h">Đồng nghiệp hỏi tôi</h3>' + V.asks(s) + '<h3 class="sub-h">Xin nghỉ</h3>' + V.leaveForm(s) + V.myLeaves(s) + '<h3 class="sub-h">Đổi ca</h3>' + V.staffSwap(s) + V.mySwaps(s); }],
      "nguyen-vong": ["Nguyện vọng ca", function () { return noCode ? V.noStaffCode() : V.prefs(s); }],
      "gio-phep": ["Giờ, phép của tôi", function () { return noCode ? V.noStaffCode() : V.hours(s); }],
      "ca-toi": ["Ca 14 ngày tới", function () { return noCode ? V.noStaffCode() : s.kpis ? V.upcoming(s) : V.noLocked(); }],
      "khoa": ["Các khoa, bộ quy tắc", function () { return adminKpis() + V.deptTable(D.depts) + V.noScheduler() + V.deptForms() + V.rulesetList(); }],
      "tai-khoan-ql": ["Tài khoản", function () { return V.accountsAdmin(); }],
      "vai-tro": ["Gán vai trò", function () { return V.roles(); }],
      "sao-luu": ["Sao lưu dữ liệu", V.backup],
    };
    var t = T[key];
    if (!t) return "";
    return '<div class="tool-back"></div><section class="tool" role="dialog" aria-modal="true" aria-labelledby="tl-h"><header class="sh-head"><h2 id="tl-h" tabindex="-1">' + esc(t[0]) + "</h2>" +
      '<a class="pn-x" href="#/lich" aria-label="Đóng ' + esc(t[0]) + '">' + icon("x", 20) + '</a></header><div class="sh-body">' + t[1]() + "</div></section>";
  }
  function adminKpis() {
    return '<dl class="metrics">' + V.adminKpis().map(function (x) { return '<div class="metric' + (x.k ? " is-" + x.k : "") + '"><dt>' + esc(x.t) + "</dt><dd>" + esc(x.v) + '</dd><dd class="sub">' + esc(x.s) + "</dd></div>"; }).join("") + "</dl>";
  }
  SC.on("b-open-period", function (el) { location.hash = "#/lich?p=" + el.getAttribute("data-pid") + "&l=nguoi"; });
  SC.on("b-person", function (el) { location.hash = "#/lich?l=nguoi&v=tuan&sel=person:" + el.getAttribute("data-code"); });

  // ============================== Người xếp lịch ==============================
  function renderSched(r) {
    var dp = dept(), q = r.q, list = asc(dp);
    var pid = q.p && SC.period(q.p) && SC.isSan(dp) ? +q.p : defaultPid(dp, list);
    var v = q.v || "thang", lens = q.l || "ca", lay = layers(q);
    var nReq = allReqs().length;
    var tools = [{ t: "Yêu cầu đang chờ", ic: "inbox", href: H({ sel: "yc" }), n: SC.isSan(dp) ? nReq : 0 }, { t: "Các kỳ lịch", ic: "calendar-range", href: "#/them/ky-lich" },
      { t: "Nhân sự", ic: "users", href: "#/them/nhan-su" }, { t: "Sổ giờ thừa", ic: "scale", href: "#/them/so-gio" }, { t: "Điều kiện, ngày lễ", ic: "sliders-horizontal", href: "#/them/dieu-kien" },
      { t: "Nhập / xuất Excel", ic: "file-spreadsheet", href: "#/them/excel" }, { sep: 1 }, { t: "Tài khoản của tôi", ic: "key-round", href: "#/them/tai-khoan" },
      { t: "Đổi lịch, đổi khoa", ic: "building-2", act: "switch" }, { t: "Đăng xuất", ic: "log-out", act: "logout" }];
    var head = '<header class="hd"><div class="hd-l"><span class="brand" title="Xếp lịch trực">' + icon("calendar-days", 20) + '<span class="brand-t">Xếp lịch trực</span></span>' +
      periodNav(list, pid, function (id) { return H({ p: id, sel: null, d: null, o: null }); }) + "</div>" +
      (pid ? '<div class="hd-c">' + seg("Tầm xem", [{ t: "Tháng", href: H({ v: "thang", o: null }), on: v === "thang" }, { t: "Tuần", href: H({ v: "tuan", o: null }), on: v === "tuan" }, { t: "Ngày", href: H({ v: "ngay", o: null }), on: v === "ngay" }]) +
        seg("Góc nhìn", [{ t: "Theo ca", href: H({ l: "ca", o: null }), on: lens === "ca", icon: "layers" }, { t: "Theo người", href: H({ l: "nguoi" }), on: lens === "nguoi", icon: "users" }]) +
        seg("Lớp hiển thị", [{ t: "Yêu cầu", href: H({ lop: toggle(lay, "yc") }), on: lay.indexOf("yc") >= 0, icon: "inbox", title: "Hiện yêu cầu nghỉ, đổi ca, ca trống trên ngày" },
          { t: "Giờ thừa", href: H({ lop: toggle(lay, "gio") }), on: lay.indexOf("gio") >= 0, icon: "scale", title: "Hiện số dư giờ thừa ở góc nhìn theo người" }], "is-layers") + "</div>" : "") +
      '<div class="hd-r">' + (SC.isSan(dp) ? '<form class="find" data-find><label class="sr-only" for="find">Tìm mã NV</label>' + icon("search", 16) +
        '<input id="find" list="codes" placeholder="Mã NV" autocomplete="off"><datalist id="codes">' + D.staff.rows.map(function (x) { return '<option value="' + esc(x.code) + '">'; }).join("") + "</datalist></form>" : "") +
      '<a class="reqbtn" href="' + H({ sel: "yc" }) + '" aria-label="Yêu cầu đang chờ: ' + (SC.isSan(dp) ? nReq : 0) + '">' + icon("inbox", 20) + (SC.isSan(dp) && nReq ? '<span class="badge">' + nReq + "</span>" : "") + "</a>" +
      ctxBtn() + moreMenu(tools) + "</div></header>";
    var canvas, panel = "", status = "", sheet = "";
    if (!pid) {
      canvas = '<div class="noperiod">' + UI.empty("calendar-plus", SC.dept(dp).label + " chưa có kỳ lịch nào.", "Tạo kỳ đầu tiên để có lịch. Kỳ mới ở trạng thái Nháp.") + V.createPeriod(dp) + "</div>";
    } else {
      canvas = v === "thang" ? (lens === "ca" ? monthShift(pid, q) : monthPerson(pid, q)) : v === "tuan" ? (lens === "ca" ? weekShift(pid, q) : stepNav(pid, q, focusDay(pid, q), 7, "Tuần") + personTable(pid, q, weekRange(V.rawOf(pid), focusDay(pid, q)), "Lịch tuần theo người"))
        : (lens === "ca" ? dayShift(pid, q) : dayPerson(pid, q));
      panel = schedPanel(pid, q);
      status = statusStrip(pid, q);
      sheet = checkSheet(pid, q.k);
    }
    var tool = r.path[0] === "them" ? toolSheet(r.path[1]) : "";
    document.title = (nReq && SC.isSan(dp) ? "(" + nReq + ") " : "") + "Lịch · Xếp lịch trực";
    root.innerHTML = head + V.rulesetWarning(dp) + '<main id="main" class="stage' + (panel ? " has-panel" : "") + '" tabindex="-1"><div class="canvas" data-view="' + v + "-" + lens + '">' + canvas + "</div>" + panel + "</main>" + status + sheet + tool;
    after(r, pid);
  }
  function toggle(lay, k) { var l = lay.slice(), i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else l.push(k); return l.join(",") || "-"; }
  document.addEventListener("submit", function (e) {
    if (!e.target.matches("[data-find]")) return;
    e.preventDefault();
    var v = (SC.ui.val("find") || "").trim().toUpperCase();
    var row = D.staff.rows.filter(function (x) { return x.code.toUpperCase() === v; })[0];
    if (!row) { SC.toast("Không tìm thấy mã " + v, "warn", "Gõ đúng mã NV trong danh sách nhân sự, ví dụ NV8 hoặc LeadDD2."); return; }
    location.hash = H({ sel: "person:" + row.code, l: "nguoi", v: SC.route().q.v === "thang" ? "tuan" : SC.route().q.v });
  });
  function after(r, pid) {
    V.mount(root);
    var q = r.q;
    if (q.o) { var p = q.o.split("|"), host = root.querySelector(".grid-host"); if (host) setTimeout(function () { SC.grid.focusCell(host, +p[0], +p[1]); }, 60); }
    if (r.path[0] === "them") { root.querySelector(".stage").setAttribute("inert", ""); var h = document.getElementById("tl-h"); if (h) h.focus(); }
    else if (q.k) { var hh = document.getElementById("sh-h"); if (hh) hh.focus(); }
    else if (q.sel) { var ph = document.getElementById("pn-h"); if (ph && window.matchMedia("(max-width: 899px)").matches) ph.focus(); }
  }
  /* Bấm một ô của bảng lịch đã chốt (HTML của app) để mở panel người / ô */
  document.addEventListener("click", function (e) {
    var host = e.target.closest(".roster-host[data-roster]");
    if (!host) return;
    var cell = e.target.closest("td, th.nm");
    if (!cell) return;
    var tr = cell.closest("tr"), th = tr && tr.querySelector("th.nm");
    if (!th || !tr.closest("tbody")) return;
    var code = th.firstChild && th.firstChild.nodeValue;
    if (!code) return;
    if (cell === th) { location.hash = H({ sel: "person:" + code }); return; }
    var i = Array.prototype.indexOf.call(tr.children, cell) - 1;
    var raw = V.rawOf(host.getAttribute("data-roster"));
    if (i >= 0 && i < raw.days.length) location.hash = H({ sel: "cell:" + code + ":" + i });
  });

  // ============================== Nhân viên: lịch của tôi ==============================
  function renderStaff(r) {
    var dp = dept(), s = sv(), me = SC.me(), q = r.q;
    var locked = SC.lockedOf(dp), all = asc(dp);
    var view = q.v || "toi";
    var pid = q.p && SC.period(q.p) ? +q.p : s && s.view_period ? s.view_period : defaultPid(dp, all);
    var k = s && s.kpis;
    var nAsk = s ? s.asks.filter(function (a) { return !ST.done["ask-" + a.id] && !ST.done["ask-" + a.id + "-rj"]; }).length : 0;
    var tools = [{ t: "Yêu cầu của tôi", ic: "send", href: "#/them/yeu-cau", n: nAsk }, { t: "Nguyện vọng ca", ic: "list-todo", href: "#/them/nguyen-vong" }, { t: "Giờ, phép của tôi", ic: "scale", href: "#/them/gio-phep" },
      { t: "Ca 14 ngày, thêm vào lịch điện thoại", ic: "calendar-clock", href: "#/them/ca-toi" }, { sep: 1 }, { t: "Tài khoản của tôi", ic: "key-round", href: "#/them/tai-khoan" },
      { t: "Đổi lịch, đổi khoa", ic: "building-2", act: "switch" }, { t: "Đăng xuất", ic: "log-out", act: "logout" }];
    var chips = k ? '<div class="mychips">' + (k.next ? '<span class="mychip">' + SC.chip(k.next.code) + "<span>Ca tới " + esc(k.next.date) + " " + esc(k.next.start) + "</span></span>" : "") +
      '<span class="mychip">' + icon("calendar-x", 16) + "<span>Phép còn " + s.balance.left + "/" + s.balance.total + "</span></span>" +
      '<span class="mychip">' + icon("scale", 16) + "<span>Giờ thừa " + (s.hours.balance == null ? "–" : SC.signed(s.hours.balance)) + "</span></span></div>" : "";
    var head = '<header class="hd"><div class="hd-l"><span class="brand">' + icon("calendar-days", 20) + '<span class="brand-t">Xếp lịch trực</span></span>' +
      (all.length ? periodNav(all, pid, function (id) { return H({ p: id, sel: null }); }) : "") + "</div>" +
      '<div class="hd-c">' + seg("Góc nhìn", [{ t: "Của tôi", href: H({ v: "toi" }), on: view === "toi", icon: "user" }, { t: "Cả khoa", href: H({ v: "khoa", sel: null }), on: view === "khoa", icon: "users" }]) + chips + "</div>" +
      '<div class="hd-r"><a class="reqbtn" href="#/them/yeu-cau" aria-label="Yêu cầu của tôi, ' + nAsk + ' đồng nghiệp đang hỏi">' + icon("send", 20) + (nAsk ? '<span class="badge">' + nAsk + "</span>" : "") + "</a>" +
      ctxBtn() + moreMenu(tools) + "</div></header>";
    var canvas, panel = "";
    if (!me || !me.staff || !s) canvas = V.noStaffCode();
    else if (!all.length) canvas = '<div class="noperiod">' + V.noLocked() + '<p><a class="btn btn-primary" href="#/them/yeu-cau">' + icon("calendar-x", 16) + "<span>Xin nghỉ</span></a></p></div>";
    else if (view === "khoa") canvas = V.team(s);
    else {
      var P = SC.period(pid), draft = !isLocked(P);
      canvas = myMonth(s, pid, draft, q);
      panel = staffPanel(s, pid, draft, q);
    }
    document.title = (nAsk ? "(" + nAsk + ") " : "") + "Lịch của tôi · Xếp lịch trực";
    var tool = r.path[0] === "them" ? toolSheet(r.path[1]) : "";
    root.innerHTML = head + V.rulesetWarning(dp) + (s ? V.notices(s) : "") + '<main id="main" class="stage' + (panel ? " has-panel" : "") + '" tabindex="-1"><div class="canvas">' + canvas + "</div>" + panel + "</main>" + tool;
    after(r, pid);
  }
  function myMonth(s, pid, draft, q) {
    var P = SC.period(pid), raw = P.raw, row = SC.calc.row(raw, s.code), cells = "";
    var pref = s.pref_periods.filter(function (x) { return x.id === +pid; })[0];
    for (var k = 0; k < raw.days[0].wd; k++) cells += '<span class="mday is-blank" aria-hidden="true"></span>';
    raw.days.forEach(function (d, i) {
      var c = draft ? "" : row.cells[i], on = q.sel === "day:" + i;
      var pf = pref ? pref.mine.filter(function (x) { return x.day === d.label; })[0] : null;
      cells += '<a class="mday my' + (d.iso < D.today ? " is-past" : "") + (d.iso === D.today ? " is-today" : "") + (on ? " is-sel" : "") + '" href="' + H({ sel: "day:" + i }) + '"' +
        ' style="' + (c ? "--shift:" + SC.shiftBg(c) : "") + '" aria-label="' + esc(d.label + ": " + (draft ? "chưa chốt" + (pf ? ", nguyện vọng " + pf.kind : "") : c ? c + " " + SC.label(c) : "nghỉ")) + '"' + (on ? ' aria-current="true"' : "") + ">" +
        '<span class="md-top"><span class="md-n">' + d.dd.slice(0, 2) + "</span>" + (SC.calc.adjusted(raw, s.code, i) ? icon("pencil", 14) : "") + "</span>" +
        (draft ? (pf ? '<span class="my-pf">' + icon("message-square", 14) + "<span>" + esc(pf.kind) + "</span></span>" : '<span class="my-t muted">chưa chốt</span>')
          : '<span class="my-c">' + esc(c || "nghỉ") + '</span><span class="my-t">' + esc(c ? D.time[c] || SC.label(c) : "") + "</span>") + "</a>";
    });
    return (draft ? UI.banner("info", esc(P.info.label) + " chưa chốt. Chạm một ngày để gửi nguyện vọng ca (máy cố đáp ứng khi xếp lịch, không bảo đảm).") : "") +
      '<div class="month is-mine" role="grid" aria-label="Lịch tháng của tôi"><div class="mhead">' + WDS.map(function (w) { return "<span>" + w + "</span>"; }).join("") + '</div><div class="mgrid">' + cells + "</div></div>" +
      UI.legend('<li><span class="lg-today"></span><span>Viền đậm: hôm nay</span></li>');
  }
  function staffPanel(s, pid, draft, q) {
    if (!q.sel) return "";
    var parts = q.sel.split(":"), i = +parts[1], P = SC.period(pid), raw = P.raw, d = raw.days[i];
    if (!d) return "";
    var row = SC.calc.row(raw, s.code), c = row.cells[i];
    if (draft) {
      var pref = s.pref_periods.filter(function (x) { return x.id === +pid; })[0];
      var can = pref && pref.days.indexOf(d.label) >= 0;
      return panelWrap(d.label, can ? '<form onsubmit="return false"><input type="hidden" id="pf-day" value="' + esc(d.label) + '">' +
        UI.field({ id: "pf-kind", type: "select", label: "Nguyện vọng cho ngày này", options: Object.keys(D.pref_kinds).map(function (x) { return { v: x, t: D.pref_kinds[x] }; }) }) +
        UI.field({ id: "pf-note", label: "Ghi chú", optional: true, placeholder: "vd. Đưa con đi tiêm" }) +
        '<div class="req-acts">' + UI.btn("Gửi nguyện vọng", "pf-send", { kind: "primary", icon: "send", data: { n: pref.mine.length } }) + "</div></form>" +
        '<p class="muted">Đã gửi ' + pref.mine.length + "/" + s.pref_limit + " nguyện vọng cho kỳ này. Gửi lại cùng một ngày thì nguyện vọng cũ được thay.</p>"
        : '<p class="muted">Ngày đã qua hoặc là hôm nay: không gửi nguyện vọng được.</p>', esc(P.info.label) + " chưa chốt");
    }
    var mates = c === "D" || c === "N" ? SC.calc.day(raw, i)[c].filter(function (x) { return x.code !== s.code; }).map(function (x) { return x.code; }) : [];
    var sub = parts[0];
    var body = '<p class="cell-big">' + SC.chip(c, "is-big") + "<span><strong>" + esc(c ? SC.label(c) : "Nghỉ") + "</strong>" + (c && D.time[c] ? "<br>" + esc(D.time[c]) : "") + "</span></p>" +
      V.kv([["Người cùng tua", mates.length ? esc(mates.join(", ")) : "–"], ["Đổi sau chốt", SC.calc.adjusted(raw, s.code, i) ? "có" : ""], ["CN bị gọi vào", SC.calc.called(raw, s.code, i) ? "có" : ""]]);
    if (d.iso <= D.today) body += '<p class="muted">Ngày đã qua hoặc là hôm nay, không gửi yêu cầu được.</p>';
    else if (sub === "nghi") body += '<h3 class="sub-h">Xin nghỉ ngày này</h3>' + V.leaveForm(s, d.iso);
    else if (sub === "doi") body += '<h3 class="sub-h">Đổi ca</h3>' + V.staffSwap(s, d.iso);
    else body += '<div class="req-acts"><a class="btn btn-primary" href="' + H({ sel: "nghi:" + i }) + '">' + icon("calendar-x", 16) + "<span>Xin nghỉ ngày này</span></a>" +
      (c === "D" || c === "N" ? '<a class="btn btn-secondary" href="' + H({ sel: "doi:" + i }) + '">' + icon("repeat", 16) + "<span>Đổi ca</span></a>"
        : '<button type="button" class="btn btn-secondary" disabled>' + icon("repeat", 16) + '<span>Đổi ca</span></button><span class="muted">Chỉ đổi được ca D hoặc N.</span>') + "</div>";
    return panelWrap(d.label, body, esc(P.info.label));
  }

  // ============================== Quản trị: dòng thời gian các lịch ==============================
  var AQ = "";   /* ô tìm khoa của quản trị: giữ trong bộ nhớ, không ghi vào địa chỉ */
  function renderAdmin(r) {
    var q = r.q, months = monthsSpan();
    q.q = AQ;
    var tools = [{ t: "Các khoa, bộ quy tắc", ic: "building-2", href: "#/them/khoa" }, { t: "Tài khoản", ic: "users", href: "#/them/tai-khoan-ql" }, { t: "Gán vai trò", ic: "user-cog", href: "#/them/vai-tro" },
      { t: "Sao lưu dữ liệu", ic: "database-backup", href: "#/them/sao-luu" }, { sep: 1 }, { t: "Tài khoản của tôi", ic: "key-round", href: "#/them/tai-khoan" }, { t: "Đăng xuất", ic: "log-out", act: "logout" }];
    var head = '<header class="hd"><div class="hd-l"><span class="brand">' + icon("calendar-days", 20) + '<span class="brand-t">Xếp lịch trực</span></span><span class="ctx is-static"><span class="ctx-k">Quản trị</span><span class="ctx-cd">Lịch của các khoa</span></span></div>' +
      '<div class="hd-c"><form class="find" onsubmit="return false"><label class="sr-only" for="uq">Tìm khoa</label>' + icon("search", 16) + '<input id="uq" placeholder="Tìm khoa" value="' + esc(q.q || "") + '"></form></div>' +
      '<div class="hd-r">' + moreMenu(tools) + "</div></header>";
    var t0 = months[0].start, t1 = months[months.length - 1].end, span = t1 - t0;
    function pos(iso) { var t = SC.date.parse(iso).getTime(); return Math.max(0, Math.min(100, (t - t0) / span * 100)); }
    var today = pos(D.today);
    var ks = SC.khoas().filter(function (k) { return !q.q || strip(k).indexOf(strip(q.q)) >= 0; });
    var body = '<div class="tl" role="table" aria-label="Kỳ lịch của các khoa theo thời gian"><div class="tl-head" role="row"><span role="columnheader">Lịch</span><span class="tl-axis" role="columnheader">' +
      months.map(function (m) { return '<span style="left:' + pos(m.iso) + "%;width:" + (pos(m.endIso) - pos(m.iso)) + '%">' + esc(m.label) + "</span>"; }).join("") + '</span><span role="columnheader">Tình trạng</span></div>' +
      ks.map(function (k) {
        return '<div class="tl-group" role="rowgroup"><p class="tl-k">' + esc(k) + "</p>" + SC.unitsOfKhoa(k).map(function (d) {
          var ps = SC.periodsOf(d.id), on = q.sel === "unit:" + d.id;
          return '<a class="tl-row' + (on ? " is-sel" : "") + '" role="row" href="' + H({ sel: "unit:" + d.id }) + '"' + (on ? ' aria-current="true"' : "") + '><span role="cell" class="tl-name">' + esc(d.cd_label) + "</span>" +
            '<span role="cell" class="tl-track"><i class="tl-today" style="left:' + today + '%" aria-hidden="true"></i>' +
            (ps.length ? ps.map(function (p) { return '<span class="tl-bar' + (p.locked ? " is-locked" : "") + '" style="left:' + pos(p.start) + "%;width:" + (pos(p.end) - pos(p.start)) + '%" title="' + esc(p.label + " " + p.range) + '">' + esc(p.label) + "</span>"; }).join("")
              : '<span class="tl-none">chưa có kỳ</span>') + "</span>" +
            '<span role="cell" class="tl-st">' + (d.rs_unconfirmed ? UI.pill(d.rs_template ? "Quy tắc mẫu" : "Quy tắc giả lập", "warn") : UI.pill("Quy tắc đã khảo sát", "ok")) +
            '<span class="tiny">' + d.xep + " xếp · " + d.xem + " xem" + (d.pending ? " · " + d.pending + " chờ duyệt" : "") + "</span></span></a>";
        }).join("") + "</div>";
      }).join("") + "</div>" + (ks.length ? "" : UI.empty("search", "Không có khoa nào khớp.", "Xóa ô tìm kiếm để xem tất cả."));
    var panel = "";
    if (q.sel && q.sel.indexOf("unit:") === 0) {
      var d = SC.dept(q.sel.slice(5));
      if (d) {
        var who = D.assigns.filter(function (a) { return a.dept === d.id; });
        panel = panelWrap(d.label, V.kv([["Bộ quy tắc", esc(d.rs_label)], ["Kỳ hiện tại", esc(V.periodText(d.cur))], ["Kỳ sau", esc(V.periodText(d.next))], ["Chờ duyệt", String(d.pending)]]) +
          (d.rs_diff.length ? '<details class="more"><summary>Khác Khoa Sản (' + d.rs_diff.length + ")</summary><ul>" + d.rs_diff.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details>" : "") +
          '<h3 class="sub-h">Ai có quyền (' + who.length + ")</h3>" + UI.table([{ k: "user", t: "Tài khoản" }, { k: "role", t: "Vai trò" }, { k: "staff", t: "Mã NV", render: function (a) { return esc(a.staff || "–"); } }], who, { caption: "Quyền ở " + d.label }) +
          '<h3 class="sub-h">Đổi bộ quy tắc</h3><div class="form-row">' + UI.field({ id: "cr-dept", type: "select", label: "Lịch", options: [{ v: d.id, t: d.label }], value: d.id }) +
          UI.field({ id: "cr-rs", type: "select", label: "Bộ quy tắc mới", options: D.rulesets.map(function (x) { return { v: x.id, t: x.label }; }), value: d.rs_id }) + "</div>" +
          '<div class="req-acts">' + UI.btn("Đổi bộ quy tắc", "dept-rs") + '<a class="btn btn-secondary" href="#/them/vai-tro">' + icon("user-cog", 16) + "<span>Gán vai trò</span></a></div>", "Lịch theo chức danh");
      }
    }
    var tool = r.path[0] === "them" ? toolSheet(r.path[1]) : "";
    document.title = "Quản trị · Xếp lịch trực";
    root.innerHTML = head + '<main id="main" class="stage' + (panel ? " has-panel" : "") + '" tabindex="-1"><div class="canvas">' + adminKpis() + body + "</div>" + panel + "</main>" + tool;
    after(r, null);
  }
  function monthsSpan() {
    var t = SC.date.today, out = [];
    var first = new Date(t.getFullYear(), t.getMonth() - 1, 1);
    for (var k = 0; k < 5; k++) {
      var s = new Date(first.getFullYear(), first.getMonth() + k, 1), e = new Date(first.getFullYear(), first.getMonth() + k + 1, 1);
      out.push({ start: s.getTime(), end: e.getTime(), iso: SC.date.iso(s), endIso: SC.date.iso(e), label: "Th " + (s.getMonth() + 1) + "/" + s.getFullYear() });
    }
    return out;
  }
  document.addEventListener("input", function (e) {
    if (e.target.id !== "uq") return;
    var v = e.target.value;
    AQ = v;
    SC.rerender();
    var i = document.getElementById("uq"); i.focus(); i.setSelectionRange(v.length, v.length);
  });

  // ============================== Định tuyến ==============================
  function render(r) {
    if (!SC.session) return renderLogin();
    if (!SC.session.admin && !SC.session.dept) return renderChooser();
    var role = SC.role();
    if (role === "ADMIN") renderAdmin(r);
    else if (role === D.XEP) renderSched(r);
    else renderStaff(r);
    window.SC_ROUTES = routesFor(role);
  }
  function routesFor(role) {
    if (role === "ADMIN") return ["#/lich", "#/lich?sel=unit:san", "#/lich?sel=unit:nhi", "#/them/khoa", "#/them/tai-khoan-ql", "#/them/vai-tro", "#/them/sao-luu", "#/them/tai-khoan"];
    var dp = dept();
    if (role === D.XEP) {
      if (!SC.isSan(dp)) return ["#/lich", "#/them/ky-lich", "#/them/nhan-su", "#/them/so-gio", "#/them/dieu-kien", "#/them/excel", "#/them/tai-khoan"];
      var cur = defaultPid(dp), dr = D.draft_id, ap = D.adjust.period.id, f = D.adjust.future[0].i, s0 = D.adjust.inpatient[0];
      var out = [];
      ["thang", "tuan", "ngay"].forEach(function (v) { ["ca", "nguoi"].forEach(function (l) { out.push("#/lich?p=" + cur + "&v=" + v + "&l=" + l); out.push("#/lich?p=" + dr + "&v=" + v + "&l=" + l); }); });
      out = out.concat(["#/lich?p=" + ap + "&sel=day:" + f, "#/lich?p=" + ap + "&sel=cell:" + s0 + ":" + f, "#/lich?p=" + ap + "&sel=person:" + s0, "#/lich?sel=yc",
        "#/lich?p=" + ap + "&sel=ghi:off:" + s0 + ":" + f, "#/lich?p=" + ap + "&sel=ghi:swap", "#/lich?p=" + ap + "&sel=ghi:cell", "#/lich?p=" + ap + "&sel=ghi:multi", "#/lich?p=" + ap + "&sel=ghi:cn", "#/lich?p=" + ap + "&sel=ghi:sk",
        "#/lich?p=" + dr + "&k=kt", "#/lich?p=" + dr + "&k=tk", "#/lich?p=" + ap + "&k=nk", "#/lich?p=" + dr + "&k=nv", "#/lich?p=" + ap + "&lop=yc,gio&l=nguoi&v=tuan",
        "#/them/ky-lich", "#/them/nhan-su", "#/them/so-gio", "#/them/dieu-kien", "#/them/excel", "#/them/tai-khoan"]);
      return out;
    }
    var s = sv(), list = ["#/lich", "#/lich?v=khoa", "#/them/yeu-cau", "#/them/nguyen-vong", "#/them/gio-phep", "#/them/ca-toi", "#/them/tai-khoan"];
    if (s && s.kpis) {
      var raw = SC.period(s.view_period).raw, fi = raw.days.map(function (d) { return d.iso > D.today; }).indexOf(true);
      list.push("#/lich?sel=day:" + fi, "#/lich?sel=nghi:" + fi, "#/lich?sel=doi:" + fi, "#/lich?p=" + D.draft_id + "&sel=day:5");
    }
    return list;
  }
  function renderError(e) {
    root.innerHTML = '<main id="main" class="lg" tabindex="-1"><div class="lg-box">' + UI.banner("err", esc(e.message) + " Chạy lại <code>html_redesign/_build/export_data.py</code> rồi tải lại trang.", "Không mở được bản xem thử") +
      '<p><a class="btn btn-secondary" href="?">Thử lại</a></p></div></main>';
  }
  SC.boot(render, renderError);
})();
