// Đọc giá trị người dùng gửi lên: số của việc, tên việc, cờ true/false.

// "12" -> 12; số không nguyên dương hoặc không phải số -> null.
function parseId(text) {
  if (typeof text === 'number') return Number.isInteger(text) && text > 0 ? text : null;
  if (typeof text !== 'string' || !/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n > 0 ? n : null;
}

// Bỏ khoảng trắng thừa; tên rỗng hoặc không phải chuỗi -> null.
function cleanTitle(text) {
  if (typeof text !== 'string') return null;
  const title = text.trim().replace(/\s+/g, ' ');
  return title === '' ? null : title;
}

// "true" -> true, "false" -> false, giá trị khác -> undefined.
function parseFlag(text) {
  if (text === 'true') return true;
  if (text === 'false') return false;
  return undefined;
}

module.exports = { parseId, cleanTitle, parseFlag };
