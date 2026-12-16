// Ngày dạng chuỗi YYYY-MM-DD, tính theo giờ Việt Nam (UTC+7).
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Hôm nay ở Việt Nam. Biến môi trường TODO_TODAY (nếu có) thay cho đồng hồ máy.
function todayLocal() {
  if (process.env.TODO_TODAY) return process.env.TODO_TODAY;
  return new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

// Đúng dạng YYYY-MM-DD và là ngày có thật.
function isValidDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

// Số ngày từ ngày from đến ngày to (âm nếu to trước from).
function daysBetween(from, to) {
  const ms = s => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((ms(to) - ms(from)) / DAY_MS);
}

module.exports = { todayLocal, isValidDate, daysBetween };
