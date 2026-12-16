const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./test-helpers');

const TASKS = [
  { id: 1, title: 'Chuẩn bị demo', assignee_id: 2, due_date: '2026-12-10', done: false },
  { id: 2, title: 'Gửi báo cáo', assignee_id: 3, due_date: null, done: true },
];

test('GET /tasks trả mọi việc, lọc được theo done', async () => {
  const app = await startApp({ tasks: TASKS });
  try {
    assert.equal((await app.call('GET', '/tasks')).body.length, 2);
    assert.deepEqual((await app.call('GET', '/tasks?done=false')).body.map(t => t.id), [1]);
    const bad = await app.call('GET', '/tasks?done=maybe');
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'INVALID_QUERY');
  } finally {
    await app.close();
  }
});

test('POST /tasks thêm việc, từ chối tên rỗng và ngày không có thật', async () => {
  const app = await startApp({ tasks: TASKS });
  try {
    const ok = await app.call('POST', '/tasks', { title: '  In   tài liệu ', due_date: '2026-12-20' });
    assert.equal(ok.status, 201);
    assert.deepEqual(ok.body, { id: 3, title: 'In tài liệu', assignee_id: null, due_date: '2026-12-20', done: false });
    assert.equal((await app.call('POST', '/tasks', { title: '   ' })).body.error.code, 'INVALID_TITLE');
    assert.equal((await app.call('POST', '/tasks', { title: 'X', due_date: '2026-02-30' })).body.error.code, 'INVALID_DATE');
    assert.equal((await app.call('POST', '/tasks', '{không phải json')).body.error.code, 'INVALID_JSON');
    assert.equal(app.readTasks().length, 3);
  } finally {
    await app.close();
  }
});

test('GET /tasks/:id và POST /tasks/:id/complete', async () => {
  const app = await startApp({ tasks: TASKS });
  try {
    assert.equal((await app.call('GET', '/tasks/1')).body.title, 'Chuẩn bị demo');
    assert.equal((await app.call('GET', '/tasks/abc')).body.error.code, 'INVALID_ID');
    const missing = await app.call('GET', '/tasks/9');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, 'TASK_NOT_FOUND');
    assert.equal((await app.call('POST', '/tasks/1/complete')).body.done, true);
    assert.equal(app.readTasks()[0].done, true);
  } finally {
    await app.close();
  }
});
