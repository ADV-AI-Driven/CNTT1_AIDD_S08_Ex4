// Đọc và ghi dữ liệu JSON. Thư mục dữ liệu: TODO_DATA_DIR nếu có, không thì data/.
const fs = require('node:fs');
const path = require('node:path');

function dataDir() {
  return process.env.TODO_DATA_DIR || path.join(__dirname, '..', 'data');
}

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(dataDir(), name), 'utf8'));
}

function writeJson(name, value) {
  fs.writeFileSync(path.join(dataDir(), name), `${JSON.stringify(value, null, 2)}\n`);
}

const readTasks = () => readJson('tasks.json');
const writeTasks = tasks => writeJson('tasks.json', tasks);
const readMembers = () => readJson('members.json');
const findTask = (tasks, id) => tasks.find(t => t.id === id) || null;

module.exports = { readTasks, writeTasks, readMembers, findTask };
