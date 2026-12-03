// Nội dung từng màn, đủ tính năng như app Streamlit (app/pages_*.py), dữ liệu từ sc04-data.js.
// Bản xem thử: bấm được, không lưu. Bảng sửa lịch là app/grid/roster_grid.js chạy y nguyên.
(function () {
  const S = window.SC04, A = window.APP;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const SHIFT_BG = { D: "#FFE699", N: "#9DC3E6", AD: "#C6E0B4", CN: "#5BC0DE", P: "#B4A7E5", NB: "#A9D18E", "1/2": "#F8CBAD", "16": "#F4B183" };
  const chip = c => c ? `<span class="sc-sh" style="background:${SHIFT_BG[c] || "#E7E6E6"}">${esc(c)}</span>` : `<span class="sc-sh empty">nghỉ</span>`;
  const pill = (t, k = "draft") => `<span class="sc-pill ${k}">${esc(t)}</span>`;
  const assume = (t = "giả định") => `<span class="sc-assume" title="Quy tắc hoặc con số này nhóm tự đặt, khoa chưa xác nhận.">${t}</span>`;
  const statusPill = p => p.locked ? pill("Đã chốt", "lock") : pill("Nháp", "draft");
  const alert = (k, h) => `<div class="alert ${k}" role="${k === "err" ? "alert" : "note"}">${h}</div>`;
  const box = (h, cls = "") => `<section class="box ${cls}">${h}</section>`;
  const sub = t => `<p class="sub">${t}</p>`;
  const h2 = t => `<h2>${t}</h2>`;
  const ph = (h1, lead = "", acts = "") => `<div class="ph"><div><h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}</div>${acts ? `<div class="acts">${acts}</div>` : ""}</div>`;
  const NOSAVE = "Bản xem thử: không lưu thay đổi.";
  function btn(label, o = {}) {
    const a = [o.go ? `data-go="${o.go}"` : "", o.act ? `data-act="${o.act}"` : "", o.dis ? "disabled" : "",
      o.toast !== undefined ? `data-toast="${esc(o.toast)}"` : (!o.go && !o.act ? `data-toast="${NOSAVE}"` : ""), o.title ? `title="${esc(o.title)}"` : ""].join(" ");
    return `<button class="btn ${o.pri ? "pri" : ""} ${o.sm ? "sm" : ""} ${o.ghost ? "ghost" : ""}" ${a}>${label}</button>`;
  }
  const opt = (opts, i = 0) => opts.map((o, k) => `<option value="${k}" ${k === i ? "selected" : ""}>${esc(o)}</option>`).join("");
  const sel = (opts, i = 0, attrs = "") => `<select ${attrs}>${opt(opts, i)}</select>`;
  const inp = (placeholder = "", value = "", type = "text", attrs = "") => `<input type="${type}" placeholder="${esc(placeholder)}" value="${esc(value)}" ${attrs}>`;
  let fid = 0;
  function field(label, control, help = "") {
    const id = "f" + (++fid);
    control = control.replace(/^<(\w+)/, `<$1 id="${id}"`);
    return `<div class="field"><label for="${id}">${label}</label>${control}${help ? `<small>${help}</small>` : ""}</div>`;
  }
  const toggle = (label, on, attrs = "") => `<label class="tgl"><input type="checkbox" role="switch" ${on ? "checked" : ""} ${attrs}><span>${label}</span></label>`;
  const check = (label, attrs = "") => `<label class="chk"><input type="checkbox" ${attrs}><span>${label}</span></label>`;
  const radios = (name, opts, i = 0, attrs = "") => `<div class="radios" role="radiogroup">${opts.map((o, k) =>
    `<label class="radio"><input type="radio" name="${name}" value="${k}" ${k === i ? "checked" : ""} ${attrs}><span>${o}</span></label>`).join("")}</div>`;
  const tabs = (id, list) => `<div class="tabs" role="tablist">${list.map((t, k) => `<button role="tab" aria-selected="${k === 0}" aria-controls="${id}-${k}">${t[0]}</button>`).join("")}</div>`
    + list.map((t, k) => `<div role="tabpanel" id="${id}-${k}" ${k ? "hidden" : ""}>${t[1]}</div>`).join("");
  const details = (summary, body, open = false) => `<details class="exp" ${open ? "open" : ""}><summary>${summary}</summary><div class="exp-body">${body}</div></details>`;
  const kpis = items => `<div class="sc-kpis">${items.map(([a, b, c, k]) => `<div class="sc-kpi ${k || ""}"><small>${a}</small><b>${b}</b><em>${c}</em></div>`).join("")}</div>`;
  function table(heads, rows, cls = "") {
    return `<div class="tblwrap"><table class="tbl ${cls}"><thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const legendHtml = (extra = "") => `<div class="sc-legend">${["D", "N", "AD", "CN", "P", "NB", "1/2", "16"].map(c => `<span>${chip(c)}${S.label[c]}</span>`).join("")}<span>Ô trống = nghỉ</span>${extra}</div>`;
  const plus = v => (v > 0 ? "+" : "") + v + "h";

  // ---------- trạng thái từng màn (chỉ trong trang) ----------
  const V = { xepPid: null, solved: {}, edits: {}, myPid: null, teamPid: null, myDay: null, otDrafts: false, otPick: null, otWho: 0,
    staffPick: 0, staffKind: 0, kyMode: 0, swPick: 0, rpMode: 0, rsPick: null, deptQ: "", chooseQ: "" };

  const dept = () => A.dept(A.state.dept);
  const isSan = () => A.state.dept === S.dept;
  const P = pid => S.P[pid];
  const periods = () => (isSan() ? S.periods : []);
  function noPeriods() {
    return isSan() ? "" : alert("info", `${esc(dept().label)} chưa có kỳ lịch nào. Tạo kỳ ở trang “Các kỳ lịch”.`);
  }
  // Cảnh báo bộ quy tắc chưa xác nhận (như main() của app)
  function rulesetBanner() {
    const d = dept();
    if (!d || !d.rs_unconfirmed) return "";
    const kind = d.rs_template ? "<b>bộ quy tắc mẫu</b> (sao chép từ Khoa Sản)" : "<b>bộ quy tắc giả lập</b> do nhóm tự đặt";
    return alert("warn", `Khoa này đang dùng ${kind}, chưa được khoa xác nhận. Lịch máy xếp chỉ để thử.`
      + (d.rs_diff.length ? `<br>Khác Khoa Sản:<ul>${d.rs_diff.map(x => `<li>${md(x)}</li>`).join("")}</ul>` : ""));
  }

  // ---------- phần kiểm tra (views.render_metrics / render_checks / render_prefs) ----------
  function metrics(c) {
    const m = c.metrics;
    return kpis([["Quy tắc bắt buộc đạt", `${m.ok}/${m.total}`, "Kiểm tra lại mỗi khi bạn sửa bảng.", m.ok === m.total ? "ok" : "err"],
      ["Cảnh báo", String(m.warns), "", m.warns ? "warn" : ""],
      ["Tổng giờ nội trú", m.hmin !== null ? `${m.hmin}–${m.hmax}h` : "–", `cho phép ${m.lo}–${m.hi}h`, ""],
      ["Máy xếp lần gần nhất", m.solve ? `${String(m.solve).replace(".", ",")} giây` : "chưa xếp", "", ""]]);
  }
  function prefsBlock(c) {
    const rows = c.prefs;
    if (!rows.length) return `<p class="cap">Chưa có nhân viên nào gửi nguyện vọng ca cho kỳ này.</p>`;
    const ok = rows.filter(r => r.met).length;
    return details(`Nguyện vọng ca của nhân viên: đáp ứng ${ok}/${rows.length}` + (ok < rows.length ? ` · ${rows.length - ok} chưa đáp ứng` : ""),
      `<p class="cap">Máy cố đáp ứng khi bấm “Xếp lịch giúp tôi”, nhưng luôn giữ quy tắc bắt buộc trước. Ô bạn đã nhập tay (chữ đen) được giữ nguyên, nên có thể làm nguyện vọng không được đáp ứng.</p>`
      + table(["Mã NV", "Ngày", "Nguyện vọng", "Ca trên lịch", "Đáp ứng", "Ghi chú"], rows.map(r => [r.staff, r.day, r.kind, r.code, r.met ? pill("Đáp ứng", "lock") : pill("Chưa", "no"), esc(r.note)])),
      ok < rows.length);
  }
  const STATE = { ok: ["lock", "Đạt"], bad: ["no", ""], warn: ["wait", ""], off: ["draft", ""] };
  function checksTabs(c, withLog = true) {
    const rules = table(["Mã", "Quy tắc", "Loại", "Kết quả", "Ghi chú"], c.rules.map(r => [r.k, esc(r.text), r.kind, pill(r.result, STATE[r.state][0]), r.note]));
    const errs = c.errors.length ? `<p><b>Lỗi cần sửa</b> (ô lỗi có góc đỏ trên bảng)</p><ul class="errlist">${c.errors.slice(0, 60).map(e => `<li>${esc(e)}</li>`).join("")}${c.errors.length > 60 ? `<li>… và ${c.errors.length - 60} lỗi khác</li>` : ""}</ul>` : "";
    const warns = c.warnings.length ? details(`Xem ${c.warnings.length} cảnh báo`, `<ul class="warnlist">${c.warnings.map(w => `<li>${esc(w)}</li>`).join("")}</ul>`) : "";
    const st = c.stats.length ? table(["Mã NV", "Tua", "Cọc", "Ca D", "Ca N", "AD", "CN", "CN bị gọi vào", "Nghỉ", "Chủ nhật đi làm", "Tổng giờ", "Chênh so với định mức"],
      c.stats.map(s => [s.code, s.tua ?? "", s.coc ?? "", s.D, s.N, s.AD, s.CN, s.called, s.leave, s.sun, s.hours, s.diff]), "num")
      + barChart(c.stats.map(s => [s.code, s.hours]), c.metrics.lo, c.metrics.hi)
      + kpis([["Chênh ca N (cao nhất − thấp nhất)", c.spread.N, "", ""], ["Chênh số ca CN (call N)", c.spread.CN, "", ""], ["Chênh Chủ nhật đi làm", c.spread.SUN, "", ""]].map(x => x.slice(0, 3).concat([""])))
      : alert("info", "Chưa có điều dưỡng nội trú trong lịch.");
    const list = [["Kiểm tra quy tắc", rules + errs + warns], ["Thống kê", st]];
    if (withLog) list.push([`Nhật ký sửa (${c.log.length})`, c.log.length ? table(["Lúc", "Người sửa", "Mã NV", "Ngày", "Trước", "Sau", "Lý do"], c.log.map(r => [r.at, esc(r.by), r.staff, r.day, r.before, r.after, esc(r.reason)])) : alert("info", "Chưa có lần sửa nào được lưu.")]);
    return `<section class="box checks">${tabs("ck", list)}</section>`;
  }
  function barChart(pairs, lo, hi) {
    if (!pairs.length) return "";
    const max = Math.max(hi + 20, ...pairs.map(p => p[1])), W = 100 / pairs.length;
    return `<figure class="bars" aria-label="Biểu đồ tổng giờ từng người"><figcaption>Tổng giờ từng người (vạch: khoảng cho phép ${lo}–${hi}h)</figcaption><div class="bars-in">
      <span class="band" style="bottom:${lo / max * 100}%;height:${(hi - lo) / max * 100}%"></span>
      ${pairs.map(([k, v]) => `<div class="bar ${v < lo || v > hi ? "out" : ""}" style="width:${W}%"><i style="height:${v / max * 100}%" title="${k}: ${v}h"></i><span>${k}</span></div>`).join("")}</div></figure>`;
  }
  function lineChart(series, labels, unit = "h") {
    if (!series.length || !labels.length) return "";
    const all = series.flatMap(s => s.vals.filter(v => v !== null && v !== undefined));
    const mn = Math.min(0, ...all), mx = Math.max(1, ...all), W = 600, H = 180, x = i => 40 + i * (W - 60) / Math.max(1, labels.length - 1), y = v => 10 + (mx - v) / (mx - mn || 1) * (H - 40);
    const col = ["#1F77B4", "#E4572E", "#2CA58D", "#8E6C8A", "#B8860B"];
    return `<svg class="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ số dư giờ theo kỳ"><line x1="40" x2="${W - 20}" y1="${y(0)}" y2="${y(0)}" stroke="#bbb"/>
      ${labels.map((l, i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" font-size="11">${esc(l)}</text>`).join("")}
      <text x="4" y="${y(mx) + 4}" font-size="10">${mx}${unit}</text><text x="4" y="${y(mn) + 4}" font-size="10">${mn}${unit}</text>
      ${series.map((s, k) => `<polyline fill="none" stroke="${col[k % 5]}" stroke-width="2.5" points="${s.vals.map((v, i) => v === null ? "" : x(i) + "," + y(v)).join(" ")}"/>${s.vals.map((v, i) => v === null ? "" : `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="${col[k % 5]}"><title>${s.name}: ${v}${unit}</title></circle>`).join("")}`).join("")}
    </svg><div class="sc-legend">${series.map((s, k) => `<span><i class="dot" style="background:${col[k % 5]}"></i>${esc(s.name)}</span>`).join("")}</div>`;
  }
  function confirmBox(errs, what = "Tôi đã xem lỗi trên và vẫn muốn áp dụng. Lý do sẽ ghi vào nhật ký sửa.") {
    if (!errs.length) return alert("ok", "Không có lỗi quy tắc bắt buộc mới.");
    return `<div class="box newerr"><p class="red"><b>Thay đổi này tạo ${errs.length} lỗi quy tắc bắt buộc mới</b></p><ul>${errs.slice(0, 6).map(e => `<li>${esc(e)}</li>`).join("")}</ul>${errs.length > 6 ? `<p class="cap">… và ${errs.length - 6} lỗi khác</p>` : ""}${check(what)}</div>`;
  }
  function applyBlock(n, diff, errs, label, reject) {
    return `<p><b>Xem trước: ${n} ô thay đổi</b></p>${diff}${confirmBox(errs)}<div class="row-acts">${btn(label, { pri: true })}${reject ? btn("Từ chối") : ""}<span class="cap">Người bị đổi ca nhận thông báo trong ứng dụng ngay sau khi áp dụng.</span></div>`;
  }

  const SC = {};

  // =============== Người xếp lịch ===============
  SC["ky-lich"] = () => {
    const ps = periods(), np = S.next_period, [lead, mem] = S.staff_names;
    const list = ps.length ? table(["Kỳ", "Trạng thái", "Kỳ trước", "Kỳ sau", "Người chốt", "Lúc chốt", ""],
      ps.map(p => [`<b>${p.label}</b><small>${p.range}</small>`, statusPill(p), p.prev || "–", p.next || "–", esc(p.locked_by || "–"), p.locked_at || "–",
        btn("Mở để xếp/sửa", { pri: !p.locked, sm: true, act: "open:" + p.id })]))
      : alert("info", "Chưa có kỳ nào. Tạo kỳ đầu tiên ở dưới.");
    const modes = [`Kỳ kế tiếp (${np[0]} – ${np[1]}), nối tiếp danh sách nhân sự của kỳ gần nhất`, "Từ file Excel đúng mẫu của khoa (.xlsx, tối đa 5 MB)",
      `Nhân sự giả lập (${lead}1–4, ${mem}1–12, HC1–7, OUT1–5), chọn ngày bắt đầu và kết thúc`];
    const extra = V.kyMode === 1 ? `<label class="drop" tabindex="0">Kéo file .xlsx vào đây hoặc bấm để chọn file<small>File lịch (.xlsx)</small></label>`
      : V.kyMode === 2 ? `<div class="cols">${field("Ngày bắt đầu", inp("", np[0]))}${field("Ngày kết thúc", inp("", np[1]))}</div>` : "";
    return ph("Các kỳ lịch", "Chọn một kỳ để xếp, sửa hoặc xem. Kỳ đã chốt sửa giữa tháng ở trang “Điều chỉnh sau chốt”.")
      + box(list) + box(h2("Tạo kỳ mới") + field("Cách tạo", radios("kymode", modes, V.kyMode, 'data-act="kymode"')) + extra
        + btn("Tạo kỳ mới", { pri: true, toast: V.kyMode === 1 ? "Chưa chọn file. Bấm “Browse files” để chọn file .xlsx." : `Bản xem thử: không tạo kỳ. App thật tạo kỳ ${np[0]} – ${np[1]} rồi mở trang Xếp / sửa lịch.` })
        + `<p class="cap">Kỳ mới ở trạng thái Nháp. Nhân viên chưa thấy cho đến khi chốt.</p>`);
  };

  SC["xep-lich"] = () => {
    if (!isSan()) return ph("Xếp / sửa lịch") + noPeriods();
    const ps = periods();
    const pid = V.xepPid ?? (ps.find(p => !p.locked) || ps[0]).id;
    V.xepPid = pid;
    const it = P(pid), p = it.info;
    const pick = field("Kỳ", sel(ps.map(p => `${p.label} · ${p.range} · ${p.locked ? "Đã chốt" : "Nháp"}`), ps.findIndex(x => x.id === pid), 'data-act="xeppid"'));
    const head = `<div class="ph"><div><h1>${p.label}</h1><p class="lead">${p.range} · ${statusPill(p)} · ${p.locked ? `Đã chốt bởi ${esc(p.locked_by)} lúc ${p.locked_at}. Bảng chỉ xem.` : "Nhân viên chỉ thấy lịch sau khi chốt."}</p></div><div class="acts pick">${pick}</div></div>`;
    if (p.locked) {
      return head + box(`<div class="row-acts">${btn("Tải file Excel", { toast: `Bản xem thử: app thật tải ${it.file}` })}${btn("Mở lại chốt", { act: "unlock" })}<span class="cap">Sửa giữa tháng mà không mở lại chốt: dùng trang “Điều chỉnh sau chốt”.</span></div>`)
        + metrics(it.checks) + prefsBlock(it.checks)
        + legendHtml(`<span>✎ đổi sau chốt</span><span>Góc đỏ = lỗi</span><span>Viền xanh = CN bị gọi vào làm N</span><span>Gạch cam dưới ngày = ngày sự kiện</span>`)
        + it.roster_html + checksTabs(it.checks);
    }
    const solved = V.solved[pid] && it.solved && it.solved.ok;
    const c = solved ? it.solved.checks : it.checks;
    const dirty = (solved ? it.solved.dirty : 0) + (V.edits[pid] || 0);
    const msg = !V.solved[pid] ? "" : !it.solved.ok
      ? alert("err", `<b>Không xếp được lịch.</b> ${esc(it.solved.status_text)} Hệ thống không tự nới quy tắc; lịch trên bảng giữ nguyên như trước khi bấm.<ul>${it.solved.explanations.map(m => `<li>${esc(m)}</li>`).join("")}</ul>`)
      : alert(it.solved.verified[0] === it.solved.verified[1] ? "ok" : "warn", `<b>Đã xếp xong</b> trong ${String(it.solved.wall_time).replace(".", ",")} giây. ${esc(it.solved.status_text)} Kiểm tra độc lập ngay sau khi xếp: đạt ${it.solved.verified[0]}/${it.solved.verified[1]} quy tắc bắt buộc.`)
        + (Object.keys(it.solved.payback || {}).length ? `<p class="cap">Ưu tiên nghỉ bù ${assume()}: máy đặt mục tiêu giờ thấp hơn cho ${Object.keys(it.solved.payback).length} người còn giờ thừa: ${Object.entries(it.solved.payback).sort().map(([s, h]) => `${s} ${h}h`).join(", ")}.</p>` : "");
    return head + box(`<div class="toolbar">${btn("Xếp lịch giúp tôi", { act: "solve", title: "Giữ nguyên ô có sẵn, ô bạn đã nhập và ô bạn đã xóa; máy xếp các ô còn lại." })}
        ${btn(`<span>Lưu nháp (<span id="dirtyN">${dirty}</span>)</span>`, { pri: true, dis: !dirty, act: "save" })}
        ${btn("Tải file Excel", { toast: `Bản xem thử: app thật tải ${it.file}` })}${btn("Chốt lịch", { act: "lock" })}
        ${field("Lý do sửa (không bắt buộc, ghi vào nhật ký)", inp("vd. NV8 xin nghỉ 07–08/01"))}</div>
        ${details("Thiết lập máy xếp", field("Thời gian tối đa cho máy xếp (giây)", `<input type="range" min="5" max="60" step="5" value="20" oninput="this.nextElementSibling.textContent=this.value+' giây'"><output>20 giây</output>`))}
        ${dirty ? `<button class="btn ghost sm" data-act="discard">↩ Bỏ ${dirty} ô chưa lưu</button>` : ""}`, "toolbox")
      + `<div id="dirtyWarn"></div>` + msg + metrics(c) + prefsBlock(c)
      + `<p class="cap">Bảng lịch rộng, nên sửa trên máy tính. Gõ mã vào ô, kéo để chọn vùng, kéo góc ô để điền tiếp, Ctrl+Z hoàn tác, Ctrl+C / Ctrl+V chép dán.</p>`
      + `<div class="gridhost" id="gridHost"></div>` + checksTabs(c);
  };

  SC["sau-chot"] = () => {
    if (!isSan() || !S.adjust) return ph("Điều chỉnh sau chốt") + (noPeriods() || alert("info", "Không có kỳ đã chốt nào còn ngày chưa qua. Chốt một kỳ ở trang “Xếp / sửa lịch” trước."));
    const a = S.adjust, sw = a.swaps, vac = a.vacancies;
    const swTab = !sw.length ? alert("info", "Không có yêu cầu đổi ca nào đang chờ. Yêu cầu mới sẽ hiện ở đây và có số trên menu.")
      : field("Yêu cầu", radios("swpick", sw.map(r => `${r.from} ⇄ ${r.to} · Đổi ca ${r.give}` + (r.take ? `, ${r.from} trực lại ngày ${r.take}` : ` (${r.to} trực thay, không trả ca)`)), V.swPick, 'data-act="swpick"'))
        + (r => box(`<div class="row-acts spread"><div><b>${r.from} đổi ca với ${r.to}</b>${r.take ? "" : ` · ${r.to} trực thay, không trả ca`}<br><span class="cap">Lý do: ${esc(r.reason)} · Gửi ${r.created} · ${r.to} đã đồng ý</span></div>${btn("Tải phiếu đổi trực", { sm: true, toast: "Bản xem thử: app thật tải phiếu đổi trực (.xlsx)." })}</div>
          ${r.tier ? `<p class="cap">${r.tier}</p>` : ""}${field("Ghi chú gửi kèm (không bắt buộc)", inp())}${applyBlock(r.n, r.diff, r.new_errors, "Duyệt và áp dụng", true)}`))(sw[V.swPick] || sw[0]);
    const vacTab = !vac.length ? alert("info", "Mọi ca trống do nghỉ đã có người thay.") : vac.map(v => box(`<p><b>${esc(v.head)}</b></p>` + (v.past ? alert("warn", "Ngày này đã qua, không điền được nữa.")
      : !v.cands.length ? alert("err", "Không còn ai rảnh để thay ca này. Dùng tab “Nghỉ đột xuất / đổi trực” để đổi ca của người khác.")
        : field("Người thay (máy gợi ý sẵn người phù hợp nhất)", sel(v.cands)) + applyBlock(1, v.diff, [], "Áp dụng")))).join("");
    const modes = ["Nhân viên nghỉ đột xuất, cần người thay", "Hai nhân viên đổi trực cho nhau", "Sửa một ô (nâng cao)"];
    const o = a.off_sample;
    const rp = field("Tình huống", radios("rpmode", modes, V.rpMode, 'data-act="rpmode"')) + (V.rpMode === 0
      ? `<p class="cap">Dùng khi nhân viên báo nghỉ sau khi lịch đã chốt (ốm, việc gia đình…). Máy ghi mã nghỉ vào ngày đó và gợi ý người thay ca D/N bị trống. Nhân viên tự gửi yêu cầu nghỉ thì duyệt ở trang “Yêu cầu nghỉ chờ duyệt”.</p>
        <div class="cols three">${field("Nhân viên xin nghỉ", sel(a.inpatient, a.inpatient.indexOf(o ? o.staff : a.inpatient[0])))}${field("Ngày nghỉ (từ hôm nay trở đi)", sel([o ? o.day : a.future[0]]))}${field("Loại nghỉ", sel(S.leave_codes.map(c => `${c} · ${S.label[c]}`)))}</div>`
        + (o ? `<p><b>Người thay ca ${o.shift} ngày ${o.date}</b> (máy xếp người phù hợp nhất lên đầu)</p>` + table(["Người thay", "Kiểm tra", "Cọc", "Giờ kỳ này sau khi nhận", "Ghi chú"], o.cands.map(x => [x.staff, x.check, x.tier, x.hours, esc(x.notes)]))
          + field("Chọn người thay", radios("rppick", o.cands.map(x => x.staff).concat(["(chưa chọn, để ca trống)"]), 0)) : "") + btn("Áp dụng", { pri: true })
      : V.rpMode === 1 ? `<p class="cap">Dùng khi hai người thỏa thuận đổi trực trực tiếp với người xếp lịch. Người A đưa ca của mình cho người B. B có thể trả lại A một ca vào ngày khác, hoặc không trả ca. Nhân viên tự gửi yêu cầu trên app thì duyệt ở tab “Đổi ca chờ duyệt”.</p>
        <div class="cols">${field("Người A (đưa ca)", sel(a.inpatient))}${field("Ca của A muốn đổi", sel(a.future))}${field("Người B (nhận ca, chỉ người rảnh hoặc làm AD hôm đó)", sel(a.inpatient.slice(1)))}${field("Ca B trả lại cho A", sel(["Không trả ca"].concat(a.future)))}</div>
        <p><b>Bảng nhân viên đổi trực</b></p><p class="cap">Bảng hiện giờ kỳ này trước và sau khi đổi của A và B, kèm cảnh báo nếu ra ngoài khoảng cho phép.</p>${btn("Áp dụng", { pri: true })}`
        : `<p class="cap">Ghi một mã bất kỳ vào một ô của lịch đã chốt. Chỉ dùng khi hai tình huống trên không phù hợp.</p>
        <div class="cols three">${field("Nhân viên", sel(a.inpatient))}${field("Ngày cần sửa (từ hôm nay trở đi)", sel(a.future))}${field("Mã ca hoặc mã nghỉ mới ghi vào ô", sel(["nghỉ (xóa ô)"].concat(Object.keys(S.label))))}</div>${btn("Áp dụng", { pri: true })}`);
    const multi = `<p class="cap">Dùng khi một người nghỉ nhiều ngày liền. Máy ghi mã nghỉ cho cả khoảng ngày, rồi với mỗi ca D/N bị trống chọn một người thay phù hợp nhất (ít lỗi, cùng cọc, giờ gần định mức). Các ô khác của lịch giữ nguyên. Xem bảng trước/sau rồi mới áp dụng.</p>
      <div class="cols four">${field("Người xin nghỉ", sel(a.inpatient))}${field("Từ ngày", sel(a.future))}${field("Đến ngày", sel(a.future))}${field("Loại nghỉ", sel(S.leave_codes.map(c => `${c} · ${S.label[c]}`)))}</div>${btn("Máy đề xuất", { pri: true, toast: "Bản xem thử: app thật chạy máy đề xuất người thay rồi hiện bảng trước/sau." })}`;
    const ev = `<p class="cap">Ngày sự kiện (ví dụ khách phòng tổng thống) cần nhiều người hơn ngày thường. Thêm hoặc bỏ ngày sự kiện ở trang “Điều kiện xếp lịch”. Ở đây bổ sung người cho các ngày từ hôm nay trở đi còn thiếu; người bổ sung làm thêm giờ, phần thừa vào sổ nghỉ bù.</p>`
      + (a.gaps.length ? a.gaps.map(g => box(`<b>${g.day} · tua ${g.shift}: có ${g.have}/${g.need} người</b> (ngày sự kiện)`)).join("")
        : alert("info", "Không có ngày sự kiện nào còn thiếu người trong kỳ này." + (a.upcoming_events.length ? " Các ngày sự kiện đã đủ người: " + a.upcoming_events.join(", ") + "." : "")));
    const call = `<p class="cap">Khi đông bệnh nhân, người trực CN (gọi tại nhà) bị gọi vào làm ca N. Ghi nhận ở đây: ô đổi thành N, tô xanh, tính giờ như ca N; người đó vẫn là người CN của ngày và không tính vào số người tua N. Ghi nhận được cho hôm nay hoặc ngày đã qua của kỳ.</p>`
      + (a.called.length ? `<p><b>Đã ghi nhận trong ${a.period.label}: ${a.called.length} lần</b></p>` + a.called.map(x => `<div class="row-acts spread"><span>${x}</span>${btn("Bỏ ghi nhận", { sm: true })}</div>`).join("") : "")
      + (a.calls.length ? field("Ngày và người trực CN bị gọi vào", sel(a.calls.slice().reverse())) + field("Lý do (không bắt buộc, ghi vào nhật ký)", inp("vd. Đông sản phụ chuyển dạ")) + alert("ok", "Không có lỗi quy tắc bắt buộc mới.") + btn("Ghi nhận gọi vào trực N", { pri: true })
        : alert("info", "Chưa có ngày nào (từ đầu kỳ đến hôm nay) có người đang trực CN để ghi nhận."));
    return ph("Điều chỉnh sau chốt") + field("Kỳ đã chốt", sel(a.periods)) + `<p class="cap">${a.caption}</p>`
      + `<section class="box">${tabs("adj", [[`Đổi ca chờ duyệt (${sw.length})`, swTab], [`Nghỉ đã duyệt chưa điền (${vac.length})`, vacTab], ["Nghỉ đột xuất / đổi trực", rp],
        ["Nghỉ nhiều ngày (máy gợi ý người thay)", multi], [`Ngày sự kiện (${a.gaps.length})`, ev], ["CN bị gọi vào trực", call]])}</section>`
      + details(`Xem lịch ${a.period.label} (chỉ xem)`, legendHtml(`<span>✎ đổi sau chốt</span><span>Viền xanh = CN bị gọi vào làm N</span>`) + a.roster_html);
  };

  SC["nghi"] = () => {
    const pend = isSan() ? S.leaves_pending : [], done = isSan() ? S.leaves_done : [];
    return ph(`Yêu cầu nghỉ chờ duyệt (${pend.length})`, "Duyệt xong, nếu kỳ đã chốt thì ca bị trống chuyển sang “Điều chỉnh sau chốt” → “Nghỉ đã duyệt chưa điền”.")
      + (pend.length ? "" : alert("info", "Không có yêu cầu nào đang chờ. Yêu cầu mới sẽ hiện ở đây và có số trên menu."))
      + pend.map(r => box(`<div class="row-acts spread"><b>${r.staff} · ${r.code} ${esc(r.label)} · ${r.range}</b><span>${r.late ? pill("Gửi muộn", "late") : ""} <span class="cap">Gửi ${r.created}</span></span></div>
        <p class="cap">Lý do: ${esc(r.reason)} · Kỳ: ${r.period}</p>${r.affected ? `<p>Ca bị ảnh hưởng: ${r.affected}</p>` : ""}
        ${r.warnings.map(w => alert("warn", md(w))).join("")}${field(`Ghi chú cho ${r.staff} (không bắt buộc)`, inp())}
        <div class="row-acts">${btn("Duyệt", { pri: true, toast: `Bản xem thử: app thật duyệt nghỉ của ${r.staff} và báo cho ${r.staff}.` })}${btn("Từ chối", { toast: `Bản xem thử: app thật từ chối và báo cho ${r.staff}.` })}</div>`)).join("")
      + details(`Đã xử lý (${done.length})`, done.length ? table(["Mã NV", "Ngày", "Loại", "Kết quả", "Người duyệt", "Ghi chú"], done.map(r => [r.staff, r.range, r.code, r.status === "approved" ? "Đã duyệt" : "Từ chối", esc(r.decided_by), esc(r.note)])) : "");
  };

  SC["gio-thua"] = () => {
    if (!isSan()) return ph("Giờ thừa, nghỉ bù") + alert("info", "Chưa có kỳ nào được chốt. Nhập số dư đầu ở dưới nếu khoa đã có sổ ghi nợ từ trước.");
    const o = S.overtime, t = V.otDrafts ? o.drafts : o.locked;
    const late = t.rows.filter(r => r.overdue);
    if (!V.otPick) V.otPick = t.rows.slice(0, 3).map(r => r.staff);
    const who = t.rows[V.otWho] || t.rows[0];
    const tableHtml = table(["Mã NV", "Số dư đầu"].concat(t.cols, ["Quá hạn nghỉ bù"]), t.rows.map(r => [r.staff, plus(r.start)].concat(r.vals.map(v => v === null ? "–" : plus(v)), [r.overdue])), "num");
    return ph("Giờ thừa, nghỉ bù", `${assume()} Sổ ghi nợ giờ theo người. Dương: làm thừa giờ, được nghỉ bù (NB). Âm: còn nợ giờ.`)
      + alert("info", `<b>Cách tính:</b> thừa / thiếu của kỳ = giờ tính − giờ nghỉ bù (NB) − định mức. Định mức = số ngày làm việc của kỳ (trừ Chủ nhật, ngày lễ) × 8 giờ. Ngày NB tính giờ như ngày đi làm khi kiểm tra khoảng giờ của kỳ, nhưng trừ vào số dư. Số dư cuối kỳ = số dư đầu kỳ + thừa / thiếu + điều chỉnh tay. Giờ thừa năm X còn lại sau kỳ tháng ${o.deadline} năm X+1 được báo quá hạn (vào trước, ra trước). Khoa chưa xác nhận cách tính.`)
      + toggle("Tính cả kỳ Nháp (dự kiến)", V.otDrafts, 'data-act="otdrafts"')
      + `<div class="cols wide">${box(tableHtml + (late.length ? alert("warn", "Có giờ thừa quá hạn nghỉ bù: " + late.map(r => `${r.staff} ${r.overdue}`).join(", ") + ". Xếp nghỉ bù (NB), hoặc ghi điều chỉnh tay theo quyết định của khoa.") : ""))}
         ${box(field("Người trên biểu đồ (tối đa 5)", `<select multiple size="6" data-act="otpick">${t.rows.map(r => `<option ${V.otPick.includes(r.staff) ? "selected" : ""}>${r.staff}</option>`).join("")}</select>`, "Giữ Ctrl để chọn nhiều người.")
        + lineChart(t.rows.filter(r => V.otPick.includes(r.staff)).map(r => ({ name: r.staff, vals: r.vals })), t.cols))}</div>`
      + details("Chi tiết từng kỳ của một người", field("Mã NV", sel(t.rows.map(r => r.staff), V.otWho, 'data-act="otwho"'))
        + table(["Kỳ", "Số dư đầu kỳ", "Giờ tính", "Nghỉ bù (NB)", "Định mức", "Thừa / thiếu", "Điều chỉnh tay", "Số dư cuối kỳ"], who.detail.map(d => [d.period, d.start, d.hours, d.nb, d.quota, d.delta, d.adjust, d.end]), "num"))
      + `<div class="cols">${box(h2("Số dư đầu") + `<p class="cap">Số dư giờ thừa trước kỳ đã chốt đầu tiên (lấy từ sổ ghi nợ của khoa). Âm nếu còn nợ giờ. 0 = xóa.</p>` + field("Mã NV", sel(o.staff)) + field("Số giờ", inp("", "0", "number", 'min="-400" max="400"')) + field("Ghi chú", inp("vd. Theo sổ ghi nợ tháng 11/2026")) + btn("Lưu số dư đầu"))}
         ${box(h2("Điều chỉnh tay") + `<p class="cap">Cộng hoặc trừ số dư ở cuối một kỳ đã chốt, ví dụ quy ra tiền hoặc xóa giờ quá hạn theo quyết định của khoa. Bắt buộc ghi lý do.</p>` + field("Mã NV", sel(o.staff)) + field("Kỳ", sel(o.locked_periods)) + field("Số giờ (âm để trừ)", inp("", "0", "number")) + field("Lý do", inp("vd. Quy ra tiền 16h theo quyết định ngày …")) + btn("Thêm điều chỉnh"))}</div>`
      + (o.adjustments.length ? details(`Các điều chỉnh tay (${o.adjustments.length})`, o.adjustments.map(r => `<div class="row-acts spread"><span>${r.staff} · ${r.hours}h · ${esc(r.reason)}</span>${btn("Xóa", { sm: true })}</div>`).join("")) : "");
  };

  SC["nhan-su"] = () => {
    if (!isSan()) return ph("Danh sách nhân sự") + noPeriods();
    const s = S.staff, rows = s.rows, r = rows[V.staffPick] || rows[0];
    const kinds = Object.entries(s.kinds), [kk, kl] = kinds[V.staffKind] || kinds[0];
    const tbl = table(["Khối", "Mã NV", "Chức danh", "Loại", "Tua", "Cọc", "Tài khoản", "Năm vào làm"], rows.map(x => [esc(x.block), `<b>${x.code}</b>`, esc(x.title), esc(x.kind), x.tua, x.coc, esc(x.account), x.year]));
    const warns = s.remove_warn[r.code] || [];
    return ph("Danh sách nhân sự", "Danh sách nhân sự của từng kỳ lấy từ file Excel hoặc từ kỳ trước. Sửa ở kỳ Nháp; kỳ tạo sau nối tiếp danh sách của kỳ gần nhất. Thứ tự dòng quyết định tua và cọc: Lead mở đầu một tua, người nội trú sau Lead thuộc tua đó, lần lượt cọc 2, 3, 4.")
      + field("Kỳ Nháp", sel([s.period])) + box(tbl, "scroll")
      + `<section class="box">${tabs("ns", [["Sửa một người",
        field("Người", sel(rows.map(x => `${x.code} · ${x.kind}` + (x.coc ? ` · tua ${x.tua} cọc ${x.coc}` : "")), V.staffPick, 'data-act="staffpick"'))
        + `<div class="row-acts">${btn("↑ Lên một dòng", { toast: `Bản xem thử: app thật chuyển ${r.code} lên.` })}${btn("↓ Xuống một dòng", { toast: `Bản xem thử: app thật chuyển ${r.code} xuống.` })}</div>`
        + `<div class="cols">${field("Chức danh", inp("", r.title))}<div class="field end">${btn("Lưu chức danh")}</div></div>`
        + `<div class="cols">${field("Năm vào làm (để cộng phép thâm niên)", inp("", r.year || new Date(S.today).getFullYear(), "number"))}<div class="field end">${btn("Lưu năm vào làm")}</div></div>`
        + box(`<b>Bỏ ${r.code} khỏi danh sách của ${s.period.split(" · ")[0]}</b>${warns.map(w => `<p>${md(w)}</p>`).join("")}${check(`Tôi muốn bỏ ${r.code} khỏi danh sách của kỳ này.`)}${btn(`Bỏ ${r.code}`, { dis: true })}`, "danger")],
        ["Thêm người", field("Loại", sel(kinds.map(x => x[1]), V.staffKind, 'data-act="staffkind"'))
          + (s.suggest[kk] ? "" : alert("warn", "Bộ quy tắc của khoa không còn mã nào cho loại này (ví dụ dự phòng chỉ có OUT4, OUT5). Nhờ nhóm sửa bộ quy tắc nếu khoa cần thêm."))
          + `<div class="cols">${field("Mã NV", inp("", s.suggest[kk] || ""), "Mã giả lập, không dùng tên thật. Mã quyết định loại nhân sự theo bộ quy tắc của khoa (ví dụ NV13 là nội trú).")}${field("Chức danh", inp("vd. Hs"))}</div>`
          + field("Thêm vào sau dòng", sel(["(đầu danh sách)"].concat(rows.map(x => x.code)), rows.length), "Thành viên nội trú thêm sau Lead hoặc sau thành viên của tua muốn vào.")
          + btn("Thêm người", { pri: true }) + `<p class="cap">Sau khi thêm, gán tài khoản cho mã mới ở trang quản trị “Gán vai trò” (nếu người đó cần xem lịch).</p>`]])}</section>`;
  };

  SC["excel"] = () => {
    const ps = periods();
    return ph("Nhập / xuất Excel")
      + box(h2("Tải lịch về máy") + (ps.length ? field("Kỳ", sel(ps.map(p => `${p.label} · ${p.locked ? "Đã chốt" : "Nháp"}`)))
        + `<div class="row-acts">${btn("Tải file Excel", { pri: true, toast: "Bản xem thử: app thật tải file Excel đúng mẫu của khoa." })}${btn("Tải bảng dài (.csv)", { toast: "Bản xem thử: app thật tải file .csv." })}</div>
        <p class="cap">Excel: đúng mẫu của khoa, thêm sheet Kiem_tra (lỗi, cảnh báo), Thong_ke (giờ, số ca, số lần CN bị gọi) và Ghi_no (sổ giờ thừa, nghỉ bù). Kỳ Nháp có chữ NHAP ở tên file.</p>
        <p class="cap">CSV: mỗi dòng một người một ngày (mã ca, giờ, nghỉ, ngày lễ, ghi chú), để KHTH đọc bằng Excel hoặc phần mềm khác. <b>Chưa phải định dạng nhập SAP</b>: KHTH chưa gửi định dạng.</p>` : alert("info", "Chưa có kỳ nào.")))
      + box(h2("Tải file lên để tạo kỳ mới") + `<label class="drop" tabindex="0">Kéo file vào đây hoặc bấm để chọn file<small>File .xlsx đúng mẫu của khoa (tối đa 5 MB, chỉ dữ liệu giả lập)</small></label>
        <div class="row-acts">${btn("Tạo kỳ từ file", { pri: true, dis: true })}${btn("Tải file mẫu giả lập", { toast: "Bản xem thử: app thật tải vao_binh_thuong.xlsx." })}</div>`);
  };

  SC["dieu-kien"] = () => {
    if (!isSan()) return ph("Điều kiện xếp lịch") + alert("info", `Bản xem thử chỉ có dữ liệu điều kiện của ${A.dept(S.dept).label}. Bộ quy tắc của lịch này: ${esc(dept().rs_name)} (v${dept().rs_version}).`);
    const r = S.rules, groups = [...new Set(r.params.map(x => x.group))], changed = r.params.filter(x => x.changed), cov = r.cov;
    return ph("Điều kiện xếp lịch", `Bộ quy tắc gốc của khoa: <b>${esc(r.name)}</b> (v${r.version}). Bạn chỉnh các điều kiện dưới đây cho riêng khoa mình; bộ quy tắc gốc không đổi. Cột “Gốc” là giá trị của bộ quy tắc.`)
      + (r.updated && r.n_custom ? alert("info", `Khoa đang chỉnh ${r.n_custom} điều kiện so với bộ gốc · lần sửa cuối ${r.updated.updated} bởi ${esc(r.updated.by)}.`) : "")
      + alert("warn", "Điều kiện mới áp dụng cho <b>mọi kỳ</b> của khoa, kể cả khi kiểm tra kỳ đã chốt. Sau khi đổi, mở kỳ Nháp và bấm “Xếp lịch giúp tôi” để máy xếp lại theo điều kiện mới.")
      + box(groups.map(g => `<h2>${esc(g)}</h2><div class="cols">${r.params.filter(x => x.group === g).map(x => {
        const help = `${esc(x.help)} Gốc: ${x.bool ? (x.base ? "bật" : "tắt") : x.base}.`;
        return x.bool ? `<div class="field">${toggle(esc(x.label) + (x.changed ? " ✎" : ""), x.value)}<small>${help}</small></div>`
          : field(esc(x.label) + (x.changed ? " ✎" : ""), inp("", x.value, "number", `min="${x.min ?? ""}" max="${x.max ?? ""}"`), help);
      }).join("")}</div>`).join("") + btn("Lưu điều kiện", { pri: true, toast: "Bản xem thử: app thật lưu điều kiện rồi nhắc mở kỳ Nháp và bấm Xếp lịch." }))
      + (changed.length ? box(h2("Đang khác bộ gốc") + table(["Điều kiện", "Gốc", "Khoa đang dùng"], changed.map(x => [esc(x.label), x.base, x.value])) + btn("↩ Khôi phục toàn bộ về bộ gốc")) : "")
      + box(h2("Ngày lễ của khoa") + `<p class="cap">Ngày lễ không tính vào định mức giờ và cần tối thiểu 1 điều dưỡng nội trú làm AD như Chủ nhật. Máy còn đọc ngày lễ từ cột tô tím hồng trong file Excel. Kỳ tạo sau khi thêm được tô cột ngày lễ; file Excel tải về của mọi kỳ đều tô cột này. Cách tính giờ ngày lễ (công, dư giờ) chờ khoa trả lời.</p>`
        + (r.holidays.length ? r.holidays.map(h => `<div class="row-acts spread"><span>${h.day}${h.name ? " · " + esc(h.name) : ""}</span>${btn("Bỏ", { sm: true })}</div>`).join("") : `<p class="cap">Khoa chưa nhập ngày lễ nào.</p>`)
        + `<div class="cols">${field("Ngày lễ", inp("", ""))}${field("Tên (không bắt buộc)", inp("vd. Tết Dương lịch"))}</div>${btn("Thêm ngày lễ")}`)
      + box(h2("Ngày sự kiện (cần thêm người)") + `<p class="cap">Ngày có sự kiện phát sinh (ví dụ khách phòng tổng thống) cần nhiều người hơn ngày thường (${cov.D_per_day}D + ${cov.N_per_day}N). Kỳ Nháp: bấm Xếp lịch lại. Kỳ đã chốt: bổ sung người ở “Điều chỉnh sau chốt” → “Ngày sự kiện”. Số người ngày sự kiện do khoa đặt ${assume()} (khoa nói tối thiểu 4D + 4N, chưa rõ so với ngày thường).</p>`
        + (r.events.length ? r.events.map(e => `<div class="row-acts spread"><span>${e.day} · cần ${e.d}D + ${e.n}N${e.note ? " · " + esc(e.note) : ""}</span>${btn("Bỏ", { sm: true })}</div>`).join("") : `<p class="cap">Chưa có ngày sự kiện nào.</p>`)
        + `<div class="cols three">${field("Ngày", inp("", ""))}${field("Số người tua D", inp("", cov.D_per_day + 1, "number"))}${field("Số người tua N", inp("", cov.N_per_day + 1, "number"))}</div>${field("Ghi chú (không bắt buộc)", inp("vd. Khách phòng tổng thống"))}${btn("Lưu ngày sự kiện")}`);
  };

  // =============== Nhân viên ===============
  const sv = () => S.staff_views[A.state.user];
  const myCode = () => (A.assignment() || {}).staff;
  function needCode() {
    if (!myCode()) return alert("info", "Tài khoản chưa được gán mã nhân viên trong lịch của khoa này. Nhờ quản trị gán mã NV.");
    if (!sv()) return alert("info", "Chưa có kỳ nào được chốt. Lịch sẽ hiện ở đây sau khi người xếp lịch chốt.");
    return "";
  }
  const lockedPs = () => S.periods.filter(p => p.locked);
  const periodSel = (key, cur) => field("Kỳ", sel(lockedPs().map(p => sv().periods[p.id].label), lockedPs().findIndex(p => p.id === cur), `data-act="${key}"`));

  SC["lich-cua-toi"] = () => {
    const acc = A.acc(A.state.user), nc = needCode();
    if (nc) return ph("Lịch của tôi") + `<p class="cap">${esc(acc.display)}</p>` + nc;
    const v = sv(), pid = V.myPid ?? S.view_period, pp = v.periods[pid];
    V.myPid = pid;
    const today = pp.days.findIndex(d => d.d === S.today_label);
    const pi = V.myDay ?? (today >= 0 ? today : 0), day = pp.days[pi];
    return ph("Lịch của tôi") + `<p class="cap">${esc(acc.display)}</p>`
      + (v.notices.length ? `<div class="sc-bell"><div class="row-acts spread"><b>${v.notices.length} thông báo mới</b>${btn("Đã xem", { sm: true, toast: "Bản xem thử: app thật đánh dấu đã xem." })}</div>${v.notices.map(n => `<p>${esc(n.text)} <span class="sc-sub">${n.at}</span></p>`).join("")}</div>` : "")
      + periodSel("mypid", pid) + kpis(v.kpis)
      + `<div class="cols mine"><div>${pp.calendar}<div class="sc-legend"><span>Viền đậm: hôm nay</span><span>Mờ: đã qua</span><span>✎ đổi sau chốt</span></div>
        ${field("Chọn một ngày", sel(pp.days.map(d => `${d.d} · ${d.c || "nghỉ"}`), pi, 'data-act="myday"'))}
        ${box(`<b>${day.d} · ${chip(day.c)} ${esc(day.label)}</b>` + (day.past ? `<p class="cap">Ngày đã qua hoặc là hôm nay, không gửi yêu cầu được.</p>`
          : `<div class="row-acts">${btn("Xin nghỉ ngày này", { go: "#/nv/yeu-cau" })}${btn("Đổi ca", { go: "#/nv/yeu-cau", dis: !["D", "N"].includes(day.c), title: ["D", "N"].includes(day.c) ? "" : "Chỉ đổi được ca D hoặc N." })}</div>`))}</div>
        <div>${h2("Các ca sắp tới (14 ngày)")}${v.upcoming.length ? table(["Ngày", "Ca", "Giờ", "Cùng tua", "Đã điều chỉnh"], v.upcoming.map(r => [r.day, chip(r.code), r.time, r.mates, r.adj])) : alert("info", "Không có ca nào trong 14 ngày tới.")}
        ${btn("Thêm vào lịch điện thoại (.ics)", { toast: `Bản xem thử: app thật tải lich_truc_${v.code}.ics.` })}
        ${v.ot_line ? `<p class="sc-sub">${v.ot_line} ${assume()}</p>` : ""}${v.called.length ? `<p class="cap">CN bị gọi vào làm N: ${v.called.join(", ")}.</p>` : ""}</div></div>`;
  };

  SC["yeu-cau"] = () => {
    const nc = needCode();
    if (nc) return ph("Yêu cầu của tôi") + nc;
    const v = sv(), b = v.balance;
    const leave = alert("info", md(v.deadline.replace(/: (\d\d\/\d\d\/\d{4})/, ": **$1**")))
      + `<p class="sc-sub">Phép năm ${b.year}: được <b>${b.total}</b> ngày (${esc(b.why)}), đã dùng hoặc đã xếp <b>${b.used}</b>, còn <b>${b.left}</b>${b.pending ? `, đang chờ duyệt ${b.pending}` : ""}. ${assume()}</p>`
      + box(`<div class="cols">${field("Từ ngày", inp("", v.leave_from))}${field("Đến ngày", inp("", v.leave_from))}</div>${field("Loại nghỉ", sel(S.leave_codes.map(c => `${c} · ${S.label[c]}`)))}${field("Lý do", `<textarea placeholder="vd. Về quê"></textarea>`)}${btn("Gửi yêu cầu nghỉ", { pri: true, toast: "Bản xem thử: app thật gửi yêu cầu nghỉ cho người xếp lịch." })}`)
      + h2("Đã gửi") + (v.my_leaves.length ? v.my_leaves.map(r => box(`<div class="row-acts spread"><div><b>${r.code} · ${r.range}</b> ${r.late ? pill("Gửi muộn", "late") : ""} ${pill(...r.status)}<div class="sc-sub">Gửi ${r.created}${r.note ? " · Ghi chú: " + esc(r.note) : ""}</div></div>${r.pending ? btn("Rút", { sm: true }) : ""}</div>`)).join("") : alert("info", "Bạn chưa gửi yêu cầu nghỉ nào."));
    const swap = (v.gives.length ? box(field("Ca của tôi", sel(v.gives)) + field("Đồng nghiệp", sel(v.peers)) + field(`Ngày tôi nhận lại ca của ${v.peer0}`, sel(v.takes)) + field("Lý do", inp("vd. Đi khám bệnh")) + btn(`Gửi cho ${v.peer0}`, { pri: true, toast: `Bản xem thử: app thật gửi cho ${v.peer0}. Sau khi ${v.peer0} đồng ý, người xếp lịch sẽ duyệt.` }))
      : alert("info", "Bạn không còn ca D/N nào sắp tới trong lịch đã chốt."))
      + h2("Đã gửi") + (v.my_swaps.length ? v.my_swaps.map(r => box(`<div class="row-acts spread"><div><b>${esc(r.what)}</b> ${pill(...r.status)}<div class="sc-sub">${r.step}</div></div>${r.open ? btn("Rút", { sm: true }) : r.approved ? btn("Phiếu đổi trực", { sm: true }) : ""}</div>`)).join("") : alert("info", "Bạn chưa gửi yêu cầu đổi ca nào."));
    const asks = v.asks.length ? v.asks.map(r => box(`<b>${r.from} nhờ bạn ${r.what}</b> ${pill("Chờ bạn trả lời", "info")}${r.diff}<p class="cap">Lý do của ${r.from}: “${esc(r.reason)}” · Sau khi bạn đồng ý, người xếp lịch duyệt lần cuối.</p>`
      + (r.ok ? `<p class="cap">Giờ kỳ này của bạn sau khi nhận: ${r.h_after}h.</p>` : alert("warn", `Nhận ca này, giờ kỳ này của bạn thành <b>${r.h_after}h</b> (ngoài ${r.lo}–${r.hi}h).`))
      + `<div class="row-acts">${btn("Từ chối", { toast: `Bản xem thử: app thật từ chối và báo cho ${r.from}.` })}${btn("Đồng ý", { pri: true, toast: "Bản xem thử: app thật chuyển yêu cầu sang người xếp lịch duyệt." })}</div>`)).join("") : alert("info", "Không có đồng nghiệp nào đang nhờ bạn.");
    const prefs = alert("info", "Nguyện vọng <b>không phải đơn nghỉ</b>: máy cố xếp theo khi xếp lịch, nhưng không bảo đảm, vì quy tắc của khoa (đủ người mỗi tua, Lead, cọc…) luôn được ưu tiên. Cần chắc chắn được nghỉ thì gửi ở tab “Xin nghỉ”.")
      + field("Kỳ", sel(v.pref_periods, v.pref_pick))
      + (v.pref_days.length ? `<p class="cap">Đã gửi <b>${v.prefs.length}/${v.pref_limit}</b> nguyện vọng cho kỳ này. Gửi lại cùng một ngày thì nguyện vọng cũ được thay.</p>`
        + box(`<div class="cols">${field("Ngày", sel(v.pref_days))}${field("Nguyện vọng", sel(Object.values(S.pref_kinds)))}</div>${field("Ghi chú (không bắt buộc)", inp("vd. Đưa con đi tiêm"))}${btn("Gửi nguyện vọng", { pri: true })}`)
        : `<p class="cap">Kỳ này đã chốt: không gửi hoặc rút nguyện vọng được nữa. Dưới đây là kết quả.</p>`)
      + h2("Nguyện vọng của tôi") + (v.prefs.length ? v.prefs.map(r => box(`<div class="row-acts spread"><div><b>${r.day} · ${esc(r.kind)}</b> ${pill("Chờ xếp lịch", "wait")}<div class="sc-sub">${r.note ? "Ghi chú: " + esc(r.note) : ""}</div></div>${btn("Rút", { sm: true })}</div>`)).join("") : alert("info", "Bạn chưa gửi nguyện vọng nào cho kỳ này."));
    return ph("Yêu cầu của tôi") + `<section class="box">${tabs("rq", [["Xin nghỉ", leave], ["Đổi ca", swap], [`Đồng nghiệp hỏi tôi (${v.asks.length})`, asks], ["Nguyện vọng ca", prefs]])}</section>`;
  };

  SC["lich-ca-khoa"] = () => {
    const nc = needCode();
    if (nc) return ph("Lịch cả khoa", "Lịch đã chốt, chỉ xem. Dòng của bạn tô vàng.") + nc;
    const v = sv(), pid = V.teamPid ?? S.view_period, draft = S.periods.find(p => !p.locked);
    V.teamPid = pid;
    return ph("Lịch cả khoa", "Lịch đã chốt, chỉ xem. Dòng của bạn tô vàng.") + periodSel("teampid", pid)
      + (draft ? `<p class="cap">${draft.label} chưa chốt. Lịch sẽ hiện ở đây sau khi người xếp lịch chốt.</p>` : "")
      + legendHtml("<span>✎ đổi sau chốt</span>") + v.periods[pid].team + `<p class="cap">Trên điện thoại: vuốt ngang trong bảng để xem các ngày khác.</p>`;
  };

  SC["gio-cua-toi"] = () => {
    const nc = needCode();
    if (nc) return ph("Giờ, phép của tôi") + nc;
    const v = sv();
    return ph("Giờ, phép của tôi") + kpis(v.hours_kpis.map((k, i) => [k[0] + (i < 2 ? " " + assume() : ""), k[1], k[2], k[3]]))
      + `<p class="cap">Phép năm: ${esc(v.balance.why)}.</p>`
      + (v.hours_rows.length ? box(lineChart([{ name: "Số dư (giờ)", vals: v.hours_rows.map(r => r.end_n) }], v.hours_rows.map(r => r.period)))
        + table(["Kỳ", "Số dư đầu", "Giờ tính", "Nghỉ bù (NB)", "Định mức", "Thừa / thiếu", "Điều chỉnh", "Số dư cuối"], v.hours_rows.map(r => [r.period, r.start, r.hours, r.nb, r.quota, r.delta, r.adjust, r.end]), "num")
        + `<p class="cap">Thừa / thiếu của kỳ = giờ tính − giờ nghỉ bù (NB) − định mức. Số dư cuối kỳ = số dư đầu kỳ + thừa / thiếu + điều chỉnh của người xếp lịch. Chỉ tính các kỳ đã chốt. Khoa chưa xác nhận cách tính.</p>`
        : alert("info", "Chưa có kỳ nào được chốt có tên bạn."));
  };

  // =============== Quản trị ===============
  const rsLabel = d => `${d.rs_name} (v${d.rs_version})` + (d.rs_template ? " · mẫu" : d.rs_unconfirmed ? " · giả lập" : "");
  SC["khoa"] = () => {
    const ds = S.depts, q = V.deptQ.trim().toLowerCase(), shown = ds.filter(d => d.label.toLowerCase().includes(q));
    const noXep = ds.filter(d => !d.xep).map(d => d.label);
    return ph("Các khoa trong bệnh viện", "Tình hình lịch trực của mọi khoa. Mỗi khoa có bộ quy tắc riêng; khoa chưa khảo sát dùng bộ giả lập hoặc bộ mẫu cho đến khi phỏng vấn xong.")
      + field("Tìm khoa", inp("Gõ một phần tên khoa", V.deptQ, "search", 'data-act="deptq"'))
      + kpis([["Số khoa", String(new Set(ds.map(d => d.khoa)).size), `${ds.length} lịch theo chức danh`, ""],
        ["Có lịch kỳ hiện tại", `${ds.filter(d => d.cur !== "Chưa có").length}/${ds.length}`, "lịch đã có kỳ chứa hôm nay", ""],
        ["Quy tắc chưa xác nhận", String(ds.filter(d => d.rs_unconfirmed).length), "bộ giả lập hoặc mẫu, lịch chỉ để thử", ds.some(d => d.rs_unconfirmed) ? "warn" : ""],
        ["Yêu cầu đang chờ duyệt", String(ds.reduce((a, d) => a + d.pending, 0)), "nghỉ và đổi ca, cả bệnh viện", ""]])
      + `<div id="deptTable">${box(table(["Khoa", "Chức danh", "Bộ quy tắc", "Kỳ hiện tại", "Kỳ sau", "Người xếp lịch", "Người xem", "Chờ duyệt"], shown.map(d => [esc(d.khoa), d.cd_label, esc(rsLabel(d)), d.cur, d.next, d.xep, d.xem, d.pending])) + (shown.length ? "" : alert("info", "Không có khoa nào khớp. Xóa ô tìm kiếm để xem tất cả.")), "scroll")}</div>`
      + (noXep.length ? alert("warn", "Chưa có người xếp lịch: " + noXep.join(", ") + ". Gán vai trò XEP_LICH ở trang “Gán vai trò”.") : "")
      + `<div class="cols">${box(h2("Thêm khoa") + field("Tên khoa", inp("vd. Khoa Mắt (giả lập)")) + field("Chức danh của lịch", sel(Object.values(S.chuc_danh)), "Mỗi khoa có thể có lịch riêng cho Bác sĩ, Điều dưỡng, Dược sĩ. Thêm từng lịch một.") + field("Bộ quy tắc", sel(S.rulesets.map(r => r.label), Math.max(0, S.rulesets.findIndex(r => r.template)))) + btn("Thêm khoa", { pri: true }))}
        ${box(h2("Đổi bộ quy tắc của khoa") + field("Khoa", sel(ds.map(d => d.label))) + field("Bộ quy tắc mới", sel(S.rulesets.map(r => r.label))) + `<p class="cap">Áp dụng cho mọi kỳ của khoa, kể cả khi kiểm tra kỳ đã chốt. Nên đổi trước khi xếp kỳ mới.</p>` + btn("Đổi bộ quy tắc"))}</div>`
      + details("Các bộ quy tắc có trong hệ thống", S.rulesets.map(r => `<div class="rs"><b>${esc(r.label)}</b> · file <code>rulesets/${r.id}.json</code><br>${md(r.status)}<br>Đang dùng: ${r.used.length ? esc(r.used.join(", ")) : "chưa khoa nào"}${r.diff.length ? `<ul>${r.diff.map(x => `<li>${md(x)}</li>`).join("")}</ul>` : ""}</div>`).join("")
        + `<p class="cap">Thêm bộ quy tắc cho khoa mới: sao chép file mẫu trong thư mục rulesets/, sửa theo kết quả phỏng vấn khoa, rồi chọn ở ô “Đổi bộ quy tắc”.</p>`);
  };
  SC["tai-khoan"] = () => {
    const ds = Object.fromEntries(S.depts.map(d => [d.id, d.label]));
    return ph("Tài khoản") + box(h2("Tạo tài khoản") + `<div class="cols">${field("Tên đăng nhập", inp("vd. nv13.demo"))}${field("Tên hiển thị", inp("vd. Điều dưỡng NV13 (giả lập)"))}</div>` + btn("Tạo tài khoản", { pri: true, toast: "Bản xem thử: app thật tạo tài khoản và hiện mật khẩu một lần." }))
      + h2("Danh sách") + box(table(["Tên đăng nhập", "Tên hiển thị", "Vai trò", "Trạng thái", ""], S.accounts.map(a => {
        const roles = a.admin ? "Quản trị" : A.assigns(a.user).map(x => `${esc(ds[x.dept] || x.dept)} · ${x.role}`).join(", ") || "–";
        const state = !a.active ? pill("Đã tắt", "draft") : a.locked ? pill("Bị khóa", "no") : pill("Đang bật", "lock");
        return [`<b>${a.user}</b>`, esc(a.display), `<span class="roles">${roles}</span>`, state, a.admin ? "" : `<span class="nowrap">${a.locked ? btn("Mở khóa", { sm: true }) : ""}${btn("Đặt lại mật khẩu", { sm: true, toast: `Bản xem thử: app thật tạo mật khẩu mới cho ${a.user} (chỉ hiện một lần).` })}${btn(a.active ? "Tắt" : "Bật", { sm: true })}</span>`];
      })), "scroll");
  };
  SC["gan-vai-tro"] = () => {
    const accs = S.accounts.filter(a => !a.admin).map(a => a.user), ds = S.depts, names = Object.fromEntries(ds.map(d => [d.id, d.label]));
    const codes = S.staff.rows.map(r => r.code);
    return ph("Gán vai trò", "Một người có thể có vai trò ở nhiều khoa. Vai trò tính riêng cho từng khoa.")
      + box(`<div class="cols four">${field("Tài khoản", sel(accs))}${field("Khoa", sel(ds.map(d => d.label)))}${field("Vai trò", sel(S.roles))}${field("Mã NV trong lịch", sel(["– Không có –"].concat(codes)))}</div><p class="cap">Mã đã gán cho người khác trong cùng khoa không hiện trong danh sách.</p>${btn("Gán", { pri: true })}`)
      + box(table(["Tài khoản", "Khoa", "Vai trò", "Mã NV", ""], S.assigns.map(a => [a.user, esc(names[a.dept] || a.dept), a.role, a.staff || "–", btn("Bỏ khỏi khoa", { sm: true, act: `unassign:${a.user}:${a.dept}` })])), "scroll");
  };
  SC["du-lieu"] = () => ph("Sao lưu dữ liệu", `Toàn bộ dữ liệu của app (khoa, tài khoản, kỳ lịch, yêu cầu, nhật ký) nằm trong một file CSDL trên máy này: <code>${esc(S.data_page.db)}</code>. Chỉ dữ liệu giả lập; không đưa file này lên GitHub hay dịch vụ ngoài.`)
    + box(h2("Tải file sao lưu") + `<p class="cap">Nên tải trước và sau mỗi buổi thử với người dùng. File .db mở lại được bằng nút “Khôi phục” bên dưới.</p>` + btn("Tải file sao lưu (.db)", { pri: true, toast: "Bản xem thử: app thật tải file sao lưu .db." }))
    + box(h2("Khôi phục từ file sao lưu") + alert("warn", "Khôi phục <b>thay toàn bộ</b> dữ liệu hiện tại bằng dữ liệu trong file. Máy tự sao lưu dữ liệu hiện tại trước (xem danh sách bên dưới). Mọi người, kể cả bạn, phải đăng nhập lại.") + `<label class="drop" tabindex="0">Chọn file sao lưu<small>File sao lưu (.db, tối đa 5 MB)</small></label>` + check("Tôi hiểu dữ liệu hiện tại sẽ được thay bằng file này.") + btn("Khôi phục", { dis: true }))
    + box(h2("Đặt lại dữ liệu demo") + `<p class="cap">Xóa toàn bộ dữ liệu, tạo lại khoa, tài khoản demo (mật khẩu “demo”) và các kỳ lịch giả lập như lúc mới cài. Máy tự sao lưu dữ liệu hiện tại trước. Mất khoảng 20–30 giây.</p>` + field("Gõ DAT LAI để xác nhận", inp("", "", "text", 'data-act="resetword"')) + `<button class="btn" id="resetBtn" disabled data-toast="Bản xem thử: không đặt lại dữ liệu.">Đặt lại dữ liệu demo</button>`, "danger")
    + details("Bản tự sao lưu trước khi khôi phục / đặt lại", `<p class="cap">Chưa có bản nào.</p><p class="cap">Giữ ${S.data_page.keep} bản mới nhất trong thư mục sao lưu tự động.</p>`);

  // =============== Tài khoản của tôi ===============
  SC["toi"] = () => {
    const a = A.acc(A.state.user);
    return ph("Tài khoản của tôi", `${esc(a.display)} · tên đăng nhập <b>${a.user}</b> · phiên hết hạn lúc ${A.state.expires}`)
      + box('<form onsubmit="return false">' + h2("Đổi mật khẩu") + field("Mật khẩu hiện tại", inp("", "", "password", 'autocomplete="current-password"')) + field("Mật khẩu mới", inp("", "", "password", 'autocomplete="new-password"'), `Ít nhất ${S.min_password} ký tự, không chứa tên đăng nhập, khác mật khẩu hiện tại.`) + field("Nhập lại mật khẩu mới", inp("", "", "password", 'autocomplete="new-password"')) + btn("Đổi mật khẩu", { pri: true }) + "</form>")
      + `<p class="cap">Bản dùng thử: tài khoản demo dùng chung mật khẩu “demo”. Đổi mật khẩu trước buổi thử nếu dùng chung máy.</p>`
      + box(h2("Đăng xuất khỏi các nơi khác") + `<p class="cap">Dùng khi bạn đã đăng nhập ở máy hoặc trình duyệt khác và quên đăng xuất. Phiên đang dùng ở đây vẫn giữ.</p>` + btn("Đăng xuất các nơi khác", { toast: "Không có nơi nào khác đang đăng nhập." }));
  };

  // =============== Chọn khoa (bước 1, 2) ===============
  function chooseHtml() {
    const asg = A.assigns(A.state.user);
    if (!asg.length) return ph("Chọn khoa để làm việc") + alert("info", "Tài khoản chưa được gán vào khoa nào. Nhờ quản trị gán khoa và vai trò.") + `<button class="btn" data-logout>Đăng xuất</button>`;
    const mine = Object.fromEntries(asg.map(a => [a.dept, a]));
    const units = {};
    asg.forEach(a => { const k = A.dept(a.dept).khoa; units[k] = S.depts.filter(d => d.khoa === k).sort((x, y) => Object.keys(S.chuc_danh).indexOf(x.cd) - Object.keys(S.chuc_danh).indexOf(y.cd)); });
    const xepIn = k => units[k].filter(d => (mine[d.id] || {}).role === A.XEP);
    if (A.state.khoa && units[A.state.khoa]) {
      const k = A.state.khoa;
      return ph(esc(k), "Bước 2/2 · Chọn lịch. Mỗi chức danh có lịch và quy tắc riêng.") + `<div class="cards">` + units[k].map(d => {
        const a = mine[d.id];
        if (!a) return `<section class="card locked"><h2>${d.cd_label}</h2>${pill("Chưa có quyền", "draft")}<p class="cap">Bạn chưa được gán vào lịch này. Nhờ quản trị gán vai trò ở trang “Gán vai trò”.</p><button class="btn" disabled>Chưa có quyền</button></section>`;
        const cur = d.cur_period;
        return `<section class="card"><h2>${d.cd_label}</h2><p>${pill(S.role_label[a.role] || a.role, a.role === A.XEP ? "info" : "draft")} ${d.rs_unconfirmed ? pill(d.rs_template ? "Quy tắc mẫu" : "Quy tắc giả lập", "wait") : ""}</p>
          <p class="cap">Mã trong lịch: <b>${a.staff || "–"}</b></p><p class="cap">Kỳ hiện tại: ${cur ? `<b>${cur.label}</b> · ${cur.locked ? "Đã chốt" : "Nháp"}` : "chưa có"}</p>
          ${a.role === A.XEP && d.has_periods ? `<p class="cap">${d.wait_swaps} đổi ca, ${d.wait_leaves} yêu cầu nghỉ đang chờ bạn</p>` : ""}
          <button class="btn ${a.role === A.XEP ? "pri" : ""}" data-act="enter:${d.id}">Vào lịch ${d.cd_label}</button></section>`;
      }).join("") + `</div><button class="btn ghost" data-act="backkhoa">← Chọn khoa khác</button>`;
    }
    let names = Object.keys(units).sort((a, b) => (!xepIn(a).length - !xepIn(b).length) || (!units[a].some(d => d.has_periods) - !units[b].some(d => d.has_periods)) || a.localeCompare(b, "vi"));
    const many = names.length > 6;
    if (many && V.chooseQ) names = names.filter(k => k.toLowerCase().includes(V.chooseQ.toLowerCase()));
    return ph("Chọn khoa để làm việc", `Bước 1/2 · Bạn có vai trò ở ${Object.keys(units).length} khoa. Chọn khoa, rồi chọn lịch Điều dưỡng, Bác sĩ (hoặc Dược sĩ với Khoa Dược) ở bước sau. Đổi khoa bất cứ lúc nào bằng nút “Đổi khoa”.`)
      + (many ? field("Tìm khoa", inp("Gõ một phần tên khoa", V.chooseQ, "search", 'data-act="chooseq"')) : "")
      + (names.length ? "" : alert("info", "Không có khoa nào khớp. Xóa ô tìm kiếm để xem tất cả."))
      + `<div class="cards">` + names.map(k => {
        const wait = xepIn(k).filter(d => d.has_periods).reduce((s, d) => s + d.wait_swaps + d.wait_leaves, 0);
        return `<section class="card"><h2>${esc(k)}</h2><p class="pills">${units[k].map(d => { const a = mine[d.id]; return a ? pill(`${d.cd_label} · ${S.role_label[a.role] || a.role}`, a.role === A.XEP ? "info" : "draft") : pill(`${d.cd_label} · chưa có quyền`, "draft"); }).join(" ")}</p>
          <p class="cap">${units[k].length} lịch theo chức danh${wait ? ` · <b>${wait} việc đang chờ bạn</b>` : "."}</p><button class="btn ${xepIn(k).length ? "pri" : ""}" data-act="khoa:${esc(k)}">Chọn khoa</button></section>`;
      }).join("") + `</div><button class="btn ghost" data-logout>Đăng xuất</button>`;
  }

  // Thông tin thanh bên như sidebar() của app
  function sideInfo(role) {
    const a = A.acc(A.state.user);
    if (role === "admin") return { name: a.display, lines: ["Quản trị hệ thống"], switchLich: false, switchKhoa: false };
    const d = A.dept(A.state.dept), x = A.assignment();
    const mine = A.assigns(A.state.user);
    const nKhoa = new Set(mine.map(m => A.dept(m.dept).khoa)).size, nHere = mine.filter(m => A.dept(m.dept).khoa === d.khoa).length;
    return { name: a.display, lines: [`${d.khoa} · lịch ${d.cd_label} · ${S.role_label[x.role] || x.role}` + (x.staff ? ` · Mã: ${x.staff}` : ""),
      `Bộ quy tắc: ${d.rs_name} (v${d.rs_version})` + (d.rs_n_custom ? ` · khoa chỉnh ${d.rs_n_custom} điều kiện` : "")],
      switchLich: nHere > 1, switchKhoa: nKhoa > 1, expires: A.state.expires };
  }

  // Gắn xử lý sau khi màn đã vào trang
  function after(page, root) {
    root.querySelectorAll("[data-act]").forEach(el => {
      const [k, ...arg] = el.dataset.act.split(":");
      const on = (ev, fn) => el.addEventListener(ev, fn);
      const re = () => A.rerender();
      ({
        open: () => on("click", () => { V.xepPid = +arg[0]; location.hash = "#/xep/xep-lich"; }),
        xeppid: () => on("change", () => { V.xepPid = periods()[+el.value].id; re(); }),
        kymode: () => on("change", () => { V.kyMode = +el.value; re(); }),
        solve: () => on("click", () => { el.disabled = true; el.textContent = "Đang xếp lịch…"; setTimeout(() => { V.solved[V.xepPid] = true; V.edits[V.xepPid] = 0; re(); }, 700); }),
        save: () => on("click", () => A.toast(`Bản xem thử: không lưu. App thật lưu ${root.querySelector("#dirtyN").textContent} ô vào bản nháp; nhân viên chưa thấy thay đổi.`)),
        discard: () => on("click", () => { V.solved[V.xepPid] = false; V.edits[V.xepPid] = 0; if (globalThis.__sc04RosterStore) globalThis.__sc04RosterStore.clear(); re(); }),
        lock: () => on("click", () => {
          const n = +root.querySelector("#dirtyN").textContent;
          if (n) { root.querySelector("#dirtyWarn").innerHTML = alert("warn", `Còn ${n} ô chưa lưu. Bấm Lưu nháp trước khi chốt.`); return; }
          const it = P(V.xepPid), c = V.solved[V.xepPid] && it.solved.ok ? it.solved.checks : it.checks;
          A.dialog("Chốt lịch", `<p>Chốt <b>${it.info.label}</b> (${it.info.range})? Sau khi chốt, nhân viên thấy lịch ngay. Sửa giữa tháng làm ở trang “Điều chỉnh sau chốt”.</p>`
            + (c.errors.length ? confirmBox(c.errors, "Tôi đã xem lỗi và vẫn chốt lịch. Nhân viên sẽ thấy lịch ngay sau khi chốt.") : "")
            + `<div class="row-acts">${btn("Chốt lịch", { pri: true, toast: "Bản xem thử: không chốt. App thật chốt kỳ và nhân viên thấy lịch ngay." })}<button class="btn" data-close>Quay lại sửa</button></div>`);
        }),
        unlock: () => on("click", () => { const it = P(V.xepPid); A.dialog("Mở lại chốt", `<p>Mở lại chốt <b>${it.info.label}</b>? Lịch trở về Nháp. Nhân viên không thấy lịch này cho đến khi chốt lại.</p>${field("Lý do mở lại chốt (bắt buộc)", inp("vd. Khoa đổi định biên tháng 12"))}${btn("Mở lại chốt", { pri: true })}`); }),
        swpick: () => on("change", () => { V.swPick = +el.value; re(); }),
        rpmode: () => on("change", () => { V.rpMode = +el.value; re(); }),
        otdrafts: () => on("change", () => { V.otDrafts = el.checked; re(); }),
        otpick: () => on("change", () => { V.otPick = [...el.selectedOptions].map(o => o.value).slice(0, 5); re(); }),
        otwho: () => on("change", () => { V.otWho = +el.value; re(); }),
        staffpick: () => on("change", () => { V.staffPick = +el.value; re(); }),
        staffkind: () => on("change", () => { V.staffKind = +el.value; re(); }),
        mypid: () => on("change", () => { V.myPid = lockedPs()[+el.value].id; V.myDay = null; re(); }),
        myday: () => on("change", () => { V.myDay = +el.value; re(); }),
        teampid: () => on("change", () => { V.teamPid = lockedPs()[+el.value].id; re(); }),
        deptq: () => on("input", () => { V.deptQ = el.value; const r = document.createElement("div"); r.innerHTML = SC.khoa(); root.querySelector("#deptTable").replaceWith(r.querySelector("#deptTable")); }),
        chooseq: () => on("change", () => { V.chooseQ = el.value; re(); }),
        resetword: () => on("input", () => { root.querySelector("#resetBtn").disabled = el.value.trim().toUpperCase() !== "DAT LAI"; }),
        unassign: () => on("click", () => A.dialog("Bỏ khỏi khoa?", `<p>${arg[0]} sẽ không vào được ${esc(A.dept(arg[1]).label)} nữa.</p>${btn("Bỏ khỏi khoa", { pri: true })}`)),
        khoa: () => on("click", () => { A.state.khoa = arg.join(":"); A.save(); re(); }),
        backkhoa: () => on("click", () => { A.state.khoa = null; A.save(); re(); }),
        enter: () => on("click", () => A.enter(arg[0])),
      }[k] || (() => {}))();
    });
    // Bảng sửa lịch của app, chạy y nguyên; số ô đang sửa cập nhật vào nút Lưu nháp
    const host = root.querySelector("#gridHost");
    if (host && window.SC04_MOUNT_GRID) {
      const it = P(V.xepPid), solved = V.solved[V.xepPid] && it.solved.ok;
      const base = solved ? it.solved.dirty : 0;
      window.SC04_MOUNT_GRID({ data: solved ? it.solved.grid : it.grid, parentElement: host, setStateValue: (_k, v) => {
        V.edits[V.xepPid] = v && v.n ? Object.keys(v.cells || {}).length : 0;
        const n = base + V.edits[V.xepPid], el = root.querySelector("#dirtyN");
        if (el) { el.textContent = n; el.closest("button").disabled = !n; }
      } });
    }
  }

  // =============== Đăng nhập (chữ như page_login của app) ===============
  function loginForm() {
    return `<form class="login-form" id="lf" novalidate>
      <div id="lmsg">${(() => { const f = sessionStorage.getItem("sc04flash"); if (f) { sessionStorage.removeItem("sc04flash"); return alert("ok", esc(f)); } return ""; })()}</div>
      ${field("Tên đăng nhập", inp("vd. nv3.demo", "", "text", 'autocomplete="username" name="u"'))}
      ${field("Mật khẩu", inp("", "", "password", 'autocomplete="current-password" name="p"'))}
      <button class="btn pri wide">Đăng nhập</button></form>`;
  }
  const loginNote = () => alert("info", "Bản demo, chỉ dùng tài khoản giả lập. Bản thật đăng nhập bằng tài khoản bệnh viện (SSO).");
  function loginDemo() {
    const groups = {};
    S.demo_staff.forEach(([u, label, g]) => (groups[g] ||= []).push([u, label]));
    return {
      xep: `<h3>Xếp lịch</h3><p class="cap">Tạo kỳ, cho máy xếp, sửa và chốt lịch. Bước sau: chọn khoa, rồi chọn lịch Điều dưỡng, Bác sĩ (hoặc Dược sĩ với Khoa Dược).</p>
        <button class="btn pri wide" data-login="${S.demo_scheduler}">Vào với vai trò xếp lịch</button>`,
      nv: `<h3>Nhân viên y tế</h3><p class="cap">Xem lịch của tôi, xin nghỉ, đổi ca, gửi nguyện vọng. Chọn một người:</p>`
        + Object.entries(groups).map(([g, list]) => `<p class="cap grp">${esc(g)}</p><div class="people">${list.map(([u, l]) => `<button class="btn" data-login="${u}">${esc(l)}</button>`).join("")}</div>`).join(""),
      admin: `<button class="btn ghost" data-login="admin.demo">Đăng nhập quản trị (demo)</button>`,
      more: details("Tài khoản demo khác (gõ tên ở trên, mật khẩu <code>demo</code>)",
        `<p class="cap">ddt.demo (Điều dưỡng trưởng: Khoa Sản, xem Khoa Nhi, Khoa Dược) · ddk.demo (Điều dưỡng trưởng khối: Nội, Ngoại, Hồi sức tích cực, Cấp cứu, Khám bệnh) · tk.demo (Trưởng khoa Sản) · bs.demo (Bác sĩ trưởng: Khoa Sản, Khoa Nội, Khoa Khám bệnh) · ds.demo (Trưởng khoa Dược).</p>`),
    };
  }
  function bindLogin(root) {
    const f = root.querySelector("#lf");
    if (f) f.addEventListener("submit", e => {
      e.preventDefault();
      const err = A.login(f.u.value, f.p.value);
      if (err) root.querySelector("#lmsg").innerHTML = alert("err", esc(err));
    });
    root.querySelectorAll("[data-login]").forEach(b => b.addEventListener("click", () => A.login(b.dataset.login)));
  }

  window.SCREENS = { SC, after, chooseHtml, loginForm, loginNote, loginDemo, bindLogin, sideInfo, rulesetBanner, esc, md, pill, chip, alert, btn, field, inp, sel, kpis, table, box, ph, NOSAVE };
})();
