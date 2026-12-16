// Gửi phản hồi JSON, gửi lỗi theo một khuôn, đọc thân yêu cầu JSON.
function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function sendError(res, status, code, message) {
  sendJson(res, status, { error: { code, message } });
}

// Trả về object đã đọc; thân rỗng thì {}; không phải object JSON thì null.
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', chunk => { raw += chunk; });
    req.on('end', () => {
      if (raw.trim() === '') return resolve({});
      try {
        const value = JSON.parse(raw);
        resolve(value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', reject);
  });
}

module.exports = { sendJson, sendError, readJsonBody };
