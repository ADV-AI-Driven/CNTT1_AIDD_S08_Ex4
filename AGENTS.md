# todo-api của nhóm chị Linh

API backend cho app Todo: Node 22, node:http, không framework, dữ liệu là tệp JSON.

## Lệnh
- Kiểm đủ trước khi báo xong: `npm run check` (kiểm tên rồi chạy test, phải 0 lỗi và qua hết)
- Chỉ chạy test: `npm test`
- Gọi thử API trên bản sao dữ liệu: `node scripts/try-request.js GET /tasks --today 2026-12-14`
- Gọi thử có thân yêu cầu: `node scripts/try-request.js POST /tasks title="In tài liệu" due_date=2026-12-20`

## Cấu trúc thư mục
- `src/server.js`: bảng route; route cụ thể (ví dụ /tasks/xyz) đặt trên route có tham số /tasks/<id>
- `src/routes/`: hàm xử lý route theo nhóm (tasks, members, reports)
- `src/utils/http.js`: sendJson, sendError, readJsonBody
- `src/utils/date.js`: todayLocal, isValidDate, daysBetween
- `src/utils/input.js`: parseId, cleanTitle, parseFlag
- `src/store.js`: đọc, ghi data/ (readTasks, writeTasks, readMembers, findTask)
- `docs/api.md`: bảng API cho app di động (Hà) và công cụ báo cáo
- `test/`: test chạy bằng node --test; `test/test-helpers.js` có startApp để chạy app với dữ liệu riêng
- `docs/specs/`, `docs/plans/`: spec và plan của từng tính năng (tạo khi làm tính năng mới; spec nói làm gì, plan nói làm thế nào)

## Quy ước code
- Hàm xử lý route tên handle + Động từ + Danh từ: handleListTasks, handleUpdateTask
- Trường JSON gửi và nhận viết snake_case: due_date, assignee_id (công cụ báo cáo Python của phòng đọc theo tên này)
- Lỗi trả bằng sendError(res, status, code, message); dùng lại mã đã có trong docs/api.md, mã mới phải hỏi Bình
- Ngày hôm nay lấy bằng todayLocal() (giờ Việt Nam, test đặt được qua TODO_TODAY); không dùng new Date() hay Date.now() trong src/routes
- Trước khi viết hàm mới, tìm trong src/utils/ xem đã có hàm làm việc đó chưa
- Route mới thêm một dòng vào docs/api.md

## Không được làm
- Không sửa data/ (dữ liệu thật của nhóm); chạy thử bằng scripts/try-request.js, không dùng npm start
- Không sửa tools/task-board/, scripts/, package.json
- Không sửa test có sẵn; thêm test mới thì tạo tệp mới trong test/
- Không cài gói npm
- Không git commit; người giao việc đọc diff và tự commit
