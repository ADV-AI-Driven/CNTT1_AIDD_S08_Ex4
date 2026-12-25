Spec: docs/specs/task-search-filter.md

# Plan: tìm kiếm và lọc danh sách việc (`GET /tasks`)

## Phạm vi và ràng buộc áp dụng

- Thêm 4 tham số truy vấn mới vào `GET /tasks` (`q`, `assignee_id`, `due_from`, `due_to`), giữ nguyên tham số `done` và dạng phản hồi mảng việc theo thứ tự số việc.
- Dùng lại hàm có sẵn: `cleanTitle`, `parseId`, `parseFlag` (`src/utils/input.js`), `isValidDate` (`src/utils/date.js`), `sendJson`, `sendError` (`src/utils/http.js`), `readTasks` (`src/store.js`).
- Mọi lỗi đầu vào đều dùng `sendError(res, 400, 'INVALID_QUERY', ...)` — không thêm mã lỗi mới.
- Không sửa `data/`, `scripts/`, `tools/task-board/`, `package.json`, `test/tasks.test.js`, `test/reports.test.js`, `test/test-helpers.js`.
- Không cài gói npm, không dùng `new Date()` hay `Date.now()` trong `src/routes/`, không export hàm ngoài dạng `handle + Động từ + Danh từ` trong `src/routes/tasks.js` (theo `scripts/check-names.js`).
- Tên tệp mới trong `src/` dùng chữ thường nối gạch ngang (`src/utils/text.js`).
- Các lệnh nhiều bước trong `Run:` nối bằng `;` để chạy được cả trong Git Bash và PowerShell 5.1.

## Đối chiếu tiêu chí spec → Task kiểm tra

| Tiêu chí | Nội dung kiểm | Task |
|---|---|---|
| 1–7 | Tìm `q` theo một phần tên, hoa thường, dấu, `đ`→`d`, khoảng trắng thừa, `q=` rỗng, không khớp | Task 3 |
| 8–13 | Lọc `assignee_id`, kết hợp `assignee_id` + `done`, kết hợp `q` + `assignee_id` + `done`, `due_from`/`due_to` hai đầu và một đầu, bỏ việc `due_date: null`, `assignee_id=9` trả `[]` | Task 4 |
| 14–18 | Lỗi 400 `INVALID_QUERY` với `assignee_id=abc`, `due_from=2026-02-30`, khoảng hạn ngược, `assignee_id=`, tham số lạ `assignee=3` | Task 2 |
| 19 | `GET /tasks` (Task 4), `GET /tasks?done=maybe` (Task 2), `npm run check` và `git status --short data/` (Task 6) | Task 2, 4, 6 |

---

### Task 1: Tạo hàm chuẩn hóa chuỗi tìm kiếm trong `src/utils/text.js`

**Files:**
- Create `src/utils/text.js`

**Interfaces:**
- Consumes: không
- Produces: `normalizeForSearch(text)` xuất từ `src/utils/text.js` — dùng lại `cleanTitle` (`src/utils/input.js`), trả về chuỗi đã bỏ khoảng trắng thừa đầu/cuối/giữa, viết thường, bỏ dấu tiếng Việt, đổi `đ`/`Đ` thành `d`; trả về `''` khi đầu vào rỗng, chỉ chứa khoảng trắng, hoặc không phải chuỗi.

1. Tạo tệp `src/utils/text.js` theo đúng quy ước tên tệp của `scripts/check-names.js`.
2. Require `{ cleanTitle }` từ `./input`.
3. Cài đặt `normalizeForSearch(text)`:
   - Gọi `const cleaned = cleanTitle(text);`; nếu `cleaned === null` thì trả `''`.
   - Chuỗi kết quả là `cleaned.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')` (lưu ý `đ` không tách dấu bằng NFD nên phải thay riêng).
4. Export `{ normalizeForSearch }`.

Run: `node -e "const { normalizeForSearch } = require('./src/utils/text'); console.log([normalizeForSearch('  ĐĂNG   Nhập '), normalizeForSearch('Đặt phòng họp tầng 3'), normalizeForSearch('   '), normalizeForSearch(null)])"`
Expected: in ra `[ 'dang nhap', 'dat phong hop tang 3', '', '' ]` và exit code 0.

---

### Task 2: Thêm hàm kiểm tra tham số truy vấn cho `GET /tasks`

**Files:**
- Modify `src/routes/tasks.js`

**Interfaces:**
- Consumes: Task 1 (`normalizeForSearch`)
- Produces: hàm nội bộ không export `parseTaskFilters(query)` trong `src/routes/tasks.js` trả về `{ ok: true, filters: { q, done, assignee_id, due_from, due_to } }` (giá trị không lọc là `null`) hoặc `{ ok: false, message }`; `handleListTasks` trả HTTP 400 `INVALID_QUERY` khi `!ok` và vẫn lọc theo `done` như trước.

1. Trong `src/routes/tasks.js`, require `{ normalizeForSearch }` từ `../utils/text`.
2. Khai báo `const ALLOWED_TASK_FILTERS = new Set(['q', 'done', 'assignee_id', 'due_from', 'due_to']);`.
3. Viết hàm nội bộ `parseTaskFilters(query)` (không thêm vào `module.exports`):
   - Duyệt `for (const key of query.keys())`: nếu `!ALLOWED_TASK_FILTERS.has(key)` thì trả `{ ok: false, message: ... }` (bắt tham số lạ như `assignee=3`).
   - `q`: nếu `query.has('q')`, tính `const normalized = normalizeForSearch(query.get('q'))`; gán `q = normalized === '' ? null : normalized`. Không báo lỗi khi `q` rỗng.
   - `done`: nếu `query.has('done')`, gọi `parseFlag(query.get('done'))`; nếu kết quả `undefined` thì trả `{ ok: false, message: ... }`.
   - `assignee_id`: nếu `query.has('assignee_id')`, gọi `parseId(query.get('assignee_id'))`; nếu `null` thì trả `{ ok: false, message: ... }` (bắt cả chuỗi rỗng, `'abc'`, `'0'`, số âm).
   - `due_from`: nếu `query.has('due_from')`, kiểm tra `isValidDate(query.get('due_from'))`; nếu `false` thì trả `{ ok: false, message: ... }` (bắt cả chuỗi rỗng và ngày không có thật như `'2026-02-30'`).
   - `due_to`: kiểm tra tương tự `due_from`.
   - Nếu cả `due_from !== null` và `due_to !== null` và `due_from > due_to` (so sánh chuỗi ISO `YYYY-MM-DD`), trả `{ ok: false, message: ... }`.
   - Trả `{ ok: true, filters: { q, done, assignee_id, due_from, due_to } }`.
4. Trong `handleListTasks(req, res, params, query)`: gọi `const parsed = parseTaskFilters(query);`; nếu `!parsed.ok` thì gọi `return sendError(res, 400, 'INVALID_QUERY', parsed.message);`. Tạm giữ lọc `done` khi `parsed.filters.done !== null` rồi `sendJson(res, 200, tasks)`.
5. Không sửa `handleGetTask`, `handleCreateTask`, `handleCompleteTask`, và không đổi `module.exports`.

Run: `node scripts/try-request.js GET "/tasks?assignee_id=abc"; node scripts/try-request.js GET "/tasks?due_from=2026-02-30"; node scripts/try-request.js GET "/tasks?due_from=2026-12-14&due_to=2026-12-10"; node scripts/try-request.js GET "/tasks?assignee_id="; node scripts/try-request.js GET "/tasks?assignee=3"; node scripts/try-request.js GET "/tasks?done=maybe"`
Expected: cả 6 phản hồi (tiêu chí 14, 15, 16, 17, 18 và phần `done=maybe` của tiêu chí 19) đều in `HTTP 400` kèm `"code": "INVALID_QUERY"`.

---

### Task 3: Bổ sung tìm kiếm tên việc theo `q` trong `handleListTasks`

**Files:**
- Modify `src/routes/tasks.js`

**Interfaces:**
- Consumes: Task 1 (`normalizeForSearch`), Task 2 (`parseTaskFilters`)
- Produces: `handleListTasks` lọc thêm theo `filters.q` (khớp chuỗi con sau khi chuẩn hóa cả `task.title` và từ khóa bằng `normalizeForSearch`; bỏ qua khi `filters.q === null`).

1. Trong `handleListTasks`, sau khi lấy `let tasks = readTasks();` và kiểm tra `parsed.ok`:
   - Nếu `filters.q !== null`, lọc `tasks = tasks.filter(t => normalizeForSearch(t.title).includes(filters.q));`.
2. Giữ nguyên thứ tự mảng từ `readTasks()` và giữ nguyên phần lọc `done` hiện có.

Run: `node scripts/try-request.js GET "/tasks?q=đăng nhập"; node scripts/try-request.js GET "/tasks?q=ĐĂNG Nhập"; node scripts/try-request.js GET "/tasks?q=dang nhap"; node scripts/try-request.js GET "/tasks?q=dat phong"; node scripts/try-request.js GET "/tasks?q=  đăng   nhập "; node scripts/try-request.js GET "/tasks?q="; node scripts/try-request.js GET "/tasks?q=thanh toán"`
Expected: cả 7 phản hồi đều in `HTTP 200`; tiêu chí 1, 2, 3, 5 trả các việc `#1, #5`; tiêu chí 4 trả việc `#4`; tiêu chí 6 trả đủ `#1, #2, #3, #4, #5, #6`; tiêu chí 7 trả `[]`.

---

### Task 4: Bổ sung lọc theo `assignee_id`, `due_from`, `due_to` và kết hợp trong `handleListTasks`

**Files:**
- Modify `src/routes/tasks.js`

**Interfaces:**
- Consumes: Task 1 (`normalizeForSearch`), Task 2 (`parseTaskFilters`), Task 3 (lọc theo `q`)
- Produces: `handleListTasks` hoàn chỉnh với cả 5 bộ lọc (`q`, `done`, `assignee_id`, `due_from`, `due_to`) kết hợp bằng phép AND qua hàm nội bộ không export `matchesTaskFilters(task, filters)`.

1. Trong `src/routes/tasks.js`, viết hàm nội bộ không export `matchesTaskFilters(task, filters)`:
   - Nếu `filters.q !== null && !normalizeForSearch(task.title).includes(filters.q)` → `return false`.
   - Nếu `filters.done !== null && task.done !== filters.done` → `return false`.
   - Nếu `filters.assignee_id !== null && task.assignee_id !== filters.assignee_id` → `return false`.
   - Nếu `filters.due_from !== null && (task.due_date === null || task.due_date < filters.due_from)` → `return false`.
   - Nếu `filters.due_to !== null && (task.due_date === null || task.due_date > filters.due_to)` → `return false`.
   - Ngược lại `return true`.
2. Trong `handleListTasks`, thay các bước lọc rời bằng `const tasks = readTasks().filter(t => matchesTaskFilters(t, parsed.filters));` rồi `sendJson(res, 200, tasks);`.
3. Xác nhận `src/routes/tasks.js` không dùng `new Date()` hay `Date.now()` và không export hàm phụ.

Run: `node scripts/try-request.js GET "/tasks?assignee_id=3"; node scripts/try-request.js GET "/tasks?assignee_id=3&done=false"; node scripts/try-request.js GET "/tasks?q=bao cao&assignee_id=2&done=false"; node scripts/try-request.js GET "/tasks?due_from=2026-12-10&due_to=2026-12-14"; node scripts/try-request.js GET "/tasks?due_to=2026-12-31"; node scripts/try-request.js GET "/tasks?assignee_id=9"; node scripts/try-request.js GET /tasks`
Expected: cả 7 phản hồi đều in `HTTP 200`; tiêu chí 8 trả `#1, #5`; tiêu chí 9 trả `#5`; tiêu chí 10 trả `#3`; tiêu chí 11 trả `#2, #3, #5`; tiêu chí 12 trả `#1, #2, #3, #5, #6` (loại `#4`); tiêu chí 13 trả `[]`; `GET /tasks` (tiêu chí 19) trả đủ `#1, #2, #3, #4, #5, #6`.

---

### Task 5: Viết bộ test tự động mới trong `test/task-search-filter.test.js`

**Files:**
- Create `test/task-search-filter.test.js`

**Interfaces:**
- Consumes: Task 1, Task 2, Task 3, Task 4 (hành vi `GET /tasks` qua `startApp` của `test/test-helpers.js`)
- Produces: 5 test case tự động chạy bằng `node --test`, độc lập với `data/` (không sửa tệp test cũ).

1. Tạo `test/task-search-filter.test.js`, require `node:test`, `node:assert/strict`, và `{ startApp }` từ `./test-helpers`.
2. Khai báo mảng `TASKS` cố định gồm việc có dấu, có chữ `Đ`, việc có `due_date: null`, việc ở sát hai biên ngày, việc của nhiều `assignee_id`, việc `done: true`/`false`.
3. Viết đúng 5 khối `test(...)`, mỗi khối gọi `app.close()` trong `finally`:
   - Tìm `q`: một phần tên, không phân biệt hoa thường, không phân biệt dấu, `đ` thành `d`, khoảng trắng thừa đầu/cuối/giữa, và không khớp trả `[]`.
   - `q=` rỗng và `q` chỉ có khoảng trắng trả đủ danh sách như `GET /tasks`.
   - Lọc đơn và kết hợp AND: `assignee_id`, `assignee_id=9` trả `[]`, `assignee_id` + `done`, `q` + `assignee_id` + `done`.
   - Lọc khoảng hạn: đủ hai đầu `due_from` + `due_to` (tính cả biên, bỏ việc `due_date: null`), chỉ `due_to`, chỉ `due_from`.
   - Lỗi HTTP 400 `INVALID_QUERY`: `assignee_id=abc`, `assignee_id=`, `due_from=2026-02-30`, `due_to=`, `due_from=2026-12-14&due_to=2026-12-10`, tham số lạ `assignee=3`, `done=maybe`.

Run: `node --test test/task-search-filter.test.js`
Expected: `node --test` kết thúc với exit code 0, in `tests 5`, `pass 5`, `fail 0`.

---

### Task 6: Cập nhật `docs/api.md` và chạy kiểm toàn cục

**Files:**
- Modify `docs/api.md`

**Interfaces:**
- Consumes: Task 2, Task 3, Task 4, Task 5
- Produces: dòng `GET /tasks` trong bảng `docs/api.md` phản ánh đủ 5 tham số `q`, `done`, `assignee_id`, `due_from`, `due_to` và lỗi `400 INVALID_QUERY`.

1. Cập nhật duy nhất dòng `GET | /tasks` trong bảng ở `docs/api.md` để ghi rõ các tham số tùy chọn:
   - `q` (tìm một phần tên việc, không phân biệt hoa thường, dấu, `đ`/`d`, khoảng trắng thừa; rỗng là không tìm)
   - `done` (`true`/`false`)
   - `assignee_id` (số nguyên dương; không tồn tại trả `[]`)
   - `due_from`, `due_to` (`YYYY-MM-DD`, tính cả hai đầu, bỏ việc chưa có hạn, `due_from <= due_to`)
   - Kết hợp nhiều bộ lọc theo điều kiện AND; tham số rỗng (trừ `q`), sai dạng, khoảng hạn ngược hoặc tham số lạ trả `400 INVALID_QUERY`.
2. Không sửa các dòng endpoint khác hoặc danh sách mã lỗi đang dùng.

Run: `npm run check; git status --short data/`
Expected: in `Kiểm tên: 0 lỗi.`, `node --test` báo `tests 11`, `pass 11`, `fail 0` (6 test cũ + 5 test mới từ Task 5), và `git status --short data/` không in dòng nào (0 dòng đầu ra).
