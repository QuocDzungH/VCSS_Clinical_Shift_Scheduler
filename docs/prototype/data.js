// Dữ liệu giả cho prototype (không nối với app thật). Tháng 12/2026, Khoa Nội.
const Y = 2026, M = 11, DAYS = 31;
const TODAY = 1; // 02/12/2026 (chỉ số từ 0)

const STAFF = [
  { n: "Lan", r: "Bác sĩ" }, { n: "Minh", r: "Điều dưỡng" }, { n: "Hùng", r: "Điều dưỡng" },
  { n: "Hà", r: "Điều dưỡng" }, { n: "Tuấn", r: "Bác sĩ" }, { n: "Mai", r: "Điều dưỡng" },
  { n: "Nam", r: "Điều dưỡng" }, { n: "Linh", r: "Điều dưỡng" }, { n: "Đức", r: "Bác sĩ" },
  { n: "Thảo", r: "Điều dưỡng" }, { n: "Quang", r: "Điều dưỡng" }, { n: "Vy", r: "Điều dưỡng" },
];

const SH = {
  "S": { name: "Sáng",  time: "07:00 – 15:00", h: 8,  k: "S" },
  "C": { name: "Chiều", time: "11:00 – 19:00", h: 8,  k: "C" },
  "Đ": { name: "Đêm",   time: "19:00 – 07:00", h: 12, k: "D" },
  "P": { name: "Phép",  time: "Nghỉ phép",     h: 8,  k: "P" },
  "":  { name: "Nghỉ",  time: "",              h: 0,  k: "" },
};
const NEED = { "S": 2, "C": 2, "Đ": 1 };   // số người tối thiểu mỗi ca mỗi ngày
const LOW_HOURS = 170;                      // dưới mức này thì báo thiếu giờ
const CYCLE = ["S", "S", "C", "C", "Đ", "", ""];

function buildSchedule() {
  return STAFF.map((_, i) => Array.from({ length: DAYS }, (_, d) => {
    if (i === 2 && d >= 14 && d <= 20) return "";   // Hùng trống cả tuần → để demo cảnh báo
    if (i === 9 && d === 9) return "P";
    return CYCLE[(d + i) % 7];
  }));
}

const wd = d => ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][new Date(Y, M, d + 1).getDay()];
const isWeekend = d => ["T7", "CN"].includes(wd(d));
const dd = d => String(d + 1).padStart(2, "0") + "/12";
const hours = row => row.reduce((a, c) => a + SH[c].h, 0);

function toast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
}
