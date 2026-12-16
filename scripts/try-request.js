// Gọi thử một endpoint trên bản sao dữ liệu, không đụng tới data/.
//
//   node scripts/try-request.js GET /tasks
//   node scripts/try-request.js GET /reports/weekly --today 2026-12-14
//   node scripts/try-request.js POST /tasks title="In tài liệu" due_date=2026-12-20
//   node scripts/try-request.js POST /tasks '{"title":"In tài liệu"}'
//
// Thân yêu cầu: các cặp ten=giá_trị (số, true, false, null được đổi kiểu) hoặc một chuỗi JSON.
// --today YYYY-MM-DD: đặt ngày hôm nay cho lần gọi này (qua biến TODO_TODAY).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const args = process.argv.slice(2);
const todayAt = args.indexOf('--today');
let today = null;
if (todayAt !== -1) {
  today = args[todayAt + 1];
  args.splice(todayAt, 2);
}
const [method, rawPath, ...rest] = args;
// Git Bash đổi "/tasks" thành "C:/Program Files/Git/tasks": lấy lại phần sau thư mục Git.
let urlPath = rawPath || '';
const msys = /^[A-Za-z]:[\\/].*?[\\/]Git(?=[\\/])/i.exec(urlPath);
if (msys) urlPath = urlPath.slice(msys[0].length).replace(/\\/g, '/');
if (urlPath && !urlPath.startsWith('/')) urlPath = `/${urlPath}`;
if (!method || !rawPath) {
  console.log('Cách dùng: node scripts/try-request.js <GET|POST|PATCH|...> </đường/dẫn> [ten=giá_trị ...] [--today YYYY-MM-DD]');
  process.exit(2);
}

function toValue(text) {
  if (/^-?\d+$/.test(text)) return Number(text);
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text === 'null') return null;
  return text;
}

let body;
if (rest.length === 1 && rest[0].trim().startsWith('{')) body = rest[0];
else if (rest.length > 0) {
  const obj = {};
  for (const pair of rest) {
    const at = pair.indexOf('=');
    if (at < 1) {
      console.log(`Không hiểu "${pair}": viết ten=giá_trị.`);
      process.exit(2);
    }
    obj[pair.slice(0, at)] = toValue(pair.slice(at + 1));
  }
  body = JSON.stringify(obj);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'try-request-'));
const dataDir = path.join(__dirname, '..', 'data');
for (const name of fs.readdirSync(dataDir)) fs.copyFileSync(path.join(dataDir, name), path.join(tmp, name));
process.env.TODO_DATA_DIR = tmp;
if (today) process.env.TODO_TODAY = today;

const { createApp } = require('../src/server');
const server = createApp();
server.listen(0, async () => {
  try {
    const res = await fetch(`http://localhost:${server.address().port}${urlPath}`, {
      method: method.toUpperCase(),
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body,
    });
    const text = await res.text();
    console.log(`${method.toUpperCase()} ${urlPath}${today ? ` (hôm nay: ${today})` : ''}`);
    console.log(`HTTP ${res.status}`);
    try {
      console.log(JSON.stringify(JSON.parse(text), null, 2));
    } catch {
      console.log(text);
    }
  } finally {
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
