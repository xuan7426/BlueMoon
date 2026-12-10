# BlueMoon Backend – Dev 2 Progress & Issue Tracker

> **Ngày rà soát:** 11/12/2026  
> **Nguồn đối chiếu:** `backend.zip`, `BlueMoon_Backend_Flowcode (1).xlsx` và `De tai bai tap lon.pdf` do nhóm cung cấp.  
> **Phạm vi:** Các module nghiệp vụ được phân công cho Dev 2 và các điểm tích hợp trực tiếp với Dev 1.  
> **Package Java:** `com.bluemoon`  
> **Thư mục Gradle:** `backend/demo/`

> **Lưu ý trạng thái:** Tài liệu này mô tả source có trong ZIP tại thời điểm rà soát. Việc có file source không đồng nghĩa chức năng đã chạy đúng. Các lỗi được đánh dấu `CẦN SỬA` là vấn đề phát hiện khi đối chiếu mã Java với migration hoặc quy tắc nghiệp vụ; chưa được coi là đã khắc phục.

---

## 1. Tổng quan và kết luận

Theo file phân công Dev và Flowcode Backend, Dev 2 phụ trách:

- Quản lý loại khoản thu và đơn giá: `FeeType`, `FeePrice`.
- Quản lý kỳ thu/đợt vận động: `FeePeriod`.
- Lập danh sách khoản phải thu: `Receivable`.
- Ghi nhận thanh toán và lịch sử điều chỉnh: `Payment`, `PaymentAdjustment`.
- Cung cấp dữ liệu phiếu thu: `Receipt`.
- Ghi nhận đóng góp tự nguyện: `Contribution`.
- Thống kê: `Statistics`.
- Tra cứu tổng hợp nếu API Contract xác nhận cần module riêng: `Search`.
- Unit test cho các nghiệp vụ thuộc Dev 2.

### 1.1. Trạng thái source hiện tại

| Module | Source hiện có | Trạng thái rà soát |
|---|---|---|
| FeeType / FeePrice | Có | Đã có cấu trúc và nghiệp vụ chính; cần tiếp tục kiểm thử |
| FeePeriod | Có | Đã có cấu trúc và nghiệp vụ chính; cần chốt quan hệ với FeeType |
| Receivable | Có | CẦN SỬA: Entity không khớp V5 |
| Payment / Adjustment | Có | CẦN SỬA: Entity và logic điều chỉnh không khớp V5 |
| Receipt | Có | Có API đọc dữ liệu suy ra từ Payment; chưa thống nhất với bảng `phieu_thu` trong V6 |
| Contribution | Có | CẦN SỬA: Entity không khớp mô hình bảng trong V6 |
| Statistics | Có | Có API tổng quan, theo loại khoản thu và đóng góp; cần kiểm thử và chốt quy tắc thống kê |
| Search tổng hợp | Chưa thấy source trong ZIP | Chưa triển khai/Chưa xác nhận cần thiết |
| Unit test Dev 2 | Có 6 test class | Có 23 test method; độ bao phủ chưa đủ và chưa có bằng chứng tất cả test pass |

**Kết luận:** Dev 2 đã có source cho hầu hết module nghiệp vụ được phân công. Tuy nhiên, chưa thể kết luận phần Dev 2 hoàn thành hoặc sẵn sàng nghiệm thu do các migration V5, V6 chưa đồng bộ với Entity Java và một số quy tắc nghiệp vụ còn phải thống nhất.

## 2. Cấu trúc module Dev 2

Các package nghiệp vụ Dev 2 hiện có trong `backend/demo/src/main/java/com/bluemoon/`:

```text
com/bluemoon/
├── fee/
│   ├── controller/
│   │   └── FeeTypeController.java
│   ├── dto/
│   │   ├── request/
│   │   │   ├── CreateFeePriceRequest.java
│   │   │   ├── CreateFeeTypeRequest.java
│   │   │   └── UpdateFeeTypeRequest.java
│   │   └── response/
│   │       ├── FeePriceResponse.java
│   │       └── FeeTypeResponse.java
│   ├── entity/
│   │   ├── FeePrice.java
│   │   └── FeeType.java
│   ├── mapper/
│   │   └── FeeTypeMapper.java
│   ├── repository/
│   │   ├── FeePriceRepository.java
│   │   └── FeeTypeRepository.java
│   └── service/
│       └── FeeTypeService.java
│
├── collection/
│   ├── controller/
│   │   ├── FeePeriodController.java
│   │   └── ReceivableController.java
│   ├── dto/
│   │   ├── request/
│   │   │   ├── CreateFeePeriodRequest.java
│   │   │   ├── GenerateReceivablesRequest.java
│   │   │   └── UpdateFeePeriodStatusRequest.java
│   │   └── response/
│   │       ├── FeePeriodResponse.java
│   │       ├── ReceivablePreviewResponse.java
│   │       └── ReceivableResponse.java
│   ├── entity/
│   │   ├── FeePeriod.java
│   │   ├── FeePeriodType.java
│   │   ├── Receivable.java
│   │   └── ReceivableStatus.java
│   ├── repository/
│   │   ├── FeePeriodRepository.java
│   │   └── ReceivableRepository.java
│   └── service/
│       ├── FeePeriodService.java
│       └── ReceivableService.java
│
├── payment/
│   ├── controller/PaymentController.java
│   ├── dto/
│   │   ├── request/
│   │   │   ├── AdjustPaymentRequest.java
│   │   │   └── CreatePaymentRequest.java
│   │   └── response/
│   │       ├── PaymentAdjustmentResponse.java
│   │       ├── PaymentDetailResponse.java
│   │       └── PaymentResponse.java
│   ├── entity/
│   │   ├── Payment.java
│   │   ├── PaymentAdjustment.java
│   │   ├── PaymentMethod.java
│   │   └── PaymentStatus.java
│   ├── mapper/PaymentMapper.java
│   ├── repository/
│   │   ├── PaymentAdjustmentRepository.java
│   │   └── PaymentRepository.java
│   └── service/PaymentService.java
│
├── receipt/
│   ├── controller/ReceiptController.java
│   ├── dto/response/ReceiptResponse.java
│   ├── mapper/ReceiptMapper.java
│   └── service/ReceiptService.java
│
├── contribution/
│   ├── controller/ContributionController.java
│   ├── dto/
│   │   ├── request/CreateContributionRequest.java
│   │   └── response/ContributionResponse.java
│   ├── entity/Contribution.java
│   ├── repository/ContributionRepository.java
│   └── service/ContributionService.java
│
└── statistics/
    ├── controller/StatisticsController.java
    ├── dto/response/
    │   ├── ContributionStatisticsResponse.java
    │   ├── FeeStatisticsResponse.java
    │   └── OverviewStatisticsResponse.java
    ├── repository/StatisticsRepository.java
    └── service/StatisticsService.java
```

Test Dev 2:

```text
src/test/java/com/bluemoon/
├── fee/service/FeeTypeServiceTest.java
├── collection/service/FeePeriodServiceTest.java
├── collection/ReceivableServiceTest.java
├── payment/PaymentServiceTest.java
├── contribution/ContributionServiceTest.java
└── statistics/StatisticsServiceTest.java
```

## 3. Mô tả chức năng đã có

### 3.1. FeeType – quản lý loại khoản thu

Source hiện có API quản lý loại khoản thu tại `/api/fee-types`.

Các chức năng có trong code:
- Tạo loại khoản thu.
- Xem danh sách và chi tiết.
- Cập nhật thông tin loại khoản thu.
- Tìm kiếm/lọc theo mã, tên, nhóm, trạng thái và tính bắt buộc.
- Phân biệt khoản thu bắt buộc và khoản đóng góp tự nguyện.
- Quản lý thông tin đơn vị tính, cách tính và chu kỳ thu.

Các query parameter tìm kiếm được hỗ trợ trong Controller/Service:
- `code`
- `name`
- `category`
- `status`
- `mandatory`

Ví dụ:

```http
GET /api/fee-types?name=dich%20vu&category=BAT_BUOC&status=DANG_AP_DUNG
```

Cần đối chiếu DTO và enum thực tế trước khi Frontend sử dụng các giá trị lọc; không tự suy đoán giá trị enum ngoài source.

### 3.2. FeePrice – quản lý đơn giá

Đơn giá được quản lý theo khoảng thời gian hiệu lực.

API tra cứu đơn giá hiệu lực:

```http
GET /api/fee-types/{id}/prices/effective?date=2026-12-10
```

Quy tắc trong source:
- `validFrom <= date`.
- `validTo` phải bằng hoặc sau ngày tra cứu, hoặc không có ngày kết thúc.
- Không tìm thấy đơn giá phù hợp: trả lỗi không tìm thấy.
- Có nhiều đơn giá cùng hiệu lực: trả lỗi xung đột thay vì tự chọn một đơn giá.
- Khi thêm đơn giá, Service kiểm tra khoảng thời gian chồng lấn.

`CreateFeeTypeRequest` có `initialPrice` tùy chọn. Khi cung cấp đơn giá ban đầu, FeeType và FeePrice được tạo trong cùng transaction. Việc thay đổi đơn giá mới không được làm thay đổi ngược khoản phải thu đã lập; khoản phải thu cần lưu snapshot đơn giá và dữ liệu tính phí.

### 3.3. FeePeriod – quản lý kỳ thu/đợt vận động

Source hiện có:
- `FeePeriod`
- `FeePeriodType`
- `FeePeriodController`
- `FeePeriodService`
- `FeePeriodRepository`

Các loại kỳ/đợt đang được biểu diễn:
- `DINH_KY`: kỳ thu định kỳ.
- `VAN_DONG`: đợt vận động đóng góp tự nguyện.

API gốc:

```http
/api/fee-periods
```

Các bộ lọc có trong source:
- `periodType`
- `status`
- `fromDate`
- `toDate`

Hai tham số ngày dùng để lọc kỳ có giao với khoảng ngày truy vấn. Source có kiểm tra `toDate` không được trước `fromDate`.

**Điểm cần thống nhất:** Hiện chưa có quan hệ trực tiếp `FeePeriod` – `FeeType` trong mô hình đang dùng. Cần chốt với Dev 1 và cập nhật ERD/Data Dictionary/API Contract trước khi mở rộng nghiệp vụ lập khoản phải thu.

### 3.4. Receivable – lập khoản phải thu

Source hiện có:
- `ReceivableController`
- `ReceivableService`
- `ReceivableRepository`
- `Receivable`
- `ReceivableStatus`
- Request lập khoản phải thu và Response/Preview.

Nghiệp vụ được triển khai trong Service gồm:
- Tính khoản phải thu theo diện tích và đơn giá.
- Lấy đơn giá có hiệu lực tại thời điểm lập.
- Lưu snapshot diện tích, đơn giá, cách tính và tính bắt buộc.
- Kiểm tra căn hộ đủ điều kiện.
- Kiểm tra khoản phải thu trùng theo căn hộ, kỳ thu và loại khoản thu.
- Có bước preview dữ liệu trước khi tạo khoản phải thu.

**Lỗi cần sửa:** Entity `Receivable` hiện ánh xạ các cột `ma_khoan_phai_thu`, `dien_tich_snapshot`, `don_gia_snapshot`, `cach_tinh_snapshot`, `bat_buoc_snapshot`; nhưng V5 hiện tại không tạo đầy đủ các cột này. V5 đang dùng `dien_tich_ap_dung`, `don_gia_ap_dung` và thiếu các cột mã/snapshot còn lại. Cần thống nhất Entity với schema trước khi chạy tích hợp.

**Việc cần kiểm tra/bổ sung:**
- Xác định rõ `suggestedAmount` trong `GenerateReceivablesRequest` có còn cần thiết không; hiện cần làm rõ vì Service không sử dụng trường này.
- Xử lý lỗi vi phạm UNIQUE constraint khi hai request đồng thời cùng lập một khoản phải thu; không chỉ dựa vào kiểm tra `exists` ở Service.
- Chốt rõ các trạng thái khoản phải thu và điều kiện được phép thanh toán/hủy.

### 3.5. Payment – ghi nhận thanh toán và điều chỉnh

Source hiện có:
- `PaymentController`
- `PaymentService`
- `PaymentRepository`
- `Payment`
- `PaymentAdjustment`
- `PaymentAdjustmentRepository`
- Request/Response và Mapper.

Các nghiệp vụ có trong Service:
- Ghi nhận thanh toán cho khoản phải thu.
- Kiểm tra số tiền thanh toán và số dư.
- Hỗ trợ thanh toán một phần/nhiều lần.
- Cập nhật số tiền đã thu và trạng thái khoản phải thu.
- Khóa khoản phải thu trong thao tác thanh toán để hạn chế cập nhật đồng thời.
- Hủy giao dịch và ghi lịch sử điều chỉnh.

**Các lỗi phải sửa do không khớp V5:**

1. `Payment.amount` ánh xạ cột `so_tien`, trong khi V5 tạo `so_tien_thanh_toan`.
2. `Payment.receiptNumber` ánh xạ `so_phieu_thu`, nhưng V5 không tạo cột này.
3. `Payment.recordedBy` cho phép null trong Entity, trong khi V5 quy định `admin_id NOT NULL`.
4. `PaymentAdjustment.action` ánh xạ `hanh_dong`, trong khi V5 tạo `loai_dieu_chinh`.
5. V5 chỉ cho phép `loai_dieu_chinh` là `VOID`, `CORRECTION`, `REFUND`; nhưng `PaymentService.cancel()` đang ghi `CANCEL`.
6. `PaymentStatus` trong Java có `CANCELLED`, trong khi CHECK constraint V5 dùng `VOIDED`.

Các điểm trên phải được thống nhất ở cả Java và SQL. Không nên chỉ đổi tên cột riêng lẻ mà bỏ qua quy ước trạng thái và nghiệp vụ hủy.

**Việc cần kiểm tra/bổ sung:**
- Chặn thanh toán nếu khoản phải thu đã bị hủy hoặc không ở trạng thái hợp lệ.
- Không cho hủy giao dịch đã hủy lần trước.
- Kiểm tra người thao tác hiện tại; không nuốt lỗi xác thực rồi tiếp tục lưu giao dịch với Admin null.
- Bổ sung test thanh toán đồng thời, thanh toán vượt số dư, hủy giao dịch và rollback.
- Quy định rõ quyền và điều kiện điều chỉnh giao dịch.

### 3.6. Receipt – dữ liệu phiếu thu

Source hiện có:
- `ReceiptController`
- `ReceiptService`
- `ReceiptMapper`
- `ReceiptResponse`

API gốc:

```http
/api/receipts
/api/receipts/{paymentId}
```

Trong code hiện tại, phiếu thu được dựng từ giao dịch Payment đã xác nhận; `ReceiptService` không lưu một Entity `Receipt` riêng. Giao dịch không còn trạng thái xác nhận không được trả về như phiếu thu hợp lệ.

**Mâu thuẫn cần chốt:** V6 lại tạo bảng `phieu_thu` độc lập với các cột `ma_phieu_thu`, `giao_dich_id`, `dong_gop_id`, `so_tien`, `trang_thai`, trong khi Java không có Entity/Repository để thao tác bảng này. Đồng thời số phiếu thu hiện được đặt trong `Payment.receiptNumber`.

Nhóm cần chọn một mô hình duy nhất:

- **Phương án A – Receipt suy ra từ Payment/Contribution:** Không duy trì bảng `phieu_thu`; số phiếu và dữ liệu cần in được lấy từ giao dịch nguồn. Cần xử lý cả phiếu thu cho đóng góp nếu nghiệp vụ yêu cầu.
- **Phương án B – Receipt là dữ liệu riêng:** Giữ bảng `phieu_thu`, bổ sung Entity/Repository/Service và quy tắc tạo/hủy phiếu; thống nhất quan hệ với Payment và Contribution.

Không để V6 tạo bảng riêng trong khi Java chỉ đọc Payment mà không có quyết định kiến trúc rõ ràng. Việc xuất PDF/in phiếu cũng cần được xác định là do Backend hay Frontend đảm nhiệm.

### 3.7. Contribution – đóng góp tự nguyện

Source hiện có:
- `ContributionController`
- `ContributionService`
- `ContributionRepository`
- `Contribution`
- Request/Response.

API gốc:

```http
/api/contributions
```

API tìm kiếm có các bộ lọc:
- `apartmentId`
- `feePeriodId`
- `feeTypeId`
- `fromDate`
- `toDate`

Source hiện mô hình hóa Contribution thông qua:
- Căn hộ (`can_ho_id`)
- Kỳ/đợt thu (`ky_thu_id`)
- Loại khoản thu (`loai_khoan_thu_id`)
- Số tiền thực nhận (`so_tien_thuc_nhan`)
- Phương thức, ngày đóng góp, Admin ghi nhận và ghi chú.

Cách tiếp cận này phù hợp với nguyên tắc nghiệp vụ: đóng góp tự nguyện không được biến thành công nợ bắt buộc đối với hộ không tham gia.

**Lỗi cần sửa:** V6 hiện thiết kế `dong_gop_tu_nguyen` theo `dot_dong_gop_id`, `so_tien_dong_gop` và không có `ky_thu_id`, `loai_khoan_thu_id`, `so_tien_thuc_nhan`. Entity Java lại yêu cầu các cột sau. Hai mô hình không tương thích.

V6 còn có bảng `dot_dong_gop_tu_nguyen`, nhưng Java hiện không có Entity/Repository/Service tương ứng để quản lý bảng chiến dịch này.

Cần chốt một trong hai hướng:
- Dùng `FeePeriod` loại `VAN_DONG` + `FeeType` tự nguyện như Java hiện tại; khi đó sửa V6 cho khớp và không tạo mô hình chiến dịch trùng lặp.
- Dùng bảng chiến dịch riêng `dot_dong_gop_tu_nguyen`; khi đó phải bổ sung Entity/Repository/Service và điều chỉnh API/Entity Contribution.

Không tự sửa V6 theo một hướng trước khi nhóm duyệt ERD và API Contract.

**Việc cần kiểm tra/bổ sung:**
- Bổ sung quy tắc hủy/điều chỉnh đóng góp nếu nghiệp vụ cần.
- Nếu có trạng thái `VOIDED` trong database thì Java phải có trường trạng thái và logic tương ứng.
- Kiểm tra ngày đóng góp nằm trong khoảng đợt vận động và trạng thái đợt cho phép nhận đóng góp.
- Không ghi nhận Admin null khi database yêu cầu Admin bắt buộc.

### 3.8. Statistics – thống kê

Source hiện có ba endpoint:

```http
GET /api/statistics/overview
GET /api/statistics/fees
GET /api/statistics/contributions
```

Có bộ lọc `fromDate`, `toDate`; Service kiểm tra khoảng ngày hợp lệ.

Các nhóm dữ liệu:
- Tổng phải thu.
- Tổng đã thu.
- Tổng còn lại.
- Tỷ lệ thu.
- Số liệu theo loại khoản thu.
- Tổng đóng góp tự nguyện và chi tiết theo căn hộ.

Service có xử lý trường hợp tổng phải thu bằng 0 để tránh chia cho 0.

**Việc cần chốt/kiểm tra:**
- Báo cáo được lọc theo ngày của kỳ thu, ngày ghi nhận thanh toán hay cả hai? Cần thống nhất ý nghĩa từng endpoint.
- Xác minh truy vấn loại trừ giao dịch đã hủy và cập nhật đúng số đã thu sau khi hủy.
- Đảm bảo đóng góp tự nguyện không được cộng vào tổng công nợ bắt buộc.
- Kiểm tra trường hợp không có dữ liệu, chỉ có khoản phải thu chưa thu, thanh toán một phần, đã thu đủ và có giao dịch bị hủy.
- Xác minh số hộ tham gia đóng góp là số căn hộ duy nhất, không phải số bản ghi đóng góp nếu một hộ đóng nhiều lần.

### 3.9. Search tổng hợp

Flowcode có liệt kê module Search tổng hợp như một khả năng phục vụ UC27–UC28, nhưng trong ZIP hiện tại không thấy package `com.bluemoon.search`.

Chưa nên tự tạo module Search nếu các Controller chuyên biệt đã đáp ứng nhu cầu tra cứu. Dev 2 và Frontend cần chốt API Contract trước; tránh nhân đôi logic tìm kiếm của ApartmentService, ResidentService, FeeTypeService, ReceivableService và PaymentService.

## 4. Kiểm tra Database Migration

Các migration Dev 2 hiện có trong source:

```text
src/main/resources/db/migration/
├── V4__create_fee_and_collection_period.sql
├── V5__create_receivable_payment.sql
└── V6__create_contribution_receipt.sql
```

### 4.1. V4 – Fee và FeePeriod

V4 tạo các bảng:
- `loai_khoan_thu`
- `bang_don_gia`
- `ky_thu`

Đây là migration nền cho FeeType, FeePrice và FeePeriod.

Cần xác minh tên file migration, schema và nội dung thực tế với Flowcode/ERD trước khi chốt tài liệu. Trong workbook Flowcode, tên dự kiến của V4 là `V4__create_fee_catalog_period.sql`, còn source ZIP dùng `V4__create_fee_and_collection_period.sql`. Tên file đã chạy trên môi trường chung không được tự ý đổi.

### 4.2. V5 – Receivable và Payment

V5 tạo:
- `khoan_phai_thu`
- `giao_dich_thanh_toan`
- `lich_su_dieu_chinh_thanh_toan`

Các điểm không khớp với Java:

| Nội dung | Java Entity | V5 SQL | Việc cần làm |
|---|---|---|---|
| Mã khoản phải thu | `ma_khoan_phai_thu` | Không có | Bổ sung cột hoặc sửa Entity theo thiết kế được duyệt |
| Snapshot diện tích | `dien_tich_snapshot` | `dien_tich_ap_dung` | Thống nhất tên |
| Snapshot đơn giá | `don_gia_snapshot` | `don_gia_ap_dung` | Thống nhất tên |
| Cách tính snapshot | `cach_tinh_snapshot` | Không có | Bổ sung hoặc bỏ khỏi Entity có chủ đích |
| Bắt buộc snapshot | `bat_buoc_snapshot` | Không có | Bổ sung hoặc bỏ khỏi Entity có chủ đích |
| Số tiền Payment | `so_tien` | `so_tien_thanh_toan` | Thống nhất tên |
| Số phiếu thu | `so_phieu_thu` | Không có | Chốt mô hình Receipt |
| Hành động điều chỉnh | `hanh_dong` | `loai_dieu_chinh` | Thống nhất tên |
| Trạng thái Payment | `CANCELLED` | `VOIDED` | Thống nhất enum/CHECK |
| Hành động hủy | `CANCEL` | CHECK không cho phép | Thống nhất giá trị hợp lệ |

### 4.3. V6 – Contribution và Receipt

V6 tạo:
- `dot_dong_gop_tu_nguyen`
- `dong_gop_tu_nguyen`
- `phieu_thu`

Các điểm không khớp với Java:

| Nội dung | Java Contribution | V6 SQL | Việc cần làm |
|---|---|---|---|
| Liên kết kỳ/đợt | `ky_thu_id` | `dot_dong_gop_id` | Chốt FeePeriod hay bảng chiến dịch riêng |
| Liên kết loại khoản thu | `loai_khoan_thu_id` | Không có | Thống nhất mô hình |
| Số tiền thực nhận | `so_tien_thuc_nhan` | `so_tien_dong_gop` | Thống nhất tên |
| Trạng thái Contribution | Entity chưa ánh xạ | SQL có `trang_thai` | Bổ sung trạng thái/logic hoặc điều chỉnh schema |
| Người ghi nhận | Entity cho phép null | SQL `admin_id NOT NULL` | Bắt buộc lấy Admin hợp lệ |
| Receipt | Không có Entity riêng | Có bảng `phieu_thu` | Chốt mô hình Receipt |

### 4.4. Nguyên tắc sửa migration

- Không sửa V1–V3 thuộc phạm vi Dev 1 khi chưa thống nhất.
- Không chỉnh sửa nội dung V4–V6 nếu migration đã được áp dụng trên database dùng chung hoặc đã được thành viên khác pull về và chạy.
- Nếu migration đã chạy, tạo migration mới (ví dụ V7) để điều chỉnh schema.
- Chỉ tạo V7 sau khi nhóm thống nhất thiết kế và xác nhận version hiện tại trên database.
- Nếu V5/V6 chưa từng được áp dụng ở bất kỳ môi trường dùng chung nào, nhóm có thể thống nhất cách xử lý lịch sử migration trước khi commit; không tự ý xóa/sửa migration đã chia sẻ.
- Sau khi sửa, chạy Flyway validate/migrate trên database thử nghiệm sạch và database có lịch sử migration tương ứng.

## 5. Tích hợp với Dev 1

Dev 2 phụ thuộc trực tiếp vào các thành phần Core do Dev 1 sở hữu:

| Thành phần Dev 1 | Mục đích Dev 2 sử dụng |
|---|---|
| `Apartment` / `ApartmentRepository` / `ApartmentService` | Lấy căn hộ, diện tích, trạng thái để lập khoản phải thu và ghi nhận đóng góp |
| `AdminUser` / `AdminUserRepository` | Ghi nhận Admin thực hiện thanh toán, điều chỉnh và đóng góp |
| `CurrentUser` / Security | Xác định tài khoản Admin đang đăng nhập |
| `ApiResponse`, `BusinessException`, `NotFoundException`, `GlobalExceptionHandler` | Dùng chung response và xử lý lỗi |
| Cấu hình Spring Boot / component scan | Đảm bảo các package `com.bluemoon.*` được scan |

Nguyên tắc tích hợp:
- Không tạo Entity Apartment hoặc AdminUser thứ hai trong package Dev 2.
- Không bỏ qua lỗi lấy CurrentUser/Admin để tiếp tục lưu nghiệp vụ có yêu cầu người thao tác.
- Tất cả Java production code thuộc package `com.bluemoon`.
- Test thuộc package tương ứng dưới `src/test/java/com/bluemoon`.
- Không tạo code mới trong `com.example.demo`.
- API response và exception phải tuân thủ convention chung của Backend.

## 6. Công nghệ và điểm khác biệt so với đề bài/Flowcode

Đề bài PDF mô tả ứng dụng Java Spring Boot, ReactJS và MySQL Server. Workbook Flowcode cũng liệt kê MySQL Driver.

Tuy nhiên, source ZIP hiện tại dùng PostgreSQL:
- Cấu hình datasource trong `application.yml`/`application-dev.yml` là PostgreSQL.
- Các migration V4–V6 dùng cú pháp PostgreSQL, ví dụ `BIGINT GENERATED BY DEFAULT AS IDENTITY`.

Đây là khác biệt giữa tài liệu yêu cầu ban đầu và source hiện tại. Nhóm cần xác nhận PostgreSQL là quyết định công nghệ chính thức. Nếu đã thống nhất chuyển sang PostgreSQL thì cập nhật Flowcode/README tổng thể; nếu yêu cầu bắt buộc MySQL thì cần lập kế hoạch chuyển đổi có kiểm thử, không chỉ đổi driver.

## 7. Kiểm thử và xác minh

### 7.1. Test class và số lượng test method trong ZIP

| Test class | Số `@Test` | Nhận xét |
|---|---:|---|
| `FeeTypeServiceTest` | 9 | Có kiểm tra nhóm nghiệp vụ FeeType/FeePrice |
| `FeePeriodServiceTest` | 8 | Có kiểm tra tạo, lọc và trạng thái kỳ thu |
| `ReceivableServiceTest` | 2 | Chưa đủ bao phủ lập khoản phải thu |
| `PaymentServiceTest` | 2 | Chưa đủ bao phủ thanh toán và điều chỉnh |
| `ContributionServiceTest` | 1 | Chưa đủ bao phủ đóng góp |
| `StatisticsServiceTest` | 1 | Chưa đủ bao phủ thống kê |
| **Tổng** | **23** | Số lượng test method, không phải kết quả pass |

### 7.2. Các test cần bổ sung

| Module | Test case cần có |
|---|---|
| FeeType/FeePrice | Mã trùng; dữ liệu không hợp lệ; giá âm; khoảng hiệu lực chồng lấn; ngày biên; nhiều giá cùng hiệu lực |
| FeePeriod | Ngày kết thúc trước ngày bắt đầu; mã trùng; chuyển trạng thái không hợp lệ; lọc khoảng ngày |
| Receivable | Tính phí theo diện tích; căn hộ không đủ điều kiện; thiếu đơn giá; tạo trùng; preview/confirm; lỗi UNIQUE khi đồng thời |
| Payment | Thanh toán một phần; đủ; vượt số dư; số tiền 0/âm; khoản đã hủy; hủy hai lần; cập nhật số đã thu; rollback; thanh toán đồng thời |
| PaymentAdjustment | Giá trị hành động hợp lệ; lý do trống; Admin không tồn tại; ghi audit khi hủy |
| Receipt | Chỉ trả phiếu thu từ giao dịch hợp lệ; giao dịch bị hủy; tìm kiếm theo căn hộ/khoảng ngày; số phiếu không trùng |
| Contribution | Ngày ngoài đợt; đợt đã đóng; số tiền không hợp lệ; Admin không hợp lệ; không tạo công nợ cho hộ không đóng; hủy/điều chỉnh nếu hỗ trợ |
| Statistics | Không có dữ liệu; lọc ngày; thanh toán một phần/đủ; giao dịch hủy; đóng góp nhiều lần của một hộ; tách bắt buộc và tự nguyện |

### 7.3. Trạng thái xác minh

- Đã kiểm tra sự hiện diện của source và nội dung test trong ZIP.
- Chưa có log `BUILD SUCCESSFUL`/`TEST PASSED` đi kèm ZIP để xác nhận toàn bộ test.
- Chưa xác minh migration V4–V6 chạy thành công trên database sạch.
- Chưa xác minh API end-to-end bằng Postman/Swagger.
- Không đánh dấu các module là hoàn thành chỉ dựa trên việc đã có Controller/Service/Entity.

Lệnh kiểm tra tại `backend/demo`:

```powershell
.\gradlew.bat clean test
```

Chạy ứng dụng sau khi cấu hình datasource và biến môi trường:

```powershell
.\gradlew.bat bootRun
```

Sau đó kiểm tra:
1. Flyway validate và trạng thái migration.
2. Schema thực tế trong PostgreSQL/MySQL theo quyết định cuối cùng của nhóm.
3. Các API Dev 2 trên Swagger/Postman.
4. Luồng tích hợp: tạo kỳ thu → preview/lập khoản phải thu → thanh toán → phiếu thu → thống kê.
5. Luồng đóng góp tự nguyện độc lập với công nợ bắt buộc.

## 8. Danh sách công việc cần xử lý

### P0 – Bắt buộc trước khi tích hợp/nghiệm thu

- [ ] Chốt schema V5 với Entity `Receivable`, `Payment`, `PaymentAdjustment`.
- [ ] Thống nhất tên cột mã khoản phải thu và các cột snapshot.
- [ ] Thống nhất `so_tien` / `so_tien_thanh_toan`.
- [ ] Thống nhất `so_phieu_thu` và mô hình Receipt.
- [ ] Thống nhất `hanh_dong` / `loai_dieu_chinh`.
- [ ] Thống nhất `CANCEL`, `CANCELLED`, `VOIDED`, `VOID`.
- [ ] Chốt mô hình Contribution: `FeePeriod` + `FeeType` hay bảng chiến dịch riêng.
- [ ] Đồng bộ V6 với Entity Contribution và quyết định Receipt.
- [ ] Bắt buộc xác thực Admin hiện tại ở các nghiệp vụ ghi nhận.
- [ ] Chạy migration trên database thử nghiệm và kiểm tra Hibernate mapping.

### P1 – Hoàn thiện logic nghiệp vụ

- [ ] Chuẩn hóa enum/giá trị `calculationMethod`.
- [ ] Làm rõ và xử lý `suggestedAmount` trong GenerateReceivablesRequest.
- [ ] Xử lý cạnh tranh khi tạo khoản phải thu trùng.
- [ ] Kiểm tra trạng thái Receivable trước khi thanh toán.
- [ ] Ngăn hủy giao dịch lặp và ghi audit nhất quán.
- [ ] Bổ sung trạng thái/logic hủy Contribution nếu nghiệp vụ cần.
- [ ] Chốt cách lọc thời gian trong các báo cáo Statistics.
- [ ] Chốt API Search tổng hợp có cần thiết hay không.

### P2 – Kiểm thử và tài liệu

- [ ] Bổ sung test cho Receivable, Payment, Adjustment, Contribution và Statistics.
- [ ] Bổ sung integration test cho luồng thu phí đầu cuối.
- [ ] Chạy `clean test` và lưu kết quả thực tế.
- [ ] Kiểm tra API bằng Swagger/Postman.
- [ ] Cập nhật ERD và Data Dictionary theo schema được duyệt.
- [ ] Cập nhật `api-contract.md` và xác nhận với Frontend.
- [ ] Cập nhật README Backend tổng thể sau khi nhóm chốt công nghệ database.

## 9. Quy tắc bàn giao

Trước khi đánh dấu một module Dev 2 là hoàn thành, cần có đủ:
1. Entity/DTO/Repository/Service/Controller thống nhất.
2. Migration tương ứng khớp với Entity và ERD.
3. Validation và xử lý lỗi nghiệp vụ.
4. Unit test cho trường hợp thành công và thất bại.
5. Kết quả chạy test có thể kiểm chứng.
6. API Contract được cập nhật.
7. Kiểm thử tích hợp với dữ liệu Apartment/Admin do Dev 1 cung cấp.

**Trạng thái bàn giao hiện tại:** Đã có source cho các module Fee, FeePeriod, Receivable, Payment, Receipt, Contribution và Statistics; chưa xác nhận hoàn thành do còn các điểm P0/P1 ở trên. Không coi Search tổng hợp là đã triển khai trong ZIP hiện tại.

---

## 10. Nhật ký tiến độ Dev 2 – cập nhật 11/12/2026

### 10.1. Payment

- [x] Đã sửa `PaymentServiceTest` để kiểm tra nghiệp vụ bằng Mockito.
- [x] Người dùng xác nhận chạy test Payment thành công.
- [x] Đã tiếp tục rà soát logic hủy giao dịch và cập nhật số tiền đã thu.
- [ ] Chưa xác nhận toàn bộ API Payment hoạt động end-to-end với PostgreSQL.

### 10.2. Contribution và Statistics – kiểm tra Unit Test

Đã thay đổi hai test class để tránh khởi tạo toàn bộ Spring Application Context khi chỉ cần kiểm tra khả năng khởi tạo Service:

- `ContributionServiceTest`
- `StatisticsServiceTest`

Kết quả người dùng xác nhận:

```powershell
.\gradlew.bat test --tests "com.bluemoon.contribution.ContributionServiceTest" --tests "com.bluemoon.statistics.StatisticsServiceTest"
```

**Kết quả:** `BUILD SUCCESSFUL`.

### 10.3. StatisticsRepository – loại trừ khoản phải thu đã hủy

Đã cập nhật:

`src/main/java/com/bluemoon/statistics/repository/StatisticsRepository.java`

Bổ sung điều kiện loại trừ `ReceivableStatus.CANCELLED` vào cả hai truy vấn:

- `overview()`
- `byFeeType()`

Điều kiện được sử dụng:

```java
r.status <> com.bluemoon.collection.entity.ReceivableStatus.CANCELLED
```

Mục đích:
- Không tính khoản phải thu đã hủy vào tổng phải thu.
- Không tính khoản phải thu đã hủy vào tổng đã thu.
- Không tính khoản phải thu đã hủy vào số lượng khoản phải thu theo trạng thái.
- Không tính khoản phải thu đã hủy vào thống kê theo loại khoản thu.

Không thay đổi:
- API endpoint.
- Request/Response DTO.
- Cấu trúc dữ liệu trả về.
- Database migration V1–V7.
- Các module thuộc Dev 1.

**Kết quả kiểm tra do người dùng cung cấp:**

```powershell
.\gradlew.bat compileJava
```

Kết quả: `BUILD SUCCESSFUL`.

```powershell
.\gradlew.bat test --tests "com.bluemoon.statistics.StatisticsServiceTest"
```

Kết quả: `BUILD SUCCESSFUL`.

**Giới hạn xác minh:** Test hiện tại chủ yếu xác nhận khả năng khởi tạo `StatisticsService`; chưa chứng minh truy vấn JPQL chạy đúng trên PostgreSQL với dữ liệu thực tế.

### 10.4. ContributionRepository – rà soát truy vấn thống kê

Đã kiểm tra nội dung `ContributionRepository.java` do người dùng cung cấp.

Truy vấn `statisticsByApartment()` hiện tại:

- Sử dụng `sum(c.amount)` để tính tổng tiền đóng góp.
- Nhóm theo `c.apartment.id` và `c.apartment.code`.
- Lọc theo `contributionDate` với `fromDate`, `toDate`.
- Sắp xếp theo mã căn hộ.

Kết luận:
- [x] Truy vấn nhóm dữ liệu theo từng căn hộ.
- [x] Một căn hộ có nhiều khoản đóng góp vẫn được tổng hợp thành một dòng.
- [x] Có điều kiện lọc ngày đóng góp.
- [x] Chưa cần thay đổi truy vấn ở thời điểm rà soát.
- [ ] Cần kiểm tra `Contribution.java` để xác định có trạng thái hủy/hoàn tiền cần loại trừ khỏi thống kê hay không.

### 10.5. Trạng thái kiểm thử mới nhất

| Hạng mục | Kết quả |
|---|---|
| `compileJava` sau khi cập nhật StatisticsRepository | BUILD SUCCESSFUL |
| `StatisticsServiceTest` | BUILD SUCCESSFUL |
| `ContributionServiceTest` | BUILD SUCCESSFUL |
| `PaymentServiceTest` | Người dùng đã xác nhận thành công ở lần kiểm tra trước |
| Toàn bộ `clean test` | Chưa xác nhận |
| Integration test với PostgreSQL | Chưa xác nhận |
| Kiểm thử truy vấn thống kê bằng dữ liệu thực tế | Chưa xác nhận |

### 10.6. Công việc tiếp theo

1. Kiểm tra `Contribution.java` để xác minh trạng thái và các trường ngày, số tiền.
2. Xác định quy tắc thống kê đối với đóng góp bị hủy hoặc hoàn tiền, nếu có.
3. Bổ sung test nghiệp vụ thực tế cho Statistics, đặc biệt là các truy vấn tổng hợp.
4. Tiếp tục rà soát Receipt và đối chiếu với V6, nhưng không tự ý thay đổi migration.
5. Sau khi xử lý các module, chạy lại bộ test phù hợp và ghi nhận kết quả thực tế.

**Điểm tiếp tục:** Chờ kiểm tra `Contribution.java`.

**Nguyên tắc tiếp tục:** Chỉ chỉnh sửa phạm vi Dev 2; không sửa code Dev 1, không thay đổi API Contract và không sửa migration V1–V7 nếu chưa được yêu cầu rõ ràng.
