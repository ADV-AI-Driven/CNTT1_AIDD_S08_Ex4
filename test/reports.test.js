const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./test-helpers');

test('GET /reports/weekly: việc đến hạn trong 7 ngày, theo ngày TODO_TODAY', async () => {
  const app = await startApp({
    today: '2026-12-14',
    tasks: [
      { id: 1, title: 'Gửi báo cáo tuần', assignee_id: 2, due_date: '2026-12-14', done: false },
      { id: 2, title: 'Viết hướng dẫn', assignee_id: 3, due_date: '2026-12-18', done: false },
      { id: 3, title: 'Họp khách', assignee_id: 1, due_date: '2026-12-21', done: false },
      { id: 4, title: 'Duyệt giao diện', assignee_id: 3, due_date: '2026-12-15', done: true },
    ],
  });
  try {
    const { body } = await app.call('GET', '/reports/weekly');
    assert.equal(body.today, '2026-12-14');
    assert.deepEqual(body.due_this_week.map(t => [t.id, t.days_left]), [[1, 0], [2, 4]]);
    assert.equal(body.done_count, 1);
    assert.equal(body.open_count, 3);
  } finally {
    await app.close();
  }
});

test('GET /members: số việc chưa xong của từng người', async () => {
  const app = await startApp({
    tasks: [
      { id: 1, title: 'A', assignee_id: 2, due_date: null, done: false },
      { id: 2, title: 'B', assignee_id: 2, due_date: null, done: true },
    ],
  });
  try {
    const { body } = await app.call('GET', '/members');
    assert.deepEqual(body.map(m => m.open_task_count), [0, 1, 0]);
  } finally {
    await app.close();
  }
});
