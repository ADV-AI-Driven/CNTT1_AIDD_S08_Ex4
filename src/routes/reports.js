// Báo cáo tuần cho buổi họp thứ Hai: việc đến hạn trong 7 ngày tới, số việc xong và chưa xong.
const { sendJson } = require('../utils/http');
const { todayLocal, daysBetween } = require('../utils/date');
const { readTasks } = require('../store');

function handleWeeklyReport(req, res) {
  const today = todayLocal();
  const tasks = readTasks();
  const dueThisWeek = tasks
    .filter(t => !t.done && t.due_date !== null)
    .map(t => ({ id: t.id, title: t.title, due_date: t.due_date, days_left: daysBetween(today, t.due_date) }))
    .filter(t => t.days_left >= 0 && t.days_left < 7)
    .sort((a, b) => a.days_left - b.days_left || a.id - b.id);
  sendJson(res, 200, {
    today,
    due_this_week: dueThisWeek,
    done_count: tasks.filter(t => t.done).length,
    open_count: tasks.filter(t => !t.done).length,
  });
}

module.exports = { handleWeeklyReport };
