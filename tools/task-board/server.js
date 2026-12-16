// Máy chủ MCP "task-board": cho agent đọc thẻ trên bảng việc của nhóm (bản mô phỏng chạy trên máy).
// Chạy qua stdio: mỗi dòng nhận vào và mỗi dòng gửi ra là một thông điệp JSON-RPC 2.0.
// Chỉ đọc tệp task-cards.json cạnh tệp này; không ghi tệp, không mở kết nối mạng, không chạy lệnh.
// Công cụ: get_card (đọc một thẻ theo mã), list_cards (liệt kê thẻ, lọc theo trạng thái).
// Khuôn giao thức: MCP bản 2025-11-25 (initialize, tools/list, tools/call), modelcontextprotocol.io.
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const DATA_FILE = path.join(__dirname, 'task-cards.json');
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const TOOLS = [
  {
    name: 'get_card',
    title: 'Đọc một thẻ',
    description: 'Đọc đầy đủ một thẻ trên bảng việc của nhóm theo mã thẻ (ví dụ Y7): tiêu đề, người giao, trạng thái, mô tả, bình luận.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Mã thẻ, ví dụ Y7' } },
      required: ['id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_cards',
    title: 'Liệt kê thẻ',
    description: 'Liệt kê thẻ trên bảng việc (mã, tiêu đề, trạng thái, người làm), lọc theo trạng thái nếu có. Không kèm mô tả và bình luận.',
    inputSchema: {
      type: 'object',
      properties: { status: { type: 'string', description: 'Lọc theo trạng thái: Cần làm, Đang làm, Đã xong, Lưu trữ' } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

function readBoard() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function text(value, isError = false) {
  return { content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], isError };
}

function callTool(name, args) {
  const board = readBoard();
  if (name === 'get_card') {
    const id = typeof args.id === 'string' ? args.id.trim().toUpperCase() : '';
    const card = board.cards.find(c => c.id === id);
    return card ? text(card) : text(`Không có thẻ "${args.id}" trên bảng "${board.board}".`, true);
  }
  const cards = board.cards
    .filter(c => !args.status || c.status === args.status)
    .map(c => ({ id: c.id, title: c.title, status: c.status, owner: c.owner }));
  return text({ board: board.board, count: cards.length, cards });
}

function handle(msg) {
  const { id, method, params = {} } = msg;
  if (method === 'initialize') {
    const asked = params.protocolVersion;
    return {
      protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'task-board', title: 'Bảng việc của nhóm chị Linh (mô phỏng)', version: '1.0.0' },
      instructions: 'Đọc thẻ theo mã bằng get_card. Chỉ đọc, không sửa được thẻ.',
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: TOOLS };
  if (method === 'tools/call') {
    const tool = TOOLS.find(t => t.name === params.name);
    if (!tool) throw Object.assign(new Error(`Unknown tool: ${params.name}`), { code: -32602 });
    return callTool(tool.name, params.arguments || {});
  }
  throw Object.assign(new Error(`Method not found: ${method}`), { code: -32601 });
}

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', line => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
  if (msg.id === undefined || msg.id === null) return; // thông báo (notification): không trả lời
  try {
    send({ jsonrpc: '2.0', id: msg.id, result: handle(msg) });
  } catch (err) {
    send({ jsonrpc: '2.0', id: msg.id, error: { code: err.code || -32603, message: err.message } });
  }
});
rl.on('close', () => process.exit(0));
