# BlueMoon – Dev2 Update (11/12/2026)

## Phạm vi cập nhật
Tiếp tục từ mục 10.6 của `README_DEV2_PROGRESS_CURRENT`: kiểm tra `Contribution.java`, quy tắc trạng thái đóng góp và truy vấn thống kê. Chỉ thay đổi source Dev2; không sửa migration V1–V7 hoặc module Dev1.

## Thay đổi đã thực hiện trong source

### 1. Contribution status
- Thêm `ContributionStatus` với hai giá trị `CONFIRMED`, `VOIDED`, khớp CHECK constraint trạng thái trong V6.
- Ánh xạ `Contribution.status` vào cột `trang_thai` (NOT NULL).
- Mặc định trạng thái mới là `CONFIRMED` tại Entity và khi tạo qua Service.

### 2. Người Admin ghi nhận
- Chuyển quan hệ `Contribution.recordedBy` thành bắt buộc (`optional=false`, `nullable=false`), phù hợp `admin_id NOT NULL` trong V6.
- Bỏ cách bắt `BusinessException` rồi bỏ qua.
- Service lấy `CurrentUser.adminId()` và yêu cầu Admin tồn tại; nếu không xác thực hoặc không tìm thấy Admin thì dừng giao dịch, không lưu Contribution.

### 3. Statistics
- Truy vấn `ContributionRepository.statisticsByApartment()` chỉ tổng hợp bản ghi `CONFIRMED`.
- Bản ghi `VOIDED` không được cộng vào tổng tiền và số hộ tham gia thống kê.

### 4. Unit test
Đã thay test scaffold chỉ kiểm tra khởi tạo Service bằng 3 test nghiệp vụ:
- Tạo đóng góp hợp lệ: lưu trạng thái `CONFIRMED` và đúng Admin hiện tại.
- Không tìm thấy Admin: ném `NotFoundException`, không lưu dữ liệu.
- Không có Admin đăng nhập: không nuốt lỗi xác thực, không lưu dữ liệu.

## Kết quả kiểm tra
Đã thử chạy:

```bash
bash gradlew test --tests 'com.bluemoon.contribution.ContributionServiceTest'
```

Không chạy được vì Gradle Wrapper cần tải Gradle 9.9.3 từ `services.gradle.org`, nhưng môi trường hiện tại không có kết nối DNS/Internet (`UnknownHostException`). Vì vậy:
- Chưa xác nhận compile/test pass.
- Không ghi nhận `BUILD SUCCESSFUL`.
- Cần chạy lại lệnh trên máy phát triển có Gradle distribution/dependency cache.

## Vấn đề kiến trúc vẫn còn – không tự ý sửa
Migration V6 hiện vẫn không tương thích tổng thể với Entity Contribution:
- V6 dùng `dot_dong_gop_id`; Entity dùng `ky_thu_id`.
- V6 không có `loai_khoan_thu_id`; Entity đang ánh xạ trường này.
- V6 dùng `so_tien_dong_gop`; Entity đang ánh xạ `so_tien_thuc_nhan`.
- V6 định nghĩa `ngay_dong_gop TIMESTAMP`; Entity dùng `LocalDate`.
- V6 còn tạo bảng `dot_dong_gop_tu_nguyen`, trong khi source chưa có Entity/Repository/Service quản lý chiến dịch riêng.

Do README tiến độ yêu cầu không tự sửa migration V1–V7, các điểm trên được giữ lại làm quyết định cần nhóm duyệt ERD/API Contract. Bản cập nhật này chỉ xử lý status/Admin/statistics trong mô hình Java hiện tại; không tuyên bố Contribution đã tích hợp được với V6.

## File đã thay đổi
- `src/main/java/com/bluemoon/contribution/entity/Contribution.java`
- `src/main/java/com/bluemoon/contribution/entity/ContributionStatus.java` (mới)
- `src/main/java/com/bluemoon/contribution/service/ContributionService.java`
- `src/main/java/com/bluemoon/contribution/repository/ContributionRepository.java`
- `src/test/java/com/bluemoon/contribution/ContributionServiceTest.java`

## Việc tiếp theo
1. Chạy test Contribution trên máy có Gradle và dependency cache.
2. Hai Dev chốt mô hình đóng góp: `FeePeriod + FeeType` hay campaign table riêng.
3. Sau khi chốt ERD, đồng bộ migration và Entity bằng migration mới nếu V6 đã được chia sẻ/áp dụng.
4. Bổ sung integration test PostgreSQL cho truy vấn thống kê, xác nhận `VOIDED` không được tính.
5. Tiếp tục đối chiếu Receipt với Payment/Contribution và V6.
