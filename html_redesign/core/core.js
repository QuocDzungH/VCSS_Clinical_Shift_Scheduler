/* Lõi chung tối thiểu cho 4 bản xem thử "Xếp lịch trực".
 *
 * Gồm: truy xuất dữ liệu (window.SC04, sinh từ code của app), đăng nhập giả lập, router hash,
 * hộp thoại, thông báo, gắn bảng lịch Excel của app, tab ARIA, trạng thái đang tải / lỗi,
 * và vài khối nội dung nhỏ (ô nhập, bảng, bảng trước/sau, người thay gợi ý, biểu đồ SVG).
 * Không có bố cục, điều hướng hay màu: mỗi bản tự sắp xếp và tạo kiểu trong thư mục của bản đó.
 *
 * Không lưu dữ liệu, không ghi file, không gọi máy chủ: nút ghi dữ liệu gọi SC.sim() để báo app thật sẽ làm gì.
 */
(function () {
  "use strict";

  var D = window.SC04 || null;
  var SC = (window.SC = { D: D });

  // ============================== Tiện ích ==============================
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  SC.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  // Câu chữ của app có **đậm** kiểu Markdown
  SC.md = function (s) { return SC.esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); };
  SC.icon = function (name, size, label) {
    var body = (window.SC_ICONS || {})[name] || "";
    size = size || 16;
    var a11y = label ? ' role="img" aria-label="' + SC.esc(label) + '"' : ' aria-hidden="true"';
    return '<svg class="ic ic-' + name + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false"' + a11y + ">" + body + "</svg>";
  };
  SC.signed = function (n) { return n == null ? "–" : (n > 0 ? "+" : "") + n + "h"; };  // như f"{x:+d}h" của app (0 → 0h)
  SC.uid = (function () { var n = 0; return function (p) { n += 1; return (p || "u") + n; }; })();
  SC.pad = function (n) { return (n < 10 ? "0" : "") + n; };
  SC.hhmm = function (d) { return SC.pad(d.getHours()) + ":" + SC.pad(d.getMinutes()); };
  SC.by = function (list, key) { var o = {}; (list || []).forEach(function (x) { o[x[key]] = x; }); return o; };
  SC.count = function (list, fn) { return (list || []).filter(fn).length; };
  SC.qs = function (sel, root) { return (root || document).querySelector(sel); };
  SC.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ============================== Mã ca: màu, nhãn ==============================
  SC.shiftBg = function (code) {
    if (!code) return "";
    return (D && D.shift_bg[code]) || (D && D.other_bg) || "#E7E6E6";
  };
  SC.label = function (code) { return code ? (D.label[code] || code) : "Nghỉ"; };
  SC.time = function (code) { return code ? (D.time[code] || D.label[code] || "") : ""; };
  /* Ô mã ca dùng chung màu của app (ui.SHIFT_BG). Mỗi bản tự tạo kiểu .shift */
  SC.chip = function (code, extra) {
    if (!code) return '<span class="shift is-off' + (extra ? " " + extra : "") + '" title="Nghỉ">nghỉ</span>';
    return '<span class="shift' + (extra ? " " + extra : "") + '" data-code="' + SC.esc(code) + '" style="--shift:' +
      SC.shiftBg(code) + '" title="' + SC.esc(SC.label(code)) + '">' + SC.esc(code) + "</span>";
  };
  SC.LEGEND = ["D", "N", "AD", "CN", "P", "NB", "1/2", "16"];

  // ============================== Dữ liệu ==============================
  SC.account = function (u) { u = String(u || "").trim().toLowerCase(); return D.accounts.filter(function (a) { return a.user === u; })[0] || null; };
  SC.dept = function (id) { return D.depts.filter(function (d) { return d.id === id; })[0] || null; };
  var CD_ORDER = ["DD", "BS", "DS"];
  SC.unitsOfKhoa = function (khoa) {
    return D.depts.filter(function (d) { return d.khoa === khoa; })
      .sort(function (a, b) { return CD_ORDER.indexOf(a.cd) - CD_ORDER.indexOf(b.cd); });
  };
  SC.khoas = function () {
    var seen = [];
    D.depts.forEach(function (d) { if (seen.indexOf(d.khoa) < 0) seen.push(d.khoa); });
    return seen;
  };
  // như dm.assignments(u): ORDER BY role DESC, dept
  SC.assignsOf = function (u) {
    return D.assigns.filter(function (a) { return a.user === u; })
      .sort(function (a, b) { return a.role === b.role ? (a.dept < b.dept ? -1 : 1) : (a.role < b.role ? 1 : -1); });
  };
  SC.assign = function (u, dept) { return D.assigns.filter(function (a) { return a.user === u && a.dept === dept; })[0] || null; };
  SC.roleOf = function (u, dept) { var a = SC.assign(u, dept); return a ? a.role : null; };
  SC.periodsOf = function (dept) { return dept === D.dept ? D.periods.slice() : []; };
  SC.lockedOf = function (dept) {
    return SC.periodsOf(dept).filter(function (p) { return p.locked; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  };
  SC.period = function (pid) { return D.P[pid] || null; };
  SC.draftOf = function (dept) { return dept === D.dept && D.draft_id ? D.P[D.draft_id] : null; };
  SC.rules = function (dept) { return D.dept_rules[dept] || null; };
  SC.staffView = function (u, dept) { return D.staff_views[u + "|" + dept] || null; };
  SC.duty = function (dept) { return D.duty[dept] || null; };
  SC.isSan = function (dept) { return dept === D.dept; };
  /* Khoa người dùng có vai trò, sắp như page_choose: khoa xếp lịch trước, rồi khoa có kỳ, rồi theo tên */
  SC.khoaOf = function (u) {
    var asg = SC.assignsOf(u), mine = {};
    asg.forEach(function (a) { mine[a.dept] = a; });
    var names = [];
    asg.forEach(function (a) { var k = SC.dept(a.dept).khoa; if (names.indexOf(k) < 0) names.push(k); });
    function xepIn(k) { return SC.unitsOfKhoa(k).filter(function (d) { return mine[d.id] && mine[d.id].role === D.XEP; }); }
    names.sort(function (a, b) {
      var ka = [!xepIn(a).length, !SC.unitsOfKhoa(a).some(function (d) { return d.n_periods; }), a.toLowerCase()];
      var kb = [!xepIn(b).length, !SC.unitsOfKhoa(b).some(function (d) { return d.n_periods; }), b.toLowerCase()];
      for (var i = 0; i < 3; i++) { if (ka[i] < kb[i]) return -1; if (ka[i] > kb[i]) return 1; }
      return 0;
    });
    return names.map(function (k) {
      var wait = 0;
      xepIn(k).forEach(function (d) { if (d.n_periods) wait += d.wait_swaps + d.wait_leaves; });
      return { khoa: k, units: SC.unitsOfKhoa(k).map(function (d) { return { dept: d, mine: mine[d.id] || null }; }), wait: wait,
        xep: xepIn(k).length };
    });
  };

  // ============================== Tính nhanh từ dữ liệu thô (không thay app tính lỗi) ==============================
  SC.calc = {
    row: function (raw, code) { return raw.rows.filter(function (r) { return r.code === code; })[0] || null; },
    called: function (raw, code, i) { return raw.called.indexOf(code + "|" + i) >= 0; },
    adjusted: function (raw, code, i) { return raw.adjusted.indexOf(code + "|" + i) >= 0; },
    /* Người theo mã ca ngày i. Đếm như ui.roster_html: người CN bị gọi vào làm N vẫn tính là CN, không tính vào tua N */
    day: function (raw, i) {
      var out = { D: [], N: [], CN: [], AD: [], leave: [], other: [], off: [] };
      raw.rows.forEach(function (r) {
        var c = r.cells[i];
        var called = SC.calc.called(raw, r.code, i);
        var item = { code: r.code, lead: r.lead, tier: r.tier, kind: r.kind, c: c, called: called, block: r.block };
        if (!c) { if (r.kind === "noi_tru") out.off.push(item); return; }
        if (called) { out.CN.push(item); return; }
        if (c === "D" || c === "N" || c === "CN" || c === "AD") out[c].push(item);
        else if (D.leave_codes.indexOf(c) >= 0) out.leave.push(item);
        else out.other.push(item);
      });
      return out;
    },
    cover: function (raw, i) {
      var pool = raw.pool, d = raw.days[i], res = {};
      ["D", "N", "CN"].forEach(function (c) {
        var have = 0;
        raw.rows.forEach(function (r) {
          if (pool.indexOf(r.code) < 0) return;
          var called = SC.calc.called(raw, r.code, i);
          if (c === "CN" ? (r.cells[i] === "CN" || called) : (r.cells[i] === c && !(c === "N" && called))) have += 1;
        });
        res[c] = { have: have, need: d.need[c], low: have < d.need[c] };
      });
      return res;
    },
    hours: function (raw, cells) {
      return cells.reduce(function (s, c) { return s + (raw.code_hours[c] || 0); }, 0);
    },
    /* Đổi ca: A đưa ca ngày ia cho B; B có thể trả lại ca ngày ib (như dm.swap_changes). */
    swap: function (raw, a, ia, b, ib) {
      var ra = SC.calc.row(raw, a), rb = SC.calc.row(raw, b);
      var ch = [{ staff: a, i: ia, before: ra.cells[ia], after: "" }, { staff: b, i: ia, before: rb.cells[ia], after: ra.cells[ia] }];
      if (ib != null) {
        ch.push({ staff: b, i: ib, before: rb.cells[ib], after: "" });
        ch.push({ staff: a, i: ib, before: ra.cells[ib], after: rb.cells[ib] });
      }
      ch.forEach(function (c) { c.date = raw.days[c.i].label; });
      return ch;
    },
    hoursAfter: function (raw, code, changes) {
      var r = SC.calc.row(raw, code), h = r.hours;
      changes.forEach(function (c) { if (c.staff === code) h += (raw.code_hours[c.after] || 0) - (raw.code_hours[c.before] || 0); });
      return h;
    },
  };

  // ============================== Đăng nhập, phiên (giả lập trong bộ nhớ) ==============================
  var fails = {}, lockAt = {};
  SC.login = function (u, p) {
    var bad = "Sai tên đăng nhập hoặc mật khẩu. Kiểm tra lại. Sai " + D.max_fails + " lần, tài khoản bị khóa " + D.lock_minutes + " phút.";
    var name = String(u || "").trim().toLowerCase();
    var a = SC.account(name);
    if (!name || !a) return { err: bad };
    if (!a.active) return { err: "Tài khoản đang tắt. Nhờ quản trị bật lại." };
    if (a.locked) return { err: "Tài khoản đang bị khóa. Nhờ quản trị mở khóa." };
    if (lockAt[a.user]) {
      var left = Math.ceil((lockAt[a.user] + D.lock_minutes * 60000 - Date.now()) / 60000);
      if (left > 0) return { err: "Tài khoản đang bị khóa vì nhập sai mật khẩu nhiều lần. Thử lại sau " + left + " phút, hoặc nhờ quản trị mở khóa.", locked: true };
      delete lockAt[a.user]; fails[a.user] = 0;
    }
    if (p !== D.demo_password) {
      var f = (fails[a.user] || 0) + 1;
      fails[a.user] = f;
      if (f >= D.max_fails) {
        lockAt[a.user] = Date.now();
        return { err: "Sai mật khẩu " + D.max_fails + " lần, tài khoản đã bị khóa " + D.lock_minutes + " phút. Thử lại sau, hoặc nhờ quản trị mở khóa.", locked: true };
      }
      return { err: "Sai tên đăng nhập hoặc mật khẩu. Còn " + (D.max_fails - f) + " lần thử trước khi tài khoản bị khóa." };
    }
    fails[a.user] = 0;
    return { acc: a };
  };
  SC.session = null;
  /* như start_session của app: chỉ một lịch thì vào thẳng lịch đó */
  SC.start = function (acc, dept) {
    var s = { user: acc.user, display: acc.display, admin: acc.admin, dept: null,
      expires: new Date(Date.now() + D.session_hours * 3600 * 1000) };
    if (!acc.admin) {
      var asg = SC.assignsOf(acc.user);
      if (dept && asg.some(function (a) { return a.dept === dept; })) s.dept = dept;
      else if (asg.length === 1) s.dept = asg[0].dept;
    }
    SC.session = s;
    SC.syncUrl();
    return s;
  };
  SC.setDept = function (dept) { if (SC.session) { SC.session.dept = dept; SC.syncUrl(); } };
  SC.logout = function () { SC.session = null; SC.syncUrl(); };
  SC.role = function () {
    var s = SC.session;
    if (!s) return null;
    if (s.admin) return "ADMIN";
    return s.dept ? SC.roleOf(s.user, s.dept) : null;
  };
  SC.me = function () { var s = SC.session; return s && s.dept ? SC.assign(s.user, s.dept) : null; };
  SC.expiresText = function () { return SC.session ? SC.hhmm(SC.session.expires) : ""; };
  SC.pending = function (dept) {
    var d = SC.dept(dept);
    return d ? { swaps: d.wait_swaps, leaves: d.n_leave, adj: d.n_adj, total: d.n_adj + d.n_leave } : { swaps: 0, leaves: 0, adj: 0, total: 0 };
  };

  // ---------- Tham số trên địa chỉ: ?as=<tài khoản>&d=<lịch>  (vào thẳng một màn) ----------
  function readParams() {
    var q = new URLSearchParams(location.search);
    var h = location.hash.indexOf("?") >= 0 ? new URLSearchParams(location.hash.split("?")[1]) : new URLSearchParams("");
    function get(k) { return q.get(k) || h.get(k); }
    return { as: get("as"), d: get("d"), loi: get("loi") };
  }
  SC.params = readParams();
  SC.syncUrl = function () {
    // Giữ tài khoản và lịch trên địa chỉ để tải lại trang vẫn vào đúng chỗ (thay cookie của app). Không lưu gì vào máy.
    try {
      var q = new URLSearchParams(location.search);
      if (SC.session) { q.set("as", SC.session.user); if (SC.session.dept) q.set("d", SC.session.dept); else q.delete("d"); }
      else { q.delete("as"); q.delete("d"); }
      var s = q.toString();
      history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
    } catch (e) { /* file:// có thể chặn replaceState: bỏ qua */ }
  };
  SC.autoLogin = function () {
    var p = SC.params;
    if (!p.as || !D) return false;
    var u = p.as.toLowerCase();
    var a = SC.account(u) || SC.account(u + ".demo");
    if (!a || !a.active || a.locked) return false;
    SC.start(a, p.d);
    return true;
  };

  // ============================== Router hash ==============================
  SC.route = function () {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("?");
    var path = parts[0] ? parts[0].split("/").map(decodeURIComponent) : [];
    var q = {};
    new URLSearchParams(parts[1] || "").forEach(function (v, k) { q[k] = v; });
    return { path: path, q: q, raw: h };
  };
  SC.go = function (hash) {
    if (hash.charAt(0) !== "#") hash = "#/" + hash;
    if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = hash;
  };
  SC.onRoute = function (fn) { window.addEventListener("hashchange", fn); };

  // ============================== Hộp thoại ==============================
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  var openDialogs = [];
  /* opts: {title, html, actions:[{label, kind:'primary'|'danger'|'', id, keep, onClick(dlg)}], wide, onOpen(dlg), sheet} */
  SC.dialog = function (opts) {
    var prev = document.activeElement;
    var id = SC.uid("dlg");
    var wrap = document.createElement("div");
    wrap.className = "sc-dlg-backdrop" + (opts.sheet ? " is-sheet" : "");
    var acts = (opts.actions || [{ label: "Đóng", kind: "" }]).map(function (a, k) {
      return '<button type="button" class="btn ' + (a.kind ? "btn-" + a.kind : "btn-secondary") + '" data-k="' + k + '"' +
        (a.id ? ' id="' + a.id + '"' : "") + (a.disabled ? " disabled" : "") + ">" + (a.icon ? SC.icon(a.icon, 16) : "") + "<span>" + SC.esc(a.label) + "</span></button>";
    }).join("");
    wrap.innerHTML = '<div class="sc-dlg' + (opts.wide ? " is-wide" : "") + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t">' +
      '<div class="sc-dlg-head"><h2 id="' + id + '-t">' + SC.esc(opts.title) + '</h2>' +
      '<button type="button" class="sc-dlg-x" aria-label="Đóng hộp thoại">' + SC.icon("x", 20) + "</button></div>" +
      '<div class="sc-dlg-body">' + (opts.html || "") + "</div>" +
      '<div class="sc-dlg-foot">' + acts + "</div></div>";
    document.body.appendChild(wrap);
    var app = document.getElementById("app");
    if (app && !openDialogs.length) app.setAttribute("inert", "");
    document.body.classList.add("has-dlg");
    var box = wrap.firstChild;
    var dlg = {
      el: box, body: box.querySelector(".sc-dlg-body"),
      close: function () {
        if (!wrap.parentNode) return;
        wrap.parentNode.removeChild(wrap);
        openDialogs.splice(openDialogs.indexOf(dlg), 1);
        if (!openDialogs.length) {
          document.body.classList.remove("has-dlg");
          if (app) app.removeAttribute("inert");
        }
        if (prev && prev.isConnected && prev.focus) prev.focus();
        else { var m = document.querySelector("main,[role=main]"); if (m) { m.setAttribute("tabindex", "-1"); m.focus(); } }
        if (opts.onClose) opts.onClose();
      },
      button: function (k) { return box.querySelector('.sc-dlg-foot [data-k="' + k + '"]'); },
    };
    openDialogs.push(dlg);
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap && !opts.modal) dlg.close(); });
    box.querySelector(".sc-dlg-x").addEventListener("click", dlg.close);
    box.querySelector(".sc-dlg-foot").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-k]");
      if (!b) return;
      var a = (opts.actions || [{}])[+b.getAttribute("data-k")];
      var keep = a && a.onClick ? a.onClick(dlg) === false : false;
      if (!keep) dlg.close();
    });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); dlg.close(); return; }
      if (e.key !== "Tab") return;
      var f = SC.qsa(FOCUSABLE, box).filter(function (x) { return x.offsetParent !== null || x === document.activeElement; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    if (opts.onOpen) opts.onOpen(dlg);
    var auto = box.querySelector("[autofocus]") || SC.qsa(FOCUSABLE, dlg.body)[0] || box.querySelector(".sc-dlg-foot button");
    setTimeout(function () { if (auto) auto.focus(); }, 0);
    return dlg;
  };

  // ============================== Thông báo ==============================
  function toastHost() {
    var h = document.getElementById("sc-toasts");
    if (!h) {
      h = document.createElement("div");
      h.id = "sc-toasts";
      h.className = "sc-toasts";
      h.setAttribute("role", "status");
      h.setAttribute("aria-live", "polite");
      document.body.appendChild(h);
    }
    return h;
  }
  var TOAST_ICON = { ok: "circle-check", info: "info", warn: "triangle-alert", err: "circle-alert" };
  SC.toast = function (title, kind, body) {
    kind = kind || "ok";
    var t = document.createElement("div");
    t.className = "sc-toast is-" + kind;
    t.innerHTML = SC.icon(TOAST_ICON[kind] || "info", 20) + '<div class="sc-toast-txt"><strong>' + SC.esc(title) + "</strong>" +
      (body ? "<span>" + SC.esc(body) + "</span>" : "") + '</div><button type="button" class="sc-toast-x" aria-label="Đóng thông báo">' +
      SC.icon("x", 16) + "</button>";
    toastHost().appendChild(t);
    var timer = setTimeout(close, body ? 6500 : 4500);
    function close() { clearTimeout(timer); if (t.parentNode) t.parentNode.removeChild(t); }
    t.querySelector(".sc-toast-x").addEventListener("click", close);
    t.addEventListener("mouseenter", function () { clearTimeout(timer); });
    t.addEventListener("mouseleave", function () { timer = setTimeout(close, 2500); });
    return t;
  };
  /* Nút ghi dữ liệu: báo kết quả như app, nói rõ bản xem thử không lưu và app thật sẽ làm gì */
  SC.sim = function (done, whatRealAppDoes) {
    return SC.toast(done + " (bản xem thử)", "info", "Chưa lưu gì. App thật sẽ " + whatRealAppDoes);
  };
  SC.download = function (fileName, what) {
    return SC.toast("Tải " + fileName + " (bản xem thử)", "info", "Không tạo file. App thật sẽ " + (what || "tạo file này từ dữ liệu của kỳ và tải về máy."));
  };

  // ============================== Bảng lịch Excel của app ==============================
  var mounted = [];
  SC.grid = {
    /* Gắn bảng y nguyên app/grid/roster_grid.js. onEdits(n): số ô đã sửa so với lịch đang mở */
    mount: function (host, payload, onEdits) {
      host.innerHTML = "";
      var cleanup = window.SC04_MOUNT_GRID({
        data: payload, parentElement: host,
        setStateValue: function (k, v) { if (k === "edits" && onEdits) onEdits(SC.grid.countEdits(v)); },
      });
      mounted.push({ host: host, cleanup: cleanup });
      if (onEdits) setTimeout(function () { onEdits(SC.grid.dirty(host)); }, 0);
      return host.__sc04RosterApp || null;
    },
    countEdits: function (v) { return v ? Object.keys(v.cells || {}).length + Object.keys(v.fills || {}).length : 0; },
    dirty: function (host) { var app = host && host.__sc04RosterApp; return app ? SC.grid.countEdits(app.diff()) : 0; },
    /* Bỏ phần đang sửa (như nút "Bỏ … ô chưa lưu") */
    reset: function (docId) { var st = globalThis.__sc04RosterStore; if (st) st.delete(docId); },
    /* Gỡ bảng khi màn bị vẽ lại, để bảng tự dọn sự kiện của nó */
    unmountAll: function () {
      mounted.splice(0).forEach(function (m) { if (typeof m.cleanup === "function") m.cleanup(); });
    },
    /* Chọn một ô (dòng r, ngày c) để người dùng gõ mã ngay */
    focusCell: function (host, r, c) {
      var td = host.querySelector('td.c[data-r="' + r + '"][data-c="' + c + '"]');
      if (!td) return false;
      td.scrollIntoView({ block: "nearest", inline: "center" });
      td.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
      window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
      var sc = host.querySelector(".rg-scroll");
      if (sc) sc.focus({ preventScroll: true });
      return true;
    },
  };

  // ============================== Tab ARIA ==============================
  /* Đánh dấu: <div role="tablist"><button role="tab" aria-controls="p1" aria-selected="true">…</button></div><div role="tabpanel" id="p1">… */
  SC.tabs = function (root, onSelect) {
    SC.qsa('[role="tablist"]', root).forEach(function (list) {
      if (list.__scTabs) return;
      list.__scTabs = true;
      var tabs = SC.qsa('[role="tab"]', list);
      function select(t, focus) {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute("aria-selected", on ? "true" : "false");
          x.tabIndex = on ? 0 : -1;
          var p = document.getElementById(x.getAttribute("aria-controls"));
          if (p) p.hidden = !on;
        });
        if (focus) t.focus();
        if (onSelect) onSelect(t);
      }
      tabs.forEach(function (t) {
        t.tabIndex = t.getAttribute("aria-selected") === "true" ? 0 : -1;
        t.addEventListener("click", function () { select(t, false); });
        t.addEventListener("keydown", function (e) {
          var i = tabs.indexOf(t), n = tabs.length, j = null;
          var horiz = list.getAttribute("aria-orientation") !== "vertical";
          if (e.key === (horiz ? "ArrowRight" : "ArrowDown")) j = (i + 1) % n;
          else if (e.key === (horiz ? "ArrowLeft" : "ArrowUp")) j = (i - 1 + n) % n;
          else if (e.key === "Home") j = 0;
          else if (e.key === "End") j = n - 1;
          if (j !== null) { e.preventDefault(); select(tabs[j], true); }
        });
      });
    });
  };
  SC.tabsHtml = function (id, items, active) {
    /* items: [{key, label, count, icon}] → html tablist; panel ids: id-key */
    return '<div class="tabs" role="tablist" aria-label="' + SC.esc(id) + '">' + items.map(function (t) {
      var on = t.key === active;
      return '<button type="button" role="tab" id="' + id + "-t-" + t.key + '" aria-controls="' + id + "-" + t.key + '" aria-selected="' +
        (on ? "true" : "false") + '" data-tab="' + t.key + '">' + (t.icon ? SC.icon(t.icon, 16) : "") + "<span>" + SC.esc(t.label) + "</span>" +
        (t.count != null ? '<span class="tab-n">' + t.count + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  };
  SC.panelHtml = function (id, key, active, html) {
    return '<div role="tabpanel" id="' + id + "-" + key + '" aria-labelledby="' + id + "-t-" + key + '"' + (key === active ? "" : " hidden") +
      ' tabindex="0">' + html + "</div>";
  };

  // ============================== Đang tải, lỗi ==============================
  /* Trạng thái đang tải giả lập: khung xương + aria-busy, rồi gọi render */
  SC.loading = function (host, text, ms, render) {
    host.setAttribute("aria-busy", "true");
    host.innerHTML = '<div class="sc-loading" role="status">' + SC.icon("hourglass", 20) + "<span>" + SC.esc(text || "Đang tải…") +
      '</span></div><div class="sc-skel"><i></i><i></i><i></i></div>';
    setTimeout(function () { host.removeAttribute("aria-busy"); render(); }, ms == null ? 450 : ms);
  };
  SC.failed = function () { return !D || SC.params.loi === "1"; };

  // ============================== Khối nội dung nhỏ (markup ngữ nghĩa, mỗi bản tự tạo kiểu) ==============================
  var UI = (SC.ui = {});
  UI.pill = function (text, kind, icon) {
    var ic = icon || { ok: "circle-check", err: "circle-alert", warn: "triangle-alert", info: "info", wait: "hourglass", draft: "circle-dashed", late: "clock", lock: "lock" }[kind];
    return '<span class="pill is-' + (kind || "draft") + '">' + (ic ? SC.icon(ic, 14) : "") + "<span>" + SC.esc(text) + "</span></span>";
  };
  UI.periodPill = function (p) { return p.locked ? UI.pill("Đã chốt", "ok", "lock") : UI.pill("Nháp", "draft", "square-pen"); };
  UI.assume = function () { return '<span class="assume" title="Quy tắc hoặc con số này nhóm tự đặt, khoa chưa xác nhận.">giả định</span>'; };
  UI.banner = function (kind, html, title) {
    var ic = { ok: "circle-check", err: "circle-alert", warn: "triangle-alert", info: "info" }[kind] || "info";
    return '<div class="banner is-' + kind + '" role="' + (kind === "err" ? "alert" : "note") + '">' + SC.icon(ic, 20) + "<div>" +
      (title ? "<strong>" + SC.esc(title) + "</strong>" : "") + "<div>" + html + "</div></div></div>";
  };
  UI.empty = function (icon, title, text, action) {
    return '<div class="empty">' + SC.icon(icon || "inbox", 20) + "<div><strong>" + SC.esc(title) + "</strong>" +
      (text ? "<p>" + SC.esc(text) + "</p>" : "") + (action || "") + "</div></div>";
  };
  UI.btn = function (label, act, o) {
    o = o || {};
    return '<button type="button" class="btn ' + (o.kind ? "btn-" + o.kind : "btn-secondary") + (o.cls ? " " + o.cls : "") + '"' +
      (act ? ' data-act="' + act + '"' : "") + (o.data ? Object.keys(o.data).map(function (k) { return " data-" + k + '="' + SC.esc(o.data[k]) + '"'; }).join("") : "") +
      (o.disabled ? " disabled" : "") + (o.title ? ' title="' + SC.esc(o.title) + '"' : "") + (o.aria ? ' aria-label="' + SC.esc(o.aria) + '"' : "") + ">" +
      (o.icon ? SC.icon(o.icon, o.size || 16) : "") + (label ? "<span>" + SC.esc(label) + "</span>" : "") +
      (o.count != null ? '<span class="btn-n">' + o.count + "</span>" : "") + "</button>";
  };
  /* Ô nhập có nhãn thật, gợi ý và chỗ báo lỗi ngay cạnh ô */
  UI.field = function (o) {
    var id = o.id || SC.uid("f");
    var hint = o.hint ? '<p class="fld-hint" id="' + id + '-h">' + o.hint + "</p>" : "";
    var err = '<p class="fld-err" id="' + id + '-e" hidden></p>';
    var desc = ' aria-describedby="' + (o.hint ? id + "-h " : "") + id + '-e"';
    var ctl;
    var req = o.required ? " required" : "";
    if (o.type === "select") {
      ctl = '<select id="' + id + '" name="' + (o.name || id) + '"' + desc + req + (o.disabled ? " disabled" : "") + ">" + (o.options || []).map(function (op) {
        var v = typeof op === "object" ? op.v : op, t = typeof op === "object" ? op.t : op;
        return '<option value="' + SC.esc(v) + '"' + (String(v) === String(o.value) ? " selected" : "") + (op.disabled ? " disabled" : "") + ">" + SC.esc(t) + "</option>";
      }).join("") + "</select>";
    } else if (o.type === "textarea") {
      ctl = '<textarea id="' + id + '" name="' + (o.name || id) + '" rows="' + (o.rows || 3) + '"' + desc + req + (o.placeholder ? ' placeholder="' + SC.esc(o.placeholder) + '"' : "") + ">" + SC.esc(o.value || "") + "</textarea>";
    } else if (o.type === "checkbox" || o.type === "switch") {
      return '<div class="fld fld-check"><label for="' + id + '"><input type="checkbox" id="' + id + '" name="' + (o.name || id) + '"' +
        (o.type === "switch" ? ' role="switch"' : "") + (o.value ? " checked" : "") + (o.disabled ? " disabled" : "") + desc + ">" +
        "<span>" + o.label + "</span></label>" + hint + err + "</div>";
    } else if (o.type === "radios") {
      return '<fieldset class="fld fld-radios" id="' + id + '"><legend>' + o.label + "</legend>" + (o.options || []).map(function (op, k) {
        var v = typeof op === "object" ? op.v : op, t = typeof op === "object" ? op.t : op;
        return '<label><input type="radio" name="' + (o.name || id) + '" value="' + SC.esc(v) + '"' + (String(v) === String(o.value) || (o.value == null && k === 0) ? " checked" : "") + ">" +
          "<span>" + t + "</span></label>";
      }).join("") + "</fieldset>" + hint;
    } else if (o.type === "file") {
      ctl = '<input type="file" id="' + id + '" name="' + (o.name || id) + '" accept="' + (o.accept || "") + '"' + desc + ">";
    } else {
      ctl = '<input type="' + (o.type || "text") + '" id="' + id + '" name="' + (o.name || id) + '"' + desc + req +
        (o.value != null ? ' value="' + SC.esc(o.value) + '"' : "") + (o.placeholder ? ' placeholder="' + SC.esc(o.placeholder) + '"' : "") +
        (o.min != null ? ' min="' + o.min + '"' : "") + (o.max != null ? ' max="' + o.max + '"' : "") + (o.step != null ? ' step="' + o.step + '"' : "") +
        (o.autocomplete ? ' autocomplete="' + o.autocomplete + '"' : "") + (o.inputmode ? ' inputmode="' + o.inputmode + '"' : "") + ">";
    }
    return '<div class="fld"><label for="' + id + '">' + o.label + (o.optional ? ' <span class="fld-opt">(không bắt buộc)</span>' : "") + "</label>" + ctl + hint + err + "</div>";
  };
  UI.setError = function (input, msg) {
    var el = typeof input === "string" ? document.getElementById(input) : input;
    if (!el) return;
    var e = document.getElementById(el.id + "-e");
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    if (e) { e.hidden = !msg; e.innerHTML = msg ? SC.icon("circle-alert", 14) + "<span>" + SC.esc(msg) + "</span>" : ""; }
    if (msg) el.focus();
  };
  UI.val = function (id) { var el = document.getElementById(id); return el ? (el.type === "checkbox" ? el.checked : el.value) : null; };

  /* Bảng có vùng cuộn ngang riêng. cols: [{k, t, num, render(r)}] */
  UI.table = function (cols, rows, o) {
    o = o || {};
    if (!rows.length) return o.empty || UI.empty("inbox", "Chưa có dữ liệu", "");
    var head = cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : "") + ">" + SC.esc(c.t) + "</th>"; }).join("");
    var body = rows.map(function (r, idx) {
      return "<tr" + (o.rowAttr ? " " + o.rowAttr(r, idx) : "") + ">" + cols.map(function (c, j) {
        var v = c.render ? c.render(r, idx) : SC.esc(r[c.k] == null ? "" : r[c.k]);
        return (j === 0 && o.rowHeader ? '<th scope="row"' : "<td") + (c.num ? ' class="num"' : "") + ">" + v + (j === 0 && o.rowHeader ? "</th>" : "</td>");
      }).join("") + "</tr>";
    }).join("");
    return '<div class="tbl-wrap" role="region" tabindex="0" aria-label="' + SC.esc(o.caption || "Bảng") + '"><table class="tbl' + (o.cls ? " " + o.cls : "") + '">' +
      (o.caption ? '<caption class="sr-only">' + SC.esc(o.caption) + "</caption>" : "") + "<thead><tr>" + head + "</tr></thead><tbody>" + body + "</tbody></table></div>";
  };
  /* Bảng trước / sau của một thay đổi (như ui.diff_table) */
  UI.diff = function (changes, caption) {
    return UI.table([
      { k: "staff", t: "Mã NV" }, { k: "date", t: "Ngày" },
      { k: "before", t: "Trước", render: function (r) { return SC.chip(r.before); } },
      { k: "after", t: "Sau", render: function (r) { return SC.chip(r.after) + (r.newerr ? ' <span class="newerr">' + SC.icon("circle-alert", 14) + "lỗi mới</span>" : ""); } },
    ], changes, { caption: caption || "Xem trước thay đổi", cls: "tbl-diff", rowAttr: function (r) { return r.newerr ? 'class="is-newerr"' : ""; } });
  };
  /* Người thay máy gợi ý (dm.candidates đã xếp người phù hợp nhất lên đầu) */
  UI.cands = function (cands, name, selected) {
    if (!cands.length) return UI.banner("err", "Không còn ai rảnh để thay ca này. Đổi ca của người khác bằng mục “Đổi trực”.");
    return '<fieldset class="cands"><legend class="sr-only">Chọn người thay</legend>' + cands.map(function (c, k) {
      var on = selected ? selected === c.staff : k === 0;
      return '<label class="cand' + (c.nerr ? " has-err" : "") + '"><input type="radio" name="' + name + '" value="' + SC.esc(c.staff) + '"' + (on ? " checked" : "") + ">" +
        '<span class="cand-code">' + SC.esc(c.staff) + "</span>" +
        '<span class="cand-meta">' + (c.tier ? "cọc " + c.tier : "dự phòng") + "</span>" +
        '<span class="cand-check">' + (c.nerr ? SC.icon("circle-alert", 14) + c.nerr + " lỗi mới" : SC.icon("circle-check", 14) + "không lỗi") + "</span>" +
        '<span class="cand-h num">' + c.hours + "h sau khi nhận</span>" +
        (c.notes.length ? '<span class="cand-note">' + SC.esc(c.notes.join(", ")) + "</span>" : "") +
        (k === 0 ? '<span class="cand-best">máy gợi ý</span>' : "") + "</label>";
    }).join("") + "</fieldset>";
  };
  /* Hộp xác nhận khi thay đổi tạo lỗi quy tắc bắt buộc mới (như ui.confirm_box) */
  UI.newErrs = function (errs, id, what) {
    if (!errs || !errs.length) return UI.banner("ok", "Không có lỗi quy tắc bắt buộc mới.");
    return '<div class="banner is-err" role="alert">' + SC.icon("circle-alert", 20) + "<div><strong>Thay đổi này tạo " + errs.length +
      " lỗi quy tắc bắt buộc mới</strong><ul>" + errs.slice(0, 6).map(function (m) { return "<li>" + SC.md(m) + "</li>"; }).join("") + "</ul>" +
      UI.field({ id: id, type: "checkbox", label: what || "Tôi đã xem lỗi trên và vẫn muốn áp dụng. Lý do sẽ ghi vào nhật ký sửa." }) + "</div></div>";
  };
  /* 4 chỉ số (như views.render_metrics) */
  UI.metrics = function (m) {
    var hrs = m.hmin == null ? "–" : m.hmin + "–" + m.hmax + "h";
    var hoursOk = m.hmin != null && m.hmin >= m.lo && m.hmax <= m.hi;
    return '<dl class="metrics">' +
      '<div class="metric ' + (m.ok === m.total ? "is-ok" : "is-err") + '"><dt>Quy tắc bắt buộc đạt</dt><dd>' + m.ok + "/" + m.total + "</dd><dd class=\"sub\">kiểm tra lại mỗi khi sửa bảng</dd></div>" +
      '<div class="metric ' + (m.warns ? "is-warn" : "is-ok") + '"><dt>Cảnh báo</dt><dd>' + m.warns + "</dd><dd class=\"sub\">quy tắc nên có</dd></div>" +
      '<div class="metric ' + (hoursOk ? "is-ok" : "is-warn") + '"><dt>Tổng giờ nội trú</dt><dd>' + hrs + '</dd><dd class="sub">cho phép ' + m.lo + "–" + m.hi + "h</dd></div>" +
      '<div class="metric"><dt>Máy xếp lần gần nhất</dt><dd>' + (m.solve != null ? String(m.solve).replace(".", ",") + " giây" : "chưa xếp") + "</dd><dd class=\"sub\">giới hạn 20 giây</dd></div></dl>";
  };
  var STATE = { ok: ["circle-check", "Đạt"], bad: ["circle-alert", ""], warn: ["triangle-alert", ""], off: ["circle-dashed", ""] };
  /* Tab Kiểm tra quy tắc (như views.render_checks) */
  UI.rules = function (checks) {
    var t = UI.table([
      { k: "k", t: "Mã" }, { k: "text", t: "Quy tắc" }, { k: "kind", t: "Loại" },
      { k: "result", t: "Kết quả", render: function (r) { return '<span class="rstate is-' + r.state + '">' + SC.icon(STATE[r.state][0], 14) + SC.esc(r.result) + "</span>"; } },
      { k: "note", t: "Ghi chú", render: function (r) { return r.note ? UI.assume() : ""; } },
    ], checks.rules, { caption: "Kết quả kiểm tra quy tắc", cls: "tbl-rules", rowHeader: true });
    var errs = checks.errors.length ? '<h4 class="sub-h">Lỗi cần sửa (ô lỗi có góc đỏ trên bảng)</h4><ul class="msgs is-err">' +
      checks.errors.slice(0, 60).map(function (m) { return "<li>" + SC.icon("circle-alert", 14) + "<span>" + SC.md(m) + "</span></li>"; }).join("") +
      (checks.errors.length > 60 ? "<li><span>… và " + (checks.errors.length - 60) + " lỗi khác</span></li>" : "") + "</ul>" : "";
    var warns = checks.warnings.length ? '<details class="more"><summary>Xem ' + checks.warnings.length + " cảnh báo</summary><ul class=\"msgs is-warn\">" +
      checks.warnings.map(function (m) { return "<li>" + SC.icon("triangle-alert", 14) + "<span>" + SC.md(m) + "</span></li>"; }).join("") + "</ul></details>" : "";
    return t + errs + warns;
  };
  /* Tab Thống kê (như views.render_checks: bảng từng người, biểu đồ giờ, độ chênh) */
  UI.stats = function (checks, lo, hi) {
    if (!checks.stats.length) return UI.empty("users", "Chưa có điều dưỡng nội trú trong lịch.", "");
    var t = UI.table([
      { k: "code", t: "Mã NV" }, { k: "tua", t: "Tua", num: true }, { k: "coc", t: "Cọc", num: true }, { k: "D", t: "Ca D", num: true },
      { k: "N", t: "Ca N", num: true }, { k: "AD", t: "AD", num: true }, { k: "CN", t: "CN", num: true }, { k: "called", t: "CN bị gọi vào", num: true },
      { k: "leave", t: "Nghỉ", num: true }, { k: "sun", t: "Chủ nhật đi làm", num: true }, { k: "hours", t: "Tổng giờ", num: true },
      { k: "diff", t: "Chênh so với định mức", num: true, render: function (r) { return SC.signed(r.diff); } },
    ], checks.stats, { caption: "Thống kê từng người", cls: "tbl-stats", rowHeader: true });
    var chart = UI.barChart(checks.stats.map(function (s) { return { label: s.code, value: s.hours }; }), { lo: lo, hi: hi, unit: "h", title: "Tổng giờ của từng người" });
    var sp = checks.spread;
    var spread = '<dl class="spread"><div><dt>Chênh ca N (cao nhất − thấp nhất)</dt><dd>' + sp.N + '</dd></div><div><dt>Chênh số ca CN (call N)</dt><dd>' + sp.CN +
      '</dd></div><div><dt>Chênh Chủ nhật đi làm</dt><dd>' + sp.SUN + "</dd></div></dl>";
    return spread + chart + t;
  };
  UI.log = function (checks) {
    return UI.table([
      { k: "at", t: "Lúc" }, { k: "by", t: "Người sửa" }, { k: "staff", t: "Mã NV" }, { k: "day", t: "Ngày" },
      { k: "before", t: "Trước", render: function (r) { return SC.chip(r.before === "nghỉ" ? "" : r.before); } },
      { k: "after", t: "Sau", render: function (r) { return SC.chip(r.after === "nghỉ" ? "" : r.after); } }, { k: "reason", t: "Lý do" },
    ], checks.log, { caption: "Nhật ký sửa", empty: UI.empty("history", "Chưa có lần sửa nào được lưu.", "Mỗi lần lưu nháp, áp dụng thay đổi sau chốt hay duyệt nghỉ đều được ghi ở đây.") });
  };
  UI.prefs = function (prefs) {
    if (!prefs.length) return '<p class="muted">Chưa có nhân viên nào gửi nguyện vọng ca cho kỳ này.</p>';
    var ok = SC.count(prefs, function (p) { return p.met; });
    return '<p class="prefs-sum"><strong>Nguyện vọng ca của nhân viên: đáp ứng ' + ok + "/" + prefs.length + "</strong>" +
      (ok < prefs.length ? " · " + (prefs.length - ok) + " chưa đáp ứng" : "") + "</p>" +
      '<p class="muted">Máy cố đáp ứng khi bấm “Xếp lịch giúp tôi”, nhưng luôn giữ quy tắc bắt buộc trước. Ô bạn đã nhập tay được giữ nguyên, nên có thể làm nguyện vọng không được đáp ứng.</p>' +
      UI.table([{ k: "staff", t: "Mã NV" }, { k: "day", t: "Ngày" }, { k: "kind", t: "Nguyện vọng" },
        { k: "code", t: "Ca trên lịch", render: function (r) { return SC.chip(r.code === "nghỉ" ? "" : r.code); } },
        { k: "met", t: "Đáp ứng", render: function (r) { return r.met ? UI.pill("Đáp ứng", "ok") : UI.pill("Chưa", "err"); } },
        { k: "note", t: "Ghi chú" }], prefs, { caption: "Nguyện vọng ca" });
  };
  UI.legend = function (extra) {
    return '<ul class="legend" aria-label="Chú giải mã ca">' + SC.LEGEND.map(function (c) { return "<li>" + SC.chip(c) + "<span>" + SC.esc(D.label[c]) + "</span></li>"; }).join("") +
      '<li><span class="shift is-off">nghỉ</span><span>Ô trống = nghỉ</span></li>' + (extra || "") + "</ul>";
  };

  // ---------- Biểu đồ SVG nhỏ (không cần thư viện) ----------
  /* Cột ngang: tổng giờ từng người, sắp giảm dần, có vạch khoảng cho phép và nhãn số trực tiếp */
  UI.barChart = function (items, o) {
    o = o || {};
    var data = items.slice().sort(function (a, b) { return b.value - a.value; });
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([o.hi || 0, 1]));
    var rowH = 18, w = 520, left = 64, right = 48, h = data.length * rowH + 28;
    var x = function (v) { return left + (w - left - right) * v / max; };
    var bars = data.map(function (d, k) {
      var y = 20 + k * rowH, out = o.lo != null && (d.value < o.lo || d.value > o.hi);
      return '<text x="' + (left - 6) + '" y="' + (y + 12) + '" text-anchor="end" class="ch-lbl">' + SC.esc(d.label) + "</text>" +
        '<rect x="' + left + '" y="' + (y + 3) + '" width="' + Math.max(1, x(d.value) - left) + '" height="' + (rowH - 6) + '" class="ch-bar' + (out ? " is-out" : "") + '"></rect>' +
        '<text x="' + (x(d.value) + 4) + '" y="' + (y + 12) + '" class="ch-val">' + d.value + (o.unit || "") + (out ? " (ngoài khoảng)" : "") + "</text>";
    }).join("");
    var band = o.lo != null ? '<rect x="' + x(o.lo) + '" y="14" width="' + (x(o.hi) - x(o.lo)) + '" height="' + (h - 14) + '" class="ch-band"></rect>' +
      '<text x="' + x(o.lo) + '" y="10" class="ch-note">cho phép ' + o.lo + "–" + o.hi + (o.unit || "") + "</text>" : "";
    return '<figure class="chart"><svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + SC.esc(o.title || "Biểu đồ") + '">' + band + bars + "</svg>" +
      (o.title ? "<figcaption>" + SC.esc(o.title) + "</figcaption>" : "") + "</figure>";
  };
  /* Đường: số dư giờ thừa theo kỳ, tối đa 5 người, mỗi người một kiểu nét + nhãn cuối đường */
  var DASH = ["", "6 4", "2 3", "10 3 2 3", "1 4"];
  UI.lineChart = function (labels, series, o) {
    o = o || {};
    var w = 560, h = 220, left = 48, right = 90, top = 16, bottom = 40;
    var vals = [];
    series.forEach(function (s) { s.values.forEach(function (v) { if (v != null) vals.push(v); }); });
    if (!vals.length || !labels.length) return UI.empty("chart-line", "Chưa có số liệu để vẽ.", "");
    var lo = Math.min.apply(null, vals.concat([0])), hi = Math.max.apply(null, vals.concat([0]));
    if (lo === hi) { lo -= 4; hi += 4; }
    var x = function (k) { return labels.length === 1 ? (left + w - right) / 2 : left + (w - left - right) * k / (labels.length - 1); };
    var y = function (v) { return top + (h - top - bottom) * (hi - v) / (hi - lo); };
    var axis = '<line x1="' + left + '" x2="' + (w - right) + '" y1="' + y(0) + '" y2="' + y(0) + '" class="ch-zero"></line>' +
      '<text x="' + (left - 6) + '" y="' + (y(0) + 4) + '" text-anchor="end" class="ch-lbl">0h</text>' +
      '<text x="' + (left - 6) + '" y="' + (y(hi) + 4) + '" text-anchor="end" class="ch-lbl">' + SC.signed(hi) + "</text>" +
      '<text x="' + (left - 6) + '" y="' + (y(lo) + 4) + '" text-anchor="end" class="ch-lbl">' + SC.signed(lo) + "</text>" +
      labels.map(function (l, k) { return '<text x="' + x(k) + '" y="' + (h - 14) + '" text-anchor="middle" class="ch-lbl">' + SC.esc(l) + "</text>"; }).join("");
    var lines = series.map(function (s, k) {
      var pts = [];
      s.values.forEach(function (v, j) { if (v != null) pts.push([x(j), y(v), v]); });
      if (!pts.length) return "";
      var last = pts[pts.length - 1];
      return '<polyline points="' + pts.map(function (p) { return p[0] + "," + p[1]; }).join(" ") + '" class="ch-line s' + k + '" stroke-dasharray="' + DASH[k % 5] + '"></polyline>' +
        pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" class="ch-dot s' + k + '"></circle>'; }).join("") +
        '<text x="' + (last[0] + 8) + '" y="' + (last[1] + 4) + '" class="ch-end">' + SC.esc(s.name) + " " + SC.signed(last[2]) + "</text>";
    }).join("");
    return '<figure class="chart"><svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + SC.esc(o.title || "Biểu đồ số dư giờ") + '">' + axis + lines + "</svg>" +
      (o.title ? "<figcaption>" + SC.esc(o.title) + "</figcaption>" : "") + "</figure>";
  };

  // ---------- Giờ thừa (sổ ghi nợ) ----------
  UI.otTable = function (t) {
    var cols = [{ k: "staff", t: "Mã NV" }, { k: "start", t: "Số dư đầu", num: true, render: function (r) { return SC.signed(r.start); } }]
      .concat(t.cols.map(function (c, k) { return { k: "c" + k, t: c, num: true, render: function (r) { return SC.signed(r.vals[k]); } }; }))
      .concat([{ k: "overdue", t: "Quá hạn nghỉ bù", render: function (r) { return r.overdue ? UI.pill(r.overdue, "warn") : ""; } }]);
    return UI.table(cols, t.rows, { caption: "Số dư giờ thừa theo kỳ", rowHeader: true, cls: "tbl-ot",
      empty: UI.empty("scale", "Chưa có kỳ nào được chốt.", "Nhập số dư đầu nếu khoa đã có sổ ghi nợ từ trước.") });
  };
  UI.otDetail = function (row) {
    return UI.table([{ k: "period", t: "Kỳ" }, { k: "start", t: "Số dư đầu kỳ", num: true, render: function (r) { return SC.signed(r.start); } },
      { k: "hours", t: "Giờ tính", num: true }, { k: "nb", t: "Nghỉ bù (NB)", num: true }, { k: "quota", t: "Định mức", num: true },
      { k: "delta", t: "Thừa / thiếu", num: true, render: function (r) { return SC.signed(r.delta); } },
      { k: "adjust", t: "Điều chỉnh tay", num: true, render: function (r) { return r.adjust ? SC.signed(r.adjust) : ""; } },
      { k: "end", t: "Số dư cuối kỳ", num: true, render: function (r) { return SC.signed(r.end); } }], row.detail || row.rows || [], { caption: "Chi tiết từng kỳ" });
  };
  UI.otHow = function (deadline) {
    return "<p><strong>Cách tính:</strong> thừa / thiếu của kỳ = giờ tính − giờ nghỉ bù (NB) − định mức. Định mức = số ngày làm việc của kỳ " +
      "(trừ Chủ nhật, ngày lễ) × 8 giờ. Ngày NB tính giờ như ngày đi làm khi kiểm tra khoảng giờ của kỳ, nhưng trừ vào số dư. " +
      "Số dư cuối kỳ = số dư đầu kỳ + thừa / thiếu + điều chỉnh tay. Giờ thừa năm X còn lại sau kỳ tháng " + deadline +
      " năm X+1 được báo quá hạn (vào trước, ra trước). Khoa chưa xác nhận cách tính. " + UI.assume() + "</p>";
  };

  // ---------- Bảng lịch đã chốt (HTML do ui.roster_html của app sinh) ----------
  /* me: tô dòng của tôi như app (class "me" trên dòng có mã đó) */
  UI.roster = function (html, me) {
    if (!me) return html;
    var div = document.createElement("div");
    div.innerHTML = html;
    SC.qsa("tbody tr", div).forEach(function (tr) {
      var th = tr.querySelector("th.nm");
      if (th && th.firstChild && th.firstChild.nodeValue === me) tr.classList.add("me");
    });
    return div.innerHTML;
  };
  UI.rosterLegend = function () {
    return UI.legend("<li><span>✎</span><span>đổi sau chốt</span></li><li><span class=\"lg-err\"></span><span>Góc đỏ = lỗi</span></li>" +
      "<li><span class=\"lg-call\"></span><span>Viền xanh = CN bị gọi vào làm N</span></li><li><span class=\"lg-ev\"></span><span>Gạch cam dưới ngày = ngày sự kiện</span></li>");
  };

  // ============================== Khởi động ==============================
  /* Mỗi bản gọi SC.boot(render): lỗi dữ liệu → màn lỗi; ?as= → vào thẳng; hashchange → vẽ lại */
  SC.boot = function (render, renderError) {
    function run() {
      SC.grid.unmountAll();
      try { render(SC.route()); }
      catch (e) {
        if (window.console) console.error(e);
        if (renderError) renderError(e);
      }
    }
    if (SC.failed()) {
      if (renderError) renderError(new Error(D ? "Giả lập lỗi tải dữ liệu (?loi=1)." : "Không tìm thấy core/data.js."));
      return;
    }
    SC.autoLogin();
    SC.onRoute(run);
    SC.rerender = run;
    run();
  };
})();
