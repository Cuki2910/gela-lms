# GELA LMS — Runbook demo tối thiểu

## Tài khoản local

| Vai trò | Tài khoản | Mật khẩu |
| --- | --- | --- |
| Admin | `demo.admin@gela.edu.vn` | `gela123` |
| Teacher | `demo.john@gela.edu.vn` | `gela123` |
| Student | `demo.khang@gela.edu.vn` | `gela123` |
| Parent | `demo.parent@gela.edu.vn` | `gela123` |

Không dùng mật khẩu demo trên production.

## Kịch bản 10–12 phút

1. **Admin — 2 phút:** Tổng quan → Người dùng → Cơ cấu đào tạo → Khóa học → `Grade 1 English`.
2. **Teacher — 3 phút:** Lớp của tôi → Điểm danh → Khang có mặt, An vắng → xác nhận → mở assignment.
3. **Student — 2 phút:** Khóa học → assignment → nhập nội dung → nộp chính thức.
4. **Teacher — 2 phút:** Mở submission → chấm `9/10` → nhận xét → công bố.
5. **Student/Parent — 2 phút:** Student xem Điểm và Thông báo; Parent xem đúng Khang, chuyên cần, điểm released.
6. **Admin — 1 phút:** Báo cáo → Nhật ký; chỉ actor, action, object, time.

## Nội dung mẫu

Submission: `My favourite animal is a dolphin because it is intelligent and friendly.`

Nhận xét: `Ý rõ ràng, dùng từ tốt. Em chú ý phát âm intelligent.`

## Dự phòng

- Attendance lỗi tạo mới: dùng session seed.
- Submission đã tồn tại: dùng resubmit.
- Notification chậm: xem gradebook trước.
- Không dùng S3/R2, email, SMS, Zoom/Meet.

## Checklist

- [ ] `npm run seed`
- [ ] `npm run check:demo`
- [ ] `npm run typecheck`
- [ ] Bốn role đăng nhập được.
- [ ] Course và assignment chưa hết hạn.
- [ ] Parent chỉ thấy Khang.
- [ ] Reports và Audit mở được.
- [ ] Diễn tập dưới 12 phút.
