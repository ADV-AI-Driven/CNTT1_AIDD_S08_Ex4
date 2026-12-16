# API của todo-api

Bảng này là hợp đồng với app di động (Hà) và công cụ báo cáo của phòng. Mỗi route mới thêm một dòng.

| Phương thức | Đường dẫn | Thân yêu cầu | Trả về | Lỗi |
|---|---|---|---|---|
| GET | `/tasks` | | 200, mảng việc; `?done=true` hoặc `?done=false` để lọc | 400 `INVALID_QUERY` |
| POST | `/tasks` | `title`, `due_date` (tùy chọn), `assignee_id` (tùy chọn) | 201, việc vừa thêm | 400 `INVALID_JSON`, `INVALID_TITLE`, `INVALID_DATE`, `INVALID_ASSIGNEE` |
| GET | `/tasks/:id` | | 200, một việc | 400 `INVALID_ID`, 404 `TASK_NOT_FOUND` |
| POST | `/tasks/:id/complete` | | 200, việc đã đánh dấu xong | 400 `INVALID_ID`, 404 `TASK_NOT_FOUND` |
| GET | `/members` | | 200, thành viên kèm `open_task_count` | |
| GET | `/reports/weekly` | | 200, báo cáo tuần: `today`, `due_this_week`, `done_count`, `open_count` | |

Một việc:

```json
{ "id": 2, "title": "Chuẩn bị dữ liệu demo", "assignee_id": 2, "due_date": "2026-12-10", "done": false }
```

Lỗi luôn có dạng:

```json
{ "error": { "code": "TASK_NOT_FOUND", "message": "Không có việc #9." } }
```

Mã lỗi đang dùng: `INVALID_JSON`, `INVALID_ID`, `INVALID_TITLE`, `INVALID_DATE`, `INVALID_ASSIGNEE`, `INVALID_QUERY`, `TASK_NOT_FOUND`, `ROUTE_NOT_FOUND`, `SERVER_ERROR`.
