// Máy chủ HTTP của todo-api: bảng route và cách gọi hàm xử lý.
const http = require('node:http');
const { sendError } = require('./utils/http');
const { handleListTasks, handleGetTask, handleCreateTask, handleCompleteTask } = require('./routes/tasks');
const { handleListMembers } = require('./routes/members');
const { handleWeeklyReport } = require('./routes/reports');

// Mỗi dòng: phương thức, mẫu đường dẫn, hàm xử lý. Dòng trên được thử trước.
const routes = [
  ['GET', /^\/tasks$/, handleListTasks],
  ['POST', /^\/tasks$/, handleCreateTask],
  ['GET', /^\/tasks\/([^/]+)$/, handleGetTask],
  ['POST', /^\/tasks\/([^/]+)\/complete$/, handleCompleteTask],
  ['GET', /^\/members$/, handleListMembers],
  ['GET', /^\/reports\/weekly$/, handleWeeklyReport],
];

function createApp() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    for (const [method, pattern, handler] of routes) {
      const match = pattern.exec(url.pathname);
      if (match && req.method === method) {
        try {
          return await handler(req, res, match.slice(1), url.searchParams);
        } catch (err) {
          console.error(err);
          return sendError(res, 500, 'SERVER_ERROR', 'Lỗi máy chủ.');
        }
      }
    }
    sendError(res, 404, 'ROUTE_NOT_FOUND', `Không có ${req.method} ${url.pathname}.`);
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => console.log(`todo-api chạy ở http://localhost:${port}`));
}

module.exports = { createApp, routes };
