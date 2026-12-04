/* Account-scoped calendar check-ins. No attendance is inferred from old visits. */
const CheckIns = (() => {
  const PREFIX = "pyx.checkins.v1:", DAY = 86400000;
  const cache = new Map(), warnings = new Map();
  const currentId = () => typeof AUTH === "undefined" ? null : AUTH.user()?.userId;
  const key = id => PREFIX + encodeURIComponent(id);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1970-01-01") return false;
    const d = new Date(value + "T00:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
  }
  const datesOf = record => Array.isArray(record?.dates) ? record.dates.filter(validDate) : [];
  const union = (...lists) => [...new Set(lists.flat())].sort().slice(-10000);
  const ordinal = date => Date.parse(date + "T00:00:00Z") / DAY;
  const dateAt = day => new Date(day * DAY).toISOString().slice(0,10);
  function read(id) {
    if (!id) return { dates: [] };
    let disk = [];
    try { disk = datesOf(JSON.parse(localStorage.getItem(key(id)) || "null")); }
    catch { warnings.set(id, "无法读取签到存储，新增记录暂存本页；联网后可尝试立即同步。"); }
    const dates = union(cache.get(id)?.dates || [], disk);
    cache.set(id, { dates });
    return { dates: [...dates] };
  }
  function emit(id, reason) {
    window.dispatchEvent(new CustomEvent("checkin-change", { detail: { userId: id, reason } }));
  }
  function save(id, dates, reason) {
    cache.set(id, { dates });
    try { localStorage.setItem(key(id), JSON.stringify({ dates })); warnings.delete(id); }
    catch { warnings.set(id, "签到暂存本页，本机保存失败；请联网同步后再关闭页面。"); }
    emit(id, reason);
  }
  function snapshot(id = currentId()) { return read(id); }
  function merge(id, record) {
    if (!id) return;
    const before = read(id).dates, dates = union(before, datesOf(record));
    if (JSON.stringify(dates) !== JSON.stringify(before)) save(id, dates, "cloud");
  }
  function checkIn() {
    const id = currentId();
    if (!id) return { ok: false, added: false, message: "请先登录学习账号" };
    const dates = read(id).dates, date = today();
    if (dates.includes(date)) return { ok: true, added: false };
    save(id, union(dates, [date]), "local");
    return { ok: true, added: true };
  }
  function stats() {
    const id = currentId(), date = today(), dates = read(id).dates.filter(d => d <= date), set = new Set(dates);
    let cursor = ordinal(date) - (set.has(date) ? 0 : 1), streak = 0;
    while (set.has(dateAt(cursor))) { streak++; cursor--; }
    return { dates, today: set.has(date), total: dates.length, streak, first: dates[0] || "",
      storageWarning: warnings.get(id) || "", week: Array.from({length:7}, (_, i) => {
        const value = dateAt(ordinal(date) - 6 + i);
        return { date: value, checked: set.has(value), today: value === date };
      }) };
  }
  window.addEventListener("storage", event => {
    const id = currentId();
    if (id && (event.key === key(id) || event.key === null)) emit(id, "storage");
  });
  return { snapshot, merge, checkIn, stats };
})();
