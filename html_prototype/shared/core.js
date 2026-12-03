// Chuyển màn, đăng nhập giả lập, hộp thoại, thông báo. Không lưu dữ liệu; tải lại trang vẫn giữ phiên trong tab này.
(function () {
  const S = window.SC04;
  const [XEM, XEP] = S.roles;
  const state = Object.assign({ user: null, dept: null, khoa: null, expires: null },
    JSON.parse(sessionStorage.getItem("sc04p") || "{}"));
  const save = () => sessionStorage.setItem("sc04p", JSON.stringify(state));
  // Liên kết từ trang tổng quan: ?as=<tài khoản demo>&d=<mã lịch> mở thẳng một màn (chỉ có ở bản xem thử)
  const q = new URLSearchParams(location.search);
  if (q.get("as") && S.accounts.some(a => a.user === q.get("as"))) {
    const t = new Date(Date.now() + 8 * 3600e3);
    Object.assign(state, { user: q.get("as"), dept: q.get("d") || null, khoa: null,
      expires: String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0") });
    save();
    history.replaceState(null, "", location.pathname + location.hash);
  }

  const acc = u => S.accounts.find(a => a.user === u);
  const assigns = u => S.assigns.filter(a => a.user === u);
  const dept = id => S.depts.find(d => d.id === id);
  const assignment = () => S.assigns.find(a => a.user === state.user && a.dept === state.dept);
  function role() {
    const a = acc(state.user);
    if (!a) return null;
    if (a.admin) return "admin";
    const x = assignment();
    return x ? (x.role === XEP ? "xep" : "nv") : null;
  }

  // Menu như st.navigation của app (số đếm lấy từ dữ liệu xuất)
  function nav(r) {
    const d = dept(state.dept) || {};
    const san = state.dept === S.dept;
    if (r === "admin") return [{ group: "Quản trị", items: [["khoa", "Các khoa"], ["tai-khoan", "Tài khoản"], ["gan-vai-tro", "Gán vai trò"], ["du-lieu", "Sao lưu dữ liệu"]] },
      { group: "Tài khoản", items: [["toi", "Tài khoản của tôi"]] }];
    if (r === "xep") {
      const nAdj = san && S.adjust ? d.wait_swaps + S.adjust.vacancies.length : d.wait_swaps || 0;
      const nLeave = d.wait_leaves || 0;
      return [{ group: "Xếp lịch", items: [["ky-lich", "Các kỳ lịch"], ["xep-lich", "Xếp / sửa lịch"],
        ["sau-chot", "Điều chỉnh sau chốt", nAdj], ["nghi", "Yêu cầu nghỉ chờ duyệt", nLeave], ["gio-thua", "Giờ thừa, nghỉ bù"],
        ["nhan-su", "Nhân sự"], ["excel", "Nhập / xuất Excel"], ["dieu-kien", "Điều kiện xếp lịch"]] },
        { group: "Tài khoản", items: [["toi", "Tài khoản của tôi"]] }];
    }
    const v = S.staff_views[state.user];
    return [{ group: "Lịch trực", items: [["lich-cua-toi", "Lịch của tôi"], ["yeu-cau", "Yêu cầu của tôi", v ? v.asks.length : 0],
      ["lich-ca-khoa", "Lịch cả khoa"], ["gio-cua-toi", "Giờ, phép của tôi"]] },
      { group: "Tài khoản", items: [["toi", "Tài khoản của tôi"]] }];
  }
  const HOME = { xep: "ky-lich", nv: "lich-cua-toi", admin: "khoa" };

  function login(user, password) {
    const a = acc((user || "").trim().toLowerCase());
    if (!a || (password !== undefined && password !== "demo"))
      return `Sai tên đăng nhập hoặc mật khẩu. Còn ${S.max_fails - 1} lần thử trước khi tài khoản bị khóa.`;
    state.user = a.user;
    state.dept = null; state.khoa = null;
    const t = new Date(Date.now() + 8 * 3600e3);
    state.expires = String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
    const asg = assigns(a.user);
    if (!a.admin && asg.length === 1) state.dept = asg[0].dept;
    save();
    location.hash = a.admin ? "#/admin/khoa" : state.dept ? "#/" + role() + "/" + HOME[role()] : "#/chon-khoa";
    return null;
  }
  function logout(info) {
    state.user = state.dept = state.khoa = null; save();
    sessionStorage.setItem("sc04flash", info || "Đã đăng xuất.");
    location.hash = "#/dang-nhap";
  }
  function enter(deptId) {
    state.dept = deptId; save();
    location.hash = "#/" + role() + "/" + HOME[role()];
  }

  function parse() {
    const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (!state.user || !acc(state.user)) return { page: "dang-nhap" };
    if (p[0] === "dang-nhap") return { page: "dang-nhap" };
    const r = role();
    if (p[0] === "chon-khoa" || (!r && !acc(state.user).admin)) return { page: "chon-khoa" };
    return { role: r, page: p[0] === r && p[1] ? p[1] : HOME[r] };
  }
  function title(r, page) {
    for (const g of nav(r)) for (const [id, t] of g.items) if (id === page) return t;
    return "";
  }

  function toast(msg) {
    let t = document.querySelector(".app-toast");
    if (!t) { t = document.createElement("div"); t.className = "app-toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.innerHTML = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3200);
  }
  let lastFocus = null;
  function dialog(head, body) {
    closeDialog();
    lastFocus = document.activeElement;
    const w = document.createElement("div");
    w.className = "app-dialog";
    w.innerHTML = `<div class="app-dialog-box" role="dialog" aria-modal="true" aria-labelledby="dlg-h"><div class="app-dialog-head"><h2 id="dlg-h">${head}</h2>
      <button class="app-dialog-x" data-close aria-label="Đóng">×</button></div><div class="app-dialog-body">${body}</div></div>`;
    document.body.append(w);
    w.addEventListener("click", e => { if (e.target === w || e.target.closest("[data-close]")) closeDialog(); });
    (w.querySelector(".app-dialog-body button, .app-dialog-body input") || w.querySelector("[data-close]")).focus();
    return w;
  }
  function closeDialog() {
    const w = document.querySelector(".app-dialog");
    if (w) { w.remove(); lastFocus && lastFocus.focus && lastFocus.focus(); }
  }

  let render = null;
  function rerender() { const y = scrollY; render(parse()); scrollTo(0, y); }
  function start(fn) {
    render = fn;
    const run = () => {
      closeDialog();
      fn(parse());
      scrollTo(0, 0);
      const h = document.querySelector("main h1");
      document.title = (h ? h.textContent + " · " : "") + "Xếp lịch trực";
      const f = sessionStorage.getItem("sc04flash");
      if (f) { sessionStorage.removeItem("sc04flash"); toast(f); }
    };
    addEventListener("hashchange", run);
    addEventListener("keydown", e => { if (e.key === "Escape") closeDialog(); });
    document.addEventListener("click", e => {
      const go = e.target.closest("[data-go]");
      if (go) { e.preventDefault(); location.hash = go.dataset.go; return; }
      const t = e.target.closest("[data-toast]");
      if (t && !t.disabled) { e.preventDefault(); toast(t.dataset.toast); return; }
      const lo = e.target.closest("[data-logout]");
      if (lo) { e.preventDefault(); logout(); return; }
      const tab = e.target.closest("[role=tab]");
      if (tab) {
        const list = tab.closest("[role=tablist]"), box = list.parentElement;
        list.querySelectorAll("[role=tab]").forEach(x => x.setAttribute("aria-selected", x === tab));
        box.querySelectorAll(":scope > [role=tabpanel]").forEach(p => (p.hidden = p.id !== tab.getAttribute("aria-controls")));
      }
    });
    run();
  }

  window.APP = { S, XEM, XEP, state, save, acc, assigns, dept, assignment, role, nav, HOME, login, logout, enter, parse, title,
    toast, dialog, closeDialog, rerender, start };
})();
