// Kiểm cách đặt tên của nhóm (chạy trong npm run check):
//   1. Hàm xử lý trong bảng route (src/server.js) tên dạng handle + Động từ + Danh từ, ví dụ handleListTasks.
//   2. Mọi hàm mà src/routes/*.js xuất ra (module.exports) là hàm xử lý route, cùng dạng tên trên.
//   3. Tên tệp trong src/ viết thường, nối bằng gạch ngang, ví dụ task-export.js.
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..', 'src');
const HANDLER = /^handle[A-Z][a-z]+[A-Z][A-Za-z]*$/;
const FILE = /^[a-z]+(-[a-z]+)*\.js$/;
const errors = [];

const { routes } = require(path.join(SRC, 'server.js'));
for (const [method, pattern, handler] of routes || []) {
  const name = handler && handler.name;
  if (!name || !HANDLER.test(name)) {
    errors.push(`src/server.js: route ${method} ${pattern} gọi hàm "${name || '(không tên)'}", tên phải dạng handle + Động từ + Danh từ`);
  }
}

const routeDir = path.join(SRC, 'routes');
for (const file of fs.readdirSync(routeDir).filter(f => f.endsWith('.js'))) {
  const exported = require(path.join(routeDir, file));
  for (const name of Object.keys(exported)) {
    if (typeof exported[name] === 'function' && !HANDLER.test(name)) {
      errors.push(`src/routes/${file}: xuất hàm "${name}", tên phải dạng handle + Động từ + Danh từ`);
    }
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.js') && !FILE.test(entry.name)) {
      errors.push(`${path.relative(path.join(SRC, '..'), full).split(path.sep).join('/')}: tên tệp phải viết thường, nối bằng gạch ngang`);
    }
  }
}
walk(SRC);

if (errors.length === 0) {
  console.log('Kiểm tên: 0 lỗi.');
} else {
  console.log(`Kiểm tên: ${errors.length} lỗi.`);
  for (const e of errors) console.log(`  ${e}`);
  process.exit(1);
}
