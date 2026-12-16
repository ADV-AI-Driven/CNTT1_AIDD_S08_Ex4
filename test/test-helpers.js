// Hỗ trợ cho các tệp test: chạy app trên cổng ngẫu nhiên với dữ liệu riêng, không đụng data/.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const MEMBERS = [
  { id: 1, name: 'Linh' },
  { id: 2, name: 'Nam' },
  { id: 3, name: 'Hà' },
];

// startApp({ tasks, members, today }) -> { call(method, path, body), readTasks(), close() }
async function startApp({ tasks = [], members = MEMBERS, today = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-test-'));
  fs.writeFileSync(path.join(dir, 'tasks.json'), JSON.stringify(tasks));
  fs.writeFileSync(path.join(dir, 'members.json'), JSON.stringify(members));
  process.env.TODO_DATA_DIR = dir;
  if (today) process.env.TODO_TODAY = today;
  else delete process.env.TODO_TODAY;
  const { createApp } = require('../src/server');
  const server = createApp();
  await new Promise(resolve => server.listen(0, resolve));
  const base = `http://localhost:${server.address().port}`;
  return {
    async call(method, urlPath, body) {
      const res = await fetch(base + urlPath, {
        method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null };
    },
    readTasks: () => JSON.parse(fs.readFileSync(path.join(dir, 'tasks.json'), 'utf8')),
    async close() {
      await new Promise(resolve => server.close(resolve));
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

module.exports = { startApp };
