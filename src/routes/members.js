// Route của thành viên nhóm: danh sách kèm số việc chưa xong của từng người.
const { sendJson } = require('../utils/http');
const { readTasks, readMembers } = require('../store');

function handleListMembers(req, res) {
  const tasks = readTasks();
  const members = readMembers().map(m => ({
    ...m,
    open_task_count: tasks.filter(t => t.assignee_id === m.id && !t.done).length,
  }));
  sendJson(res, 200, members);
}

module.exports = { handleListMembers };
