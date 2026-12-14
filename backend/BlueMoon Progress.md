# BlueMoon v1.0 --- Project Context & Backend Handover

> **Mục đích tài liệu:** Đây là README bàn giao ngữ cảnh dự án. Một AI
> hoặc Developer mới đọc file này cần hiểu được bài toán, phạm vi v1.0,
> tài liệu đã có, thiết kế hiện tại, phân công Backend, trạng thái
> source code, các quyết định còn mở và việc cần làm tiếp theo.
>
> **Mốc trạng thái:** 09/12/2026\
> **Phạm vi tài liệu:** Tập trung vào Backend. Frontend ReactJS do thành
> viên khác phụ trách, không nằm trong phân công của hai Backend
> Developer.

------------------------------------------------------------------------

## 0. Hướng dẫn cho AI/Developer tiếp nhận dự án

Khi đọc README này:

1.  Xem đây là tài liệu tổng hợp ngữ cảnh, không phải bằng chứng rằng
    mọi chức năng đã được code.
2.  Phân biệt rõ:
    -   **Đã có trong tài liệu:** yêu cầu, Use Case, UML, SQL nháp.
    -   **Đã có trong source snapshot:** project Spring Boot skeleton.
    -   **Đã lên kế hoạch:** cấu trúc file Flowcode và phân công.
    -   **Chưa triển khai/ chưa xác minh:** API nghiệp vụ,
        Entity/Repository thực tế, database MySQL chạy được,
        Security/JWT, kiểm thử và tích hợp.
3.  Không tự ý mở rộng phạm vi v1.0 bằng các chức năng v2.0.
4.  Không tự ý thay đổi schema, nghiệp vụ thanh toán, quan hệ căn hộ--cư
    dân hoặc API Contract khi chưa đối chiếu tài liệu và thống nhất giữa
    hai Backend Developer.
5.  Khi được yêu cầu tiếp tục code, trước tiên kiểm tra source code mới
    nhất trong repository. ZIP được cung cấp là snapshot tại thời điểm
    bàn giao, không đảm bảo phản ánh trạng thái Git hiện tại.
6.  Không coi file `BlueMoon_Backend_Flowcode.xlsx` là danh sách file đã
    tồn tại. Đó là **cấu trúc file mục tiêu/đề xuất**.
7.  Không chạy nguyên file SQL nháp trên MySQL: file hiện tại có cú pháp
    PostgreSQL và một số chú thích không phải cú pháp SQL hợp lệ.

------------------------------------------------------------------------

## 1. Tổng quan dự án

### 1.1. Tên và mục tiêu

**BlueMoon --- Apartment Management and Fee Collection System**

Phần mềm quản lý thông tin căn hộ, cư dân và hoạt động thu các khoản
phí/đóng góp tại chung cư BlueMoon. Mục tiêu là thay thế cách quản lý
thu phí thủ công bằng giấy tờ và Excel, hỗ trợ Ban quản trị lưu trữ dữ
liệu tập trung, lập danh sách phải thu, ghi nhận thanh toán, tra cứu và
thống kê.

Theo đề bài, chung cư BlueMoon nằm tại ngã tư Văn Phú, khởi công năm
2021 và hoàn thành năm 2023. Mô tả đề bài nêu diện tích xây dựng 450 m²,
30 tầng gồm tầng kiot, tầng đế, tầng nhà ở và tầng penthouse.

### 1.2. Công nghệ được yêu cầu

  -----------------------------------------------------------------------
  Thành phần                          Công nghệ
  ----------------------------------- -----------------------------------
  Backend                             Java, Spring Boot

  Frontend                            ReactJS

  Database                            MySQL Server

  Giao tiếp                           Backend cung cấp API cho Frontend

  Quản lý mã nguồn                    Git/GitHub (nhóm cần tiếp tục thống
                                      nhất workflow)
  -----------------------------------------------------------------------

**Phạm vi của hai Developer trong README này:** Backend Java/Spring Boot
và MySQL. Không phân tích hoặc giao việc Frontend.

### 1.3. Phạm vi phiên bản

#### v1.0 --- Phạm vi đang thực hiện

-   Quản lý thông tin căn hộ.
-   Quản lý thông tin cư dân và nhân khẩu.
-   Quản lý biến động nhân khẩu.
-   Quản lý tạm trú, tạm vắng.
-   Quản lý thông tin tài khoản Admin, đăng nhập và đổi mật khẩu.
-   Quản lý loại khoản thu.
-   Lập danh sách phí phải đóng theo căn hộ/kỳ thu.
-   Ghi nhận thanh toán và lịch sử thanh toán.
-   Quản lý/tra cứu phiếu thu.
-   Quản lý các khoản đóng góp tự nguyện.
-   Tra cứu, tìm kiếm và thống kê.

#### v2.0 --- Không triển khai trong phạm vi hiện tại

Đề bài nêu các chức năng dự kiến phát triển ở phiên bản tiếp theo:

-   Quản lý phương tiện đăng ký.
-   Thu phí gửi xe máy và ô tô theo tháng.
-   Thu hộ điện, nước, Internet theo thông báo của nhà cung cấp.

File SQL nháp hiện có bảng `phuong_tien`; sự xuất hiện của bảng này
**không có nghĩa** chức năng phương tiện đã được đưa vào v1.0. Cần loại
khỏi triển khai v1.0 hoặc đánh dấu là phần chuẩn bị cho v2.0 nếu nhóm
thống nhất.

------------------------------------------------------------------------

## 2. Actors và quy tắc phạm vi

Tài liệu đặc tả Use Case xác định ba đối tượng:

  -----------------------------------------------------------------------
  Actor/đối tượng                     Vai trò
  ----------------------------------- -----------------------------------
  Admin (Ban quản trị)                Actor chính, đăng nhập và thao tác
                                      các chức năng quản lý

  Cư dân                              Đối tượng dữ liệu được Admin quản
                                      lý; không có tài khoản đăng nhập
                                      trong v1.0

  Cơ quan chức năng                   Bên ngoài có thể yêu cầu thông tin;
                                      tài liệu chưa yêu cầu đăng nhập
                                      hoặc tích hợp trực tiếp với hệ
                                      thống
  -----------------------------------------------------------------------

### 2.1. Quy tắc đăng nhập

-   Chỉ Admin là người sử dụng hệ thống trong v1.0.
-   Không xây dựng Resident Login/Resident Authentication.
-   Tất cả API nghiệp vụ cần được bảo vệ phù hợp với yêu cầu xác thực
    Admin.
-   UC01 có tên "Đăng ký tài khoản", nhưng tài liệu chưa chốt đầy đủ cơ
    chế cấp quyền đăng ký. Tài liệu đặc tả đề xuất chỉ người thuộc Ban
    quản trị được phép đăng ký; tài khoản đầu tiên có thể được khởi
    tạo/cấp bởi người triển khai.
-   **Quyết định dự án hiện tại:** chỉ tồn tại một tài khoản `ADMIN_ROOT`;
    tài khoản này có quyền tạo/quản lý nhiều tài khoản `ADMIN`. Các tài khoản
    `ADMIN` thực hiện nghiệp vụ thông thường theo phân quyền hệ thống.
    Không tạo nhiều `ADMIN_ROOT` và không xây dựng phân cấp role phức tạp hơn
    khi chưa có yêu cầu.

### 2.2. Phân biệt phí bắt buộc và đóng góp tự nguyện

**Phí bắt buộc:** - Phí dịch vụ chung cư: thu hàng tháng, tính theo diện
tích căn hộ × đơn giá/m². - Phí quản lý chung cư: thu hàng tháng, tính
theo diện tích căn hộ × đơn giá/m².

Đề bài nêu phí dịch vụ ở mức tham khảo 2.500--16.500 đồng/m²/tháng và
phí quản lý từ 7.000 đồng/m². Đơn giá thực tế phải do Ban quản trị thiết
lập theo chính sách áp dụng.

**Khoản đóng góp tự nguyện:** - Quỹ vì người nghèo. - Quỹ biển đảo. -
Quỹ từ thiện và các đợt vận động tương tự.

Nguyên tắc bắt buộc: - Đóng góp tự nguyện không phải công nợ bắt buộc. -
Không đánh dấu hộ không tham gia đóng góp là "còn nợ". - Số tiền thực tế
đóng góp có thể khác mức đề xuất. - Thống kê đóng góp phải dựa trên số
tiền thực nhận.

------------------------------------------------------------------------

## 3. Danh sách 31 Use Case v1.0

Tài liệu đặc tả Actor/Use Case do nhóm cung cấp chia 31 UC thành 7 nhóm.
Tất cả UC dưới đây do Admin thực hiện.

### Nhóm 1 --- Quản lý tài khoản và đăng nhập

  Mã     Use Case
  ------ ---------------------------
  UC01   Đăng ký tài khoản
  UC02   Đăng nhập
  UC03   Quản lý thông tin cá nhân
  UC04   Đổi mật khẩu

### Nhóm 2 --- Quản lý căn hộ

  Mã     Use Case
  ------ ---------------------------
  UC05   Thêm căn hộ
  UC06   Cập nhật thông tin căn hộ
  UC07   Xóa căn hộ
  UC08   Xem chi tiết căn hộ
  UC09   Tìm kiếm căn hộ

### Nhóm 3 --- Quản lý cư dân và nhân khẩu

  Mã     Use Case
  ------ -----------------------------
  UC10   Thêm cư dân
  UC11   Cập nhật thông tin cư dân
  UC12   Xóa cư dân
  UC13   Xem chi tiết cư dân
  UC14   Quản lý biến động nhân khẩu
  UC15   Quản lý tạm trú, tạm vắng

### Nhóm 4 --- Quản lý các khoản thu

  Mã     Use Case
  ------ ------------------------
  UC16   Tạo khoản thu
  UC17   Cập nhật khoản thu
  UC18   Xóa khoản thu
  UC19   Xem chi tiết khoản thu
  UC20   Tra cứu khoản thu

### Nhóm 5 --- Quản lý thu phí

  Mã     Use Case
  ------ --------------------------------
  UC21   Lập danh sách phí phải đóng
  UC22   Ghi nhận thu phí
  UC23   Xem chi tiết khoản thanh toán
  UC24   Quản lý phiếu thu
  UC25   Tra cứu lịch sử thu phí
  UC26   Cập nhật trạng thái thanh toán

### Nhóm 6 --- Tra cứu và tìm kiếm

  Mã     Use Case
  ------ -----------------------------
  UC27   Tra cứu thông tin tổng hợp
  UC28   Tra cứu thông tin nhân khẩu

### Nhóm 7 --- Thống kê tình hình thu phí

  Mã     Use Case
  ------ ---------------------------------------
  UC29   Thống kê tổng quan thu phí
  UC30   Thống kê theo loại khoản thu
  UC31   Thống kê các khoản đóng góp tự nguyện

### 3.1. Các luồng nghiệp vụ quan trọng

**UC01 --- Đăng ký Admin** 1. Nhập họ tên, username, email, số điện
thoại, mật khẩu và xác nhận mật khẩu. 2. Backend kiểm tra dữ liệu bắt
buộc. 3. Kiểm tra username/email trùng. 4. Kiểm tra mật khẩu xác nhận.
5. Mã hóa mật khẩu và lưu tài khoản. 6. Trả kết quả.

Cơ chế ai được quyền tạo Admin cần được chốt; không mở đăng ký cư dân.

**UC02 --- Đăng nhập** 1. Nhận username/password. 2. Tìm tài khoản, kiểm
tra mật khẩu và trạng thái. 3. Nếu hợp lệ, tạo phiên/token xác thực. 4.
Nếu sai hoặc tài khoản bị khóa, từ chối đăng nhập.

**UC05--UC09 --- Căn hộ** - Thêm, sửa, xóa, xem chi tiết, tìm kiếm. - Dữ
liệu gồm mã căn hộ, số phòng, tầng, diện tích, loại căn hộ, trạng thái
sử dụng và chủ hộ/người đại diện. - Mã căn hộ phải duy nhất. - Nếu căn
hộ đã có cư dân hoặc lịch sử thu phí, ưu tiên ngừng sử dụng/đổi trạng
thái thay vì xóa vật lý.

**UC10--UC15 --- Cư dân/nhân khẩu** - Quản lý họ tên, ngày sinh, giới
tính, CCCD, điện thoại, email, địa chỉ, căn hộ, quan hệ với chủ hộ và
trạng thái cư trú. - Ghi nhận tăng/giảm nhân khẩu, chuyển đến/chuyển đi,
thay đổi thông tin. - Quản lý hồ sơ tạm trú/tạm vắng với ngày bắt đầu,
ngày kết thúc dự kiến, địa chỉ và lý do. - Cần lưu lịch sử thay đổi,
không chỉ ghi đè trạng thái hiện tại.

**UC16--UC20 --- Loại khoản thu** - Tạo, cập nhật, xóa/ngừng áp dụng,
xem và tra cứu khoản thu. - Thuộc tính gồm mã, tên, nhóm khoản thu, mô
tả, đơn giá, đơn vị tính, cách tính, chu kỳ, ngày áp dụng và trạng
thái. - Khi đơn giá thay đổi, giá mới áp dụng cho kỳ thu mới; không thay
đổi ngược số tiền của khoản phải thu đã lập. - Khoản thu đã được sử dụng
hoặc đã có giao dịch không nên xóa vật lý.

**UC21 --- Lập danh sách phí phải đóng** 1. Chọn kỳ/đợt thu. 2. Chọn
loại khoản thu và phạm vi căn hộ. 3. Backend lấy dữ liệu căn hộ, diện
tích và đơn giá có hiệu lực. 4. Tính số tiền dự kiến cho từng căn hộ. 5.
Với đóng góp tự nguyện, Admin thiết lập mức đề xuất nếu cần. 6. Hiển thị
bản xem trước. 7. Admin xác nhận. 8. Lưu khoản phải thu.

Ví dụ theo đặc tả: căn hộ 70 m², phí dịch vụ 5.000 đồng/m² và phí quản
lý 7.000 đồng/m²: - Phí dịch vụ: 350.000 đồng. - Phí quản lý: 490.000
đồng. - Tổng: 840.000 đồng/tháng.

**UC22 --- Ghi nhận thanh toán** 1. Tìm căn hộ/chủ hộ. 2. Hiển thị khoản
phải thu, kỳ thu, số phải đóng, đã đóng và còn lại. 3. Admin nhập số
tiền thực nhận, phương thức, ngày thanh toán và ghi chú. 4. Backend kiểm
tra số tiền. 5. Lưu giao dịch và cập nhật trạng thái khoản phải thu. 6.
Tạo dữ liệu phiếu thu/biên nhận. 7. Trả kết quả.

Các trạng thái cơ bản: - Chưa thanh toán. - Đã thanh toán một phần. - Đã
thanh toán.

Hỗ trợ thanh toán nhiều lần/đóng một phần theo luồng nghiệp vụ. Backend
phải tự tính lại số dư, không tin số tiền còn thiếu do Frontend gửi.

**UC23--UC26 --- Chi tiết, phiếu thu, lịch sử, điều chỉnh** - Tra cứu
giao dịch theo mã căn hộ, loại khoản thu, thời gian và trạng thái. -
Phiếu thu có mã, căn hộ, khoản thu, kỳ, số tiền, ngày và người ghi
nhận. - Điều chỉnh giao dịch cần lý do và lưu lịch sử thay đổi. - Không
sửa/xóa giao dịch đã xác nhận mà không để lại dấu vết.

**UC27--UC28 --- Tra cứu** - Tra cứu tổng hợp căn hộ, cư dân, khoản thu
và lịch sử thu phí. - Tra cứu nhân khẩu theo họ tên, CCCD, mã căn hộ,
tầng, trạng thái cư trú. - Cần giới hạn dữ liệu cá nhân được trả về và
tránh ghi log thông tin nhạy cảm.

**UC29--UC31 --- Thống kê** - Tổng phải thu, tổng đã thu, tổng còn phải
thu, tỷ lệ thu. - Thống kê theo loại khoản thu và kỳ/thời gian. - Thống
kê đóng góp: tổng tiền nhận, số hộ tham gia, danh sách hộ và số tiền
thực tế từng hộ. - Không tính hộ không đóng góp tự nguyện vào công nợ.

------------------------------------------------------------------------

## 4. Tài liệu và file đã được cung cấp

Các tài liệu dưới đây là nguồn đầu vào của dự án tại thời điểm lập
README.

  ----------------------------------------------------------------------------------
  Tài liệu                           Nội dung / vai trò      Trạng thái
  ---------------------------------- ----------------------- -----------------------
  `De tai bai tap lon (2).pdf`       Đề bài BlueMoon, mô tả  Đã cung cấp
                                     v1.0/v2.0, công nghệ,   
                                     các nghiệp vụ chính     

  `Tai lieu bai tap.pdf`             Tài liệu học phần Nhập  Đã cung cấp
                                     môn Công nghệ phần mềm; 
                                     tham khảo yêu cầu, UML, 
                                     MVC, thiết kế dữ liệu,  
                                     xây dựng và kiểm thử    

  `BlueMoon_UML_Drawio.drawio`       Các Activity Diagram và Đã cung cấp
                                     Sequence Diagram        

  `bluemoon_v2.txt`                  SQL schema nháp         Đã cung cấp; cần
                                                             chuyển/chuẩn hóa

  `Markdown đã dán (1).md`           Đặc tả Actor, 31 Use    Đã cung cấp
                                     Case và luồng chi tiết  

  3 ảnh phân công Backend            Chia việc Dev 1, Dev 2  Đã cung cấp
                                     và phần chung           

  `Flow Code.xlsx`                   File Excel tham khảo    Chỉ tham khảo cách
                                     cách trình bày          trình bày, không dùng
                                     flowcode; mẫu dùng C#   làm kiến trúc/ngôn ngữ

  `BlueMoon_Backend_Flowcode.xlsx`   Flowcode đề xuất cho    Đã tạo trong quá trình
                                     Backend Java/Spring     làm việc; là kế hoạch,
                                     Boot                    không phải source code

  Google Docs URL                    Đường dẫn tài liệu đã   Nội dung URL chưa được
                                     được gửi trong hội      xác minh/đọc trực tiếp
                                     thoại                   trong phiên này; không
                                                             suy diễn nội dung
  ----------------------------------------------------------------------------------

### 4.1. UML hiện có

File `BlueMoon_UML_Drawio.drawio` có 8 diagram:

**Activity Diagram** - AD01 --- Đăng ký tài khoản. - AD02 --- Tạo khoản
thu. - AD03 --- Thu phí. - AD04 --- Thống kê các khoản đóng góp.

**Sequence Diagram** - SD01 --- Đăng ký tài khoản. - SD02 --- Tạo khoản
thu. - SD03 --- Thu phí. - SD04 --- Thống kê các khoản đóng góp.

Các diagram này mô tả bốn luồng nghiệp vụ trọng tâm. Chúng chưa đại diện
cho toàn bộ 31 UC.

Theo kiểm tra file Draw.io được cung cấp, chưa thấy Class Diagram hoặc
ERD hoàn chỉnh trong file này. Cần tạo bổ sung nếu nhóm cần tài liệu
thiết kế chi tiết.

### 4.2. Tài liệu môn học được dùng tham khảo

Các phần liên quan trong `Tai lieu bai tap.pdf`: - Chương 6 --- Kỹ nghệ
yêu cầu phần mềm. - Chương 7 --- Thiết kế phần mềm; tài liệu trình bày
MVC, mô hình dữ liệu khái niệm/logic và thiết kế lớp. - Chương 8 --- Xây
dựng phần mềm. - Chương 9 --- Đảm bảo chất lượng phần mềm; có hướng dẫn
kiểm thử hộp trắng, hộp đen và test case cho đăng nhập, tạo khoản thu,
thu phí.

Tài liệu môn học là hướng dẫn phương pháp và bài mẫu. Không được hiểu
các công nghệ/cấu trúc ví dụ trong bài mẫu là thay thế stack đã chốt của
dự án. BlueMoon sử dụng Java Spring Boot, ReactJS và MySQL.

------------------------------------------------------------------------

## 5. Trạng thái source code hiện tại

### 5.1. Source snapshot đã được cung cấp

Trong ZIP `KTPM_project.zip`, repository có cấu trúc chính:

``` text
KTPM_project/
├── De tai bai tap lon (2).pdf
├── Tai lieu bai tap.pdf
├── bluemoon_v2.txt
├── BlueMoon_UML_Drawio.drawio
└── BlueMoon/
    ├── README.md
    ├── .gitignore
    ├── backend/
    │   └── demo/
    │       ├── build.gradle
    │       ├── settings.gradle
    │       ├── gradlew
    │       ├── gradlew.bat
    │       ├── gradle/wrapper/
    │       └── src/
    │           ├── main/
    │           │   ├── java/com/example/demo/
    │           │   │   └── DemoApplication.java
    │           │   └── resources/
    │           │       └── application.properties
    │           └── test/java/com/example/demo/
    │               └── DemoApplicationTests.java
    └── frontend/
        └── src/
            ├── App.js
            ├── index.js
            └── routes.js
```

Frontend trong ZIP mới có các file placeholder; Frontend do thành viên
khác phụ trách và nằm ngoài phạm vi hai Backend Developer.

### 5.2. Backend hiện có gì?

Trong snapshot: - Có Gradle Wrapper. - Có `build.gradle`,
`settings.gradle`. - Có `DemoApplication.java` để khởi chạy Spring
Boot. - Có `application.properties` với
`spring.application.name=demo`. - Có test khởi tạo mặc định
`DemoApplicationTests.java`. - `build.gradle` khai báo Java toolchain
17. - Spring Boot plugin được khai báo phiên bản `4.2.0`. - Dependency
hiện tại chỉ gồm Spring Boot Starter cơ bản và Spring Boot Test.

### 5.3. Backend chưa có gì trong snapshot?

Chưa thấy triển khai thực tế: - REST Controller nghiệp vụ. - Service
nghiệp vụ. - Entity/JPA mapping. - Repository. - Kết nối MySQL đã cấu
hình. - Spring Security. - JWT. - Password hashing. - DTO
Request/Response. - Validation. - Global Exception Handler. - Database
migration. - Swagger/OpenAPI. - API nghiệp vụ. - Unit test nghiệp vụ. -
Integration test nghiệp vụ.

**Kết luận trạng thái code:** Backend mới ở mức project skeleton/khởi
tạo. Không được báo cáo rằng các module Auth, User, Resident, Apartment,
Fee, Payment hoặc Statistics đã code xong.

------------------------------------------------------------------------

## 6. SQL schema nháp hiện tại

File `bluemoon_v2.txt` có các bảng sau:

  -----------------------------------------------------------------------
  Bảng                                Mục đích dự kiến
  ----------------------------------- -----------------------------------
  `tai_khoan_admin`                   Tài khoản Admin

  `can_ho`                            Căn hộ

  `cu_dan`                            Cư dân

  `bien_dong_nhan_khau`               Lịch sử biến động nhân khẩu

  `tam_tru_tam_vang`                  Hồ sơ tạm trú/tạm vắng

  `phuong_tien`                       Phương tiện --- thuộc định hướng
                                      v2.0, chưa triển khai v1.0

  `loai_khoan_thu`                    Danh mục loại khoản thu

  `bang_don_gia`                      Lịch sử/hiệu lực đơn giá

  `ky_thu`                            Kỳ thu

  `thong_bao_dich_vu`                 Thông báo/chi tiết dịch vụ theo căn
                                      hộ và kỳ

  `khoan_phai_thu`                    Khoản phải thu theo căn hộ/kỳ/loại

  `giao_dich_thanh_toan`              Giao dịch thanh toán

  `dong_gop_tu_nguyen`                Ghi nhận đóng góp tự nguyện
  -----------------------------------------------------------------------

### 6.1. Điểm cần xử lý trước khi dùng SQL

File hiện tại **không phải MySQL script có thể chạy trực tiếp**: -
`SERIAL` và lệnh `\c` là cú pháp theo hướng PostgreSQL/psql, không phải
cách viết MySQL tương ứng. - Các chú thích `//` không phải cú pháp
comment SQL chuẩn. - Cần kiểm tra lại kiểu ID, auto increment,
constraint, index, tên bảng/cột và quan hệ. - Cần thống nhất schema với
Entity/JPA và Data Dictionary.

### 6.2. Các vấn đề thiết kế cần thảo luận

1.  `can_ho.chu_ho_id` tham chiếu `cu_dan`, trong khi `cu_dan.can_ho_id`
    tham chiếu `can_ho`. SQL đang xử lý khóa ngoại vòng bằng
    `ALTER TABLE`, nhưng mô hình chủ hộ/thành viên và thứ tự tạo dữ liệu
    cần được thiết kế rõ.
2.  `cu_dan.can_ho_id` thể hiện một cư dân gắn trực tiếp với một căn hộ.
    Cần xác nhận có cần bảng liên kết lịch sử cư dân--căn hộ để hỗ trợ
    chuyển đến/chuyển đi và thay đổi quan hệ hộ gia đình hay không.
3.  Cần quyết định cách biểu diễn đóng góp tự nguyện: dùng bảng riêng
    `dong_gop_tu_nguyen`, hay mô hình hóa bằng loại khoản thu + đợt
    thu + giao dịch. Tránh lưu trùng cùng một nghiệp vụ ở hai cấu trúc.
4.  Cần bảo đảm mỗi khoản phải thu lưu được số tiền/đơn giá/diện tích
    tại thời điểm lập để thay đổi giá sau này không làm sai dữ liệu lịch
    sử.
5.  Cần thống nhất trạng thái khoản phải thu và trạng thái giao dịch; hỗ
    trợ nhiều lần thanh toán.
6.  Cần thiết kế lịch sử điều chỉnh/hủy giao dịch để bảo toàn audit.
7.  Cần xem xét bảng `thong_bao_dich_vu` có thực sự thuộc v1.0 hay là
    phần mở rộng.
8.  Bảng `phuong_tien` thuộc định hướng v2.0; không triển khai nghiệp vụ
    phương tiện trong v1.0.

Không tự động coi danh sách trên là schema cuối cùng. ERD và Data
Dictionary phải được hai Developer duyệt trước khi tạo migration.

------------------------------------------------------------------------

## 7. Phân công Backend cho hai Developer

Phân công gốc lấy từ ba ảnh người dùng cung cấp. Phần dưới đây giữ ranh
giới chính, đồng thời bổ sung các UC bị thiếu trong danh sách ảnh để đảm
bảo bao phủ 31 Use Case.

### 7.1. Developer 1 --- Backend Core

**Vai trò:** Xây dựng nền tảng Backend và quản lý tài khoản/căn hộ/cư
dân/nhân khẩu.

Công việc theo phân công gốc: - Cấu trúc Spring Boot. - Kết nối MySQL. -
Entity và Repository cho nhóm dữ liệu Core. - Đăng nhập, đăng ký. - JWT
và phân quyền. - Quản lý User. - Quản lý Resident. - Quản lý
Apartment. - Quản lý quan hệ hộ gia đình -- cư dân. - Kiểm thử API thuộc
module.

Bổ sung để bao phủ đặc tả 31 UC: - UC14 --- Quản lý biến động nhân
khẩu. - UC15 --- Quản lý tạm trú, tạm vắng. - UC27/UC28 --- Phần tra cứu
liên quan đến căn hộ/cư dân/nhân khẩu thuộc domain Core.

**Module sở hữu:** - `auth` - `user` / `admin-profile` - `apartment` -
`resident` - `residentrecord` - `residenceregistration` - `security` -
cấu hình và thành phần dùng chung ban đầu.

**Không làm:** - Không tạo tài khoản đăng nhập cho Resident trong
v1.0. - Không tự tạo Entity Apartment/Resident thứ hai trong module của
Dev 2.

### 7.2. Developer 2 --- Backend Business

**Vai trò:** Xây dựng các nghiệp vụ khoản thu, lập khoản phải thu, thanh
toán, đóng góp và thống kê.

Công việc theo phân công gốc: - Entity và Repository cho khoản thu. -
CRUD Fee. - Tạo khoản thu. - Liên kết khoản thu với căn hộ. - Quản lý
đợt thu. - Ghi nhận thanh toán. - Quản lý khoản đóng góp. - Thống kê và
truy vấn. - Kiểm thử API thuộc module.

Bổ sung để bao phủ đặc tả 31 UC: - UC21 --- Lập danh sách phí phải
đóng. - UC23 --- Xem chi tiết khoản thanh toán. - UC24 --- Quản lý phiếu
thu. - UC25 --- Tra cứu lịch sử thu phí. - UC26 --- Điều chỉnh trạng
thái thanh toán. - Phần nghiệp vụ thu phí của UC27/UC29/UC30/UC31.

**Module sở hữu:** - `fee` - `collection` / `fee-period` /
`receivable` - `payment` - `receipt` - `contribution` - `statistics` -
truy vấn nghiệp vụ.

**Nguyên tắc:** Dev 2 sử dụng dữ liệu căn hộ/cư dân từ module Core qua
interface/service đã thống nhất; không tạo bản sao Entity Apartment hoặc
Resident.

### 7.3. Hai Developer cùng chịu trách nhiệm

Theo ảnh phân công: - Thống nhất database schema. - Thống nhất API
Contract với Frontend. - Tích hợp code qua Git. - Kiểm thử luồng nghiệp
vụ đầu cuối. - Viết API documentation. - Hoàn thiện README và hướng dẫn
triển khai.

Phân công chi tiết bổ sung: - Dev 1 điều phối skeleton, convention,
security và cấu hình nền. - Dev 2 phối hợp review cấu trúc, tích hợp
module nghiệp vụ. - Mỗi Dev viết unit test cho module mình. - Cả hai
cùng thực hiện integration test.

------------------------------------------------------------------------

## 8. Flowcode Backend --- cấu trúc file mục tiêu

File `BlueMoon_Backend_Flowcode.xlsx` đã được tạo với 4 sheet: 1.
`Flowcode Backend` --- danh sách đường dẫn, file, layer, owner, tác dụng
và phụ thuộc. 2. `Phân công Dev` --- ranh giới trách nhiệm. 3.
`Mapping Use Case` --- ánh xạ UC sang module/file. 4. `Quy ước & lưu ý`
--- quy tắc thiết kế.

Bảng Flowcode có khoảng 147 đầu mục file/thư mục đề xuất. Đây là **kế
hoạch cấu trúc**, không phải xác nhận các file đã được tạo.

Cấu trúc package mục tiêu:

``` text
backend/
└── demo/
    ├── build.gradle
    ├── settings.gradle
    └── src/
        ├── main/
        │   ├── java/com/bluemoon/
        │   │   ├── BlueMoonApplication.java
        │   │   ├── config/
        │   │   ├── security/
        │   │   ├── common/
        │   │   ├── auth/
        │   │   ├── user/
        │   │   ├── apartment/
        │   │   ├── resident/
        │   │   ├── residentrecord/
        │   │   ├── residenceregistration/
        │   │   ├── fee/
        │   │   ├── collection/
        │   │   ├── payment/
        │   │   ├── receipt/
        │   │   ├── contribution/
        │   │   ├── statistics/
        │   │   └── search/
        │   └── resources/
        │       ├── application.yml
        │       ├── application-dev.yml
        │       ├── application-test.yml
        │       └── db/migration/
        └── test/
            └── java/com/bluemoon/
```

Mỗi module nghiệp vụ nên tuân theo cấu trúc: - `controller/`: nhận HTTP
request và trả response. - `service/`: xử lý nghiệp vụ. - `repository/`:
truy cập dữ liệu. - `entity/`: ánh xạ bảng database. - `dto/request/`:
dữ liệu đầu vào. - `dto/response/`: dữ liệu đầu ra. - `mapper/`: chuyển
Entity ↔ DTO. - `specification/` hoặc query riêng: tìm kiếm động khi
cần.

### 8.1. Các file nền tảng dự kiến

  ------------------------------------------------------------------------------------------
  File                                       Tác dụng                Owner
  ------------------------------------------ ----------------------- -----------------------
  `BlueMoonApplication.java`                 Entry point Spring Boot Dev 1

  `config/SecurityConfig.java`               Cấu hình bảo vệ         Dev 1
                                             endpoint                

  `config/CorsConfig.java`                   Cấu hình CORS cho React Dev 1

  `config/OpenApiConfig.java`                Cấu hình                Dev 1
                                             Swagger/OpenAPI         

  `security/JwtService.java`                 Sinh và xác thực JWT    Dev 1

  `security/JwtAuthenticationFilter.java`    Đọc Bearer token, thiết Dev 1
                                             lập Authentication      

  `security/CustomUserDetailsService.java`   Tải tài khoản Admin để  Dev 1
                                             xác thực                

  `common/ApiResponse.java`                  Format response chung   Cả hai, Dev 1 tạo mẫu

  `common/PageResponse.java`                 Format phân trang       Cả hai, Dev 1 tạo mẫu

  `common/GlobalExceptionHandler.java`       Xử lý lỗi tập trung     Dev 1

  `common/BusinessException.java`            Lỗi nghiệp vụ thống     Cả hai
                                             nhất                    

  `resources/application.yml`                Cấu hình môi trường và  Dev 1
                                             datasource              

  `resources/db/migration/*`                 Version hóa thay đổi    Theo module, cả hai
                                             schema                  review
  ------------------------------------------------------------------------------------------

Chi tiết từng file nằm trong Excel Flowcode.

------------------------------------------------------------------------

## 9. Các API dự kiến ở mức nhóm chức năng

API Contract hoàn chỉnh chưa được chốt. Các endpoint dưới đây chỉ là gợi
ý nhóm API để định hướng thiết kế, không phải endpoint đã code hoặc đã
được Frontend duyệt.

  -----------------------------------------------------------------------------
  Domain                  Nhóm endpoint dự kiến         Owner
  ----------------------- ----------------------------- -----------------------
  Auth                    `/api/auth/register`,         Dev 1
                          `/api/auth/login`,            
                          `/api/auth/me`,               
                          `/api/auth/change-password`   

  Admin profile           `/api/admin/profile`          Dev 1

  Apartment               `/api/apartments` và          Dev 1
                          `/api/apartments/{id}`        

  Resident                `/api/residents` và           Dev 1
                          `/api/residents/{id}`         

  Resident changes        `/api/resident-changes`       Dev 1

  Residence records       `/api/residence-records`      Dev 1

  Fee types               `/api/fee-types`              Dev 2

  Fee periods             `/api/fee-periods`            Dev 2

  Receivables             `/api/receivables` và API     Dev 2
                          preview/confirm lập danh sách 

  Payments                `/api/payments` và            Dev 2
                          `/api/payments/{id}`          

  Receipts                `/api/receipts`               Dev 2

  Contributions           `/api/contributions`          Dev 2

  Statistics              `/api/statistics/overview`,   Dev 2
                          `/fees`, `/contributions`     

  Search                  Endpoint tìm kiếm theo từng   Cả hai
                          domain hoặc endpoint tổng hợp 
                          nếu Frontend cần              
  -----------------------------------------------------------------------------

Trước khi code Controller, Backend phải thống nhất với Frontend: - HTTP
method và URL. - Path/query parameters. - Request DTO. - Response DTO. -
HTTP status code. - Format lỗi. - Phân trang, lọc và sắp xếp. - Cách gửi
JWT.

------------------------------------------------------------------------

## 10. Các quyết định thiết kế còn phải chốt

Đây là các điểm **chưa được xem là đã hoàn thành**. Không tự suy diễn
khi code.

### 10.1. Tài khoản và bảo mật

-   Cơ chế cấp Admin: đăng ký tự phục vụ có kiểm soát, Admin đầu tiên
    seed từ môi trường hay cách khác?
-   Quyết định một Admin hay nhiều Admin phải được phản ánh nhất quán
    trong UC01, database và Security.
-   Chính sách khóa/kích hoạt tài khoản.
-   JWT access token hết hạn bao lâu? Có refresh token hay không?
-   Đổi mật khẩu có buộc đăng xuất token cũ không?

### 10.2. Căn hộ và cư dân

-   Một cư dân có thể gắn với nhiều căn hộ theo thời gian hay chỉ một
    căn hộ hiện tại?
-   Chủ hộ được biểu diễn bằng `can_ho.chu_ho_id`, quan hệ trong bảng
    liên kết hay cách khác?
-   Có cần bảng liên kết `apartment_residents` để lưu quan hệ, vai trò
    trong hộ và thời gian cư trú không?
-   Cách xử lý chuyển đến/chuyển đi và lưu lịch sử.
-   Quy tắc xóa mềm cư dân/căn hộ.
-   Trường dữ liệu cư dân bắt buộc và chính sách bảo vệ CCCD.

### 10.3. Khoản thu và kỳ thu

-   Phân biệt `FeeType` (định nghĩa loại khoản thu), `FeePeriod`
    (kỳ/đợt), `Receivable` (khoản phải thu theo căn hộ) và `Payment`
    (giao dịch thực nhận).
-   Kỳ thu bắt buộc hàng tháng và đợt đóng góp tự nguyện có dùng chung
    một bảng hay tách khái niệm?
-   Cách chọn căn hộ đủ điều kiện đóng phí.
-   Căn hộ trống có phải đóng phí không? Đề bài hiện chưa đủ thông tin
    để kết luận.
-   Khi diện tích hoặc đơn giá đổi, dữ liệu khoản phải thu cũ phải được
    bảo toàn.
-   Có cần lưu snapshot diện tích, đơn giá và công thức tính ở từng
    Receivable không?
-   Chống tạo trùng khoản phải thu cùng căn hộ/kỳ/loại khoản thu.

### 10.4. Thanh toán và phiếu thu

-   Có cho phép thanh toán vượt số còn thiếu không? Mặc định nên từ chối
    nếu chưa có nghiệp vụ rõ.
-   Có cho phép một giao dịch thanh toán nhiều khoản phải thu không? Đặc
    tả hiện mô tả chọn một khoản phí; chưa chốt thanh toán gộp.
-   Các phương thức thanh toán được hỗ trợ trong v1.0: tài liệu nêu tiền
    mặt và chuyển khoản.
-   Quy tắc hủy/đính chính giao dịch.
-   Phiếu thu là dữ liệu suy ra từ Payment hay bảng riêng có số phiếu
    độc lập?
-   Mã phiếu thu phải duy nhất.
-   Payment insert và cập nhật Receivable phải chạy trong cùng database
    transaction.

### 10.5. Đóng góp tự nguyện

-   Dùng bảng `Contribution` riêng hay biểu diễn qua FeeType +
    FeePeriod + Payment?
-   Mức đóng góp là mức đề xuất, không phải khoản nợ bắt buộc.
-   Báo cáo chỉ tổng hợp số tiền thực nhận và số hộ tham gia.

### 10.6. Tra cứu và thống kê

-   Bộ lọc, khoảng thời gian, cách phân trang.
-   Thống kê tính theo ngày ghi nhận thanh toán hay kỳ thu?
-   Quy tắc tính tỷ lệ thu khi tổng phải thu bằng 0.
-   Phân biệt thống kê phí bắt buộc và thống kê đóng góp tự nguyện.

------------------------------------------------------------------------

## 11. Kế hoạch triển khai Backend

### Giai đoạn 1 --- Chốt thiết kế chung

**Cả hai Developer** 1. Rà soát 31 UC và phạm vi v1.0. 2. Chốt ERD. 3.
Tạo Data Dictionary. 4. Chốt Class Diagram nếu cần cho tài liệu thiết
kế. 5. Chốt các trạng thái và quy tắc nghiệp vụ. 6. Chốt API Contract
với Frontend. 7. Chuyển SQL nháp thành schema MySQL hợp lệ.

**Điều kiện hoàn tất:** Hai Developer đồng ý cùng một schema, quy tắc
nghiệp vụ và API contract cơ bản.

### Giai đoạn 2 --- Dựng nền tảng

**Dev 1 phụ trách chính** - Chuẩn hóa Gradle và package. - Cấu hình
MySQL. - Chọn công cụ migration (ví dụ Flyway) và tạo migration đầu
tiên. - Cấu hình Spring Web, JPA, Security, Validation, JWT, OpenAPI. -
Tạo ApiResponse, PageResponse, GlobalExceptionHandler. - Chạy thử kết
nối database và một API mẫu.

**Dev 2** - Review convention. - Chuẩn bị Entity/Repository thuộc domain
khoản thu dựa trên schema đã duyệt. - Không tự thay đổi cấu trúc bảng
chung.

### Giai đoạn 3 --- Phát triển module song song

**Dev 1** - Auth/Admin. - Admin profile. - Apartment. - Resident. -
Apartment--Resident relationship. - Resident changes. - Temporary
residence/absence.

**Dev 2** - FeeType và FeePrice. - FeePeriod. - Receivable và lập danh
sách phải thu. - Payment và điều chỉnh. - Receipt. - Contribution. -
Statistics.

### Giai đoạn 4 --- Tích hợp nghiệp vụ

Luồng tích hợp trọng tâm:

``` text
Admin đăng nhập
      |
      v
Quản lý căn hộ và cư dân
      |
      v
Tạo loại khoản thu / đơn giá
      |
      v
Tạo kỳ hoặc đợt thu
      |
      v
Lập danh sách khoản phải thu theo căn hộ
      |
      v
Ghi nhận thanh toán (có thể nhiều lần)
      |
      v
Cập nhật số đã thu / còn lại / trạng thái
      |
      v
Tạo và tra cứu phiếu thu
      |
      v
Thống kê và báo cáo
```

### Giai đoạn 5 --- Kiểm thử và bàn giao

-   Unit test từng Service.
-   Integration test repository/database.
-   API test theo từng UC.
-   Test bảo mật 401/403.
-   Test dữ liệu không hợp lệ và không tìm thấy.
-   Test thanh toán một phần, đủ, vượt mức và rollback.
-   Test chống lập trùng khoản phải thu.
-   Test thống kê và đóng góp tự nguyện.
-   Hoàn thiện Swagger, README và hướng dẫn triển khai.

------------------------------------------------------------------------

## 12. Kế hoạch kiểm thử

Tài liệu môn học Chương 9 hướng dẫn kiểm thử hộp trắng và hộp đen, có ví
dụ cho đăng nhập, tạo khoản thu và thu phí. Nhóm nên áp dụng các nguyên
tắc đó vào API thực tế.

### 12.1. Dev 1 kiểm thử

-   Đăng ký Admin: hợp lệ, thiếu trường, username/email trùng, xác nhận
    mật khẩu sai.
-   Đăng nhập: đúng thông tin, sai username, sai password, tài khoản bị
    khóa.
-   JWT: token thiếu, sai chữ ký, hết hạn.
-   Apartment: mã căn trùng, diện tích không hợp lệ, xóa căn hộ đang có
    dữ liệu.
-   Resident: dữ liệu trùng, căn hộ không tồn tại, liên kết hộ gia đình.
-   Resident change: loại biến động hợp lệ, ngày không hợp lệ, cư
    dân/căn hộ không tồn tại.
-   Tạm trú/tạm vắng: ngày kết thúc trước ngày bắt đầu, hồ sơ chồng lấn
    nếu quy tắc cấm.

### 12.2. Dev 2 kiểm thử

-   FeeType: mã trùng, đơn giá âm, thay đổi giá.
-   FeePeriod: ngày bắt đầu/kết thúc, kỳ trùng.
-   Receivable: tính theo diện tích, đơn giá đúng kỳ, chống tạo trùng.
-   Payment: số tiền âm/0, thanh toán một phần, đủ, vượt số dư.
-   Transaction: nếu một bước cập nhật thất bại thì rollback.
-   Adjustment: bắt buộc lý do và lưu lịch sử.
-   Contribution: số tiền thực đóng khác mức đề xuất, không tạo nợ bắt
    buộc.
-   Statistics: số liệu đúng theo thời gian, loại khoản thu và kỳ thu.

### 12.3. Integration test chung

Tối thiểu kiểm thử một luồng đầu cuối:

1.  Tạo căn hộ.
2.  Tạo cư dân và liên kết căn hộ.
3.  Tạo loại khoản thu và đơn giá.
4.  Tạo kỳ thu.
5.  Lập khoản phải thu.
6.  Ghi nhận một phần thanh toán.
7.  Ghi nhận phần thanh toán còn lại.
8.  Kiểm tra trạng thái hoàn tất.
9.  Tra cứu phiếu thu/lịch sử.
10. Kiểm tra số liệu thống kê.

------------------------------------------------------------------------

## 13. Git và phối hợp nhóm

Ảnh phân công yêu cầu tích hợp code qua Git, nhưng workflow cụ thể chưa
được chốt trong tài liệu gốc. Một phương án đề xuất:

``` text
main
  └── develop
        ├── feature/backend-core
        └── feature/backend-business
```

Quy ước đề xuất: - `main`: phiên bản ổn định. - `develop`: nhánh tích
hợp. - `feature/backend-core`: công việc Dev 1. -
`feature/backend-business`: công việc Dev 2. - Tạo nhánh nhỏ hơn theo
module nếu cần. - Pull/rebase từ `develop` thường xuyên. - Không tự sửa
schema chung mà không trao đổi. - Mỗi Pull Request cần build và test
thành công. - Không commit mật khẩu database, JWT secret hoặc thông tin
nhạy cảm.

Đây là quy ước đề xuất, nhóm cần thống nhất trước khi áp dụng.

------------------------------------------------------------------------

## 14. Trạng thái tổng thể tại 10/12/2026

### 14.1. Đã có / đã hoàn thành ở mức tài liệu

-   [x] Đã có đề bài BlueMoon.
-   [x] Đã xác định stack: Java Spring Boot, ReactJS, MySQL.
-   [x] Đã xác định phạm vi v1.0 và phân biệt với v2.0.
-   [x] Đã có tài liệu tham khảo môn học.
-   [x] Đã có đặc tả Actor.
-   [x] Đã có danh sách 31 Use Case và luồng chi tiết.
-   [x] Đã có 4 Activity Diagram và 4 Sequence Diagram.
-   [x] Đã có SQL schema nháp.
-   [x] Đã có phân công ban đầu cho hai Backend Developer.
-   [x] Đã tạo bảng Backend Flowcode đề xuất với 4 sheet.
-   [x] Đã lập kế hoạch phân chia module và mapping UC ở mức đề xuất.

### 14.2. Đã có trong source code snapshot

-   [x] Gradle project.
-   [x] Gradle Wrapper.
-   [x] Spring Boot application entry point.
-   [x] `application.properties` cơ bản.
-   [x] Test khởi tạo mặc định.

Đây chỉ là skeleton, chưa phải module nghiệp vụ hoàn chỉnh.

### 14.3. Đang ở trạng thái cần hoàn thiện thiết kế

-   [ ] ERD tổng thể.
-   [ ] Data Dictionary.
-   [ ] Class Diagram chi tiết (nếu cần trong hồ sơ thiết kế).
-   [ ] Chuyển đổi và chuẩn hóa SQL sang MySQL.
-   [ ] Chốt quan hệ căn hộ--cư dân--chủ hộ.
-   [ ] Chốt mô hình FeeType/FeePeriod/Receivable/Payment/Contribution.
-   [ ] Chốt quy tắc đơn giá và snapshot khoản phải thu.
-   [ ] Chốt trạng thái thanh toán và điều chỉnh giao dịch.
-   [ ] Chốt cơ chế tài khoản Admin.
-   [ ] Chốt API Contract với Frontend.
-   [ ] Chốt convention và Git workflow.

### 14.4. Chưa được xác nhận đã triển khai

-   [ ] Kết nối MySQL thực tế.
-   [ ] Migration database chạy thành công.
-   [ ] Entity và Repository thực tế.
-   [ ] Auth, password hashing, JWT, Security.
-   [ ] CRUD Apartment và Resident.
-   [ ] Biến động nhân khẩu, tạm trú/tạm vắng.
-   [ ] CRUD khoản thu và kỳ thu.
-   [ ] Lập danh sách khoản phải thu.
-   [ ] Thanh toán và phiếu thu.
-   [ ] Đóng góp tự nguyện.
-   [ ] Tra cứu và thống kê.
-   [ ] Swagger/API documentation.
-   [ ] Unit test nghiệp vụ.
-   [ ] Integration test đầu cuối.
-   [ ] README hướng dẫn build/run/deploy hoàn chỉnh.

**Không được đánh dấu các mục trên là hoàn thành chỉ vì chúng đã xuất
hiện trong Flowcode hoặc tài liệu kế hoạch.**

------------------------------------------------------------------------

## 15. Việc cần làm tiếp theo --- thứ tự ưu tiên

### Ưu tiên 1 --- Hai Developer cùng thực hiện

1.  Mở source mới nhất và xác nhận trạng thái hiện tại.
2.  Chốt cơ chế tài khoản Admin.
3.  Chốt ERD và Data Dictionary.
4.  Chuyển SQL nháp sang MySQL.
5.  Chốt các quy tắc nghiệp vụ còn mở.
6.  Chốt API Contract với Frontend.

### Ưu tiên 2 --- Dev 1

1.  Chuẩn hóa project Spring Boot/Gradle.
2.  Cấu hình MySQL và migration.
3.  Tạo common response, exception, validation.
4.  Triển khai Auth/Security theo cơ chế Admin đã chốt.
5.  Triển khai Apartment và Resident.

### Ưu tiên 3 --- Dev 2

1.  Tạo Entity/Repository FeeType, FeePrice, FeePeriod theo schema đã
    chốt.
2.  Triển khai Receivable và tính phí.
3.  Triển khai Payment/transaction.
4.  Triển khai Receipt và Contribution.
5.  Triển khai Statistics.

### Ưu tiên 4 --- Cả hai

1.  Tích hợp module.
2.  Kiểm thử theo UC.
3.  Sửa lỗi và rà soát bảo mật.
4.  Hoàn thiện Swagger, README và hướng dẫn chạy.

------------------------------------------------------------------------

## 16. Nguyên tắc làm việc cho AI tiếp nhận sau này

AI tiếp tục dự án cần tuân thủ:

1.  **Đọc README này trước**, sau đó kiểm tra source code hiện tại và
    các tài liệu gốc có sẵn.
2.  Không khẳng định file/feature tồn tại nếu chưa kiểm tra repository.
3.  Không coi Flowcode Excel là code đã triển khai.
4.  Không đưa tính năng v2.0 vào v1.0 nếu người dùng chưa yêu cầu.
5.  Không tự ý thay đổi schema hoặc quy tắc thanh toán; phải giải thích
    tác động và xin xác nhận khi quyết định ảnh hưởng dữ liệu/kiến trúc.
6.  Giữ đúng phân công: Dev 1 sở hữu Core; Dev 2 sở hữu Business; hai
    bên cùng chịu trách nhiệm schema/API/integration/testing.
7.  Frontend do thành viên khác phụ trách. Backend cần cung cấp API
    Contract rõ ràng, không tự triển khai thay Frontend.
8.  Khi code, làm theo từng module nhỏ: Entity/Repository → Service →
    Controller/DTO → test → cập nhật tài liệu.
9.  Không commit secret hoặc dữ liệu cá nhân thật.
10. Cập nhật README này sau mỗi mốc quan trọng: file mới, module hoàn
    thành, migration, API, test, quyết định nghiệp vụ hoặc thay đổi phân
    công.

### Câu lệnh khởi đầu gợi ý cho AI mới

> Bạn đang tiếp quản dự án BlueMoon v1.0. Hãy đọc toàn bộ README này,
> kiểm tra source code thực tế trước khi kết luận trạng thái. Dự án dùng
> Java Spring Boot + MySQL cho Backend và ReactJS cho Frontend. Phạm vi
> hiện tại chỉ là v1.0. Có hai Backend Developer: Dev 1 phụ trách Core
> (Auth/Admin, Apartment, Resident, nhân khẩu); Dev 2 phụ trách Business
> (Fee, FeePeriod, Receivable, Payment, Receipt, Contribution,
> Statistics). Hãy phân biệt tài liệu đã có với code đã triển khai,
> không tự ý mở rộng v2.0 hoặc thay đổi schema/nghiệp vụ khi chưa thống
> nhất. Bắt đầu bằng việc xác định các mục chưa hoàn thành trong mục 14
> và đề xuất bước tiếp theo có thể kiểm chứng.

------------------------------------------------------------------------

**End of handover README --- BlueMoon v1.0**


---

## 17. Nhật ký tiến độ triển khai Backend – cập nhật 09/12/2026

> Phần này được **bổ sung** sau nội dung bàn giao ban đầu. Các ghi nhận
> lịch sử ở những mục phía trên được giữ nguyên, không xóa hoặc viết lại.

### 17.1. Môi trường phát triển đã kiểm tra

- [x] Đã cài đặt JDK 17: Eclipse Temurin `17.0.21.1`.
- [x] Trong phiên PowerShell dùng để build, `JAVA_HOME` trỏ tới:
  `C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot`.
- [x] `java -version` xác nhận Java `17.0.21.1`.
- [x] Đã khắc phục lỗi Gradle Wrapper không truy cập được JAR khi project
  nằm trong đường dẫn có ký tự tiếng Việt. Sau khi mở project từ đường dẫn
  hiện tại không dấu:
  `D:\01. Tai lieu Game\KTPM_project\BlueMoon\backend\demo`,
  lệnh Wrapper đã chạy thành công.
- [x] `gradlew.bat --version` xác nhận Gradle `9.9.3`, Launcher JVM
  `17.0.21.1` và Daemon JVM là JDK 17.

**Lưu ý:** Đường dẫn làm việc hiện tại có tên thư mục `Tai lieu Game`
(không dấu). Khi tiếp tục, cần kiểm tra lại `pwd` và `JAVA_HOME` nếu mở
một cửa sổ PowerShell mới; biến môi trường đã thiết lập trong PowerShell
có thể chỉ có hiệu lực trong phiên đó.

### 17.2. Tiến độ hai đầu mục Flowcode đang thực hiện

| STT Flowcode | File/đầu mục | Trạng thái cập nhật | Bằng chứng |
|---|---|---|---|
| 1 | `backend/demo/build.gradle` | Đã kiểm tra cấu hình và biên dịch Java thành công; chưa xác nhận toàn bộ `build` thành công | `.\gradlew.bat compileJava` trả về `BUILD SUCCESSFUL`. `.\gradlew.bat clean build` thất bại tại task `:test`. |
| 3 | `gradlew`, `gradlew.bat`, `gradle/wrapper/*` | Đã kiểm tra Wrapper hoạt động | `.\gradlew.bat --version` trả về Gradle `9.9.3`, chạy bằng JDK 17. |

Không đánh dấu mục 1 là hoàn tất toàn bộ chỉ dựa trên kết quả `compileJava`.
Việc compile thành công xác nhận mã Java biên dịch được với cấu hình hiện tại,
nhưng lệnh `clean build` vẫn chưa thành công do test khởi tạo Spring Context
thất bại.

### 17.3. Kết quả kiểm thử build và lỗi đang tồn tại

Các lệnh đã chạy:

```powershell
.\gradlew.bat --version
.\gradlew.bat clean build
.\gradlew.bat compileJava
```

Kết quả:

- `gradlew.bat --version`: thành công.
- `gradlew.bat compileJava`: `BUILD SUCCESSFUL`.
- `gradlew.bat clean build`: `BUILD FAILED` sau khi chạy task `:test`.
- Test thất bại: `DemoApplicationTests > contextLoads()`.
- Chuỗi nguyên nhân trong log dẫn tới:
  `DataSourceProperties$DataSourceBeanCreationException` khi Spring Boot
  tạo `DataSource`.

**Nhận định có giới hạn:** Lỗi xảy ra trong lúc Spring khởi tạo DataSource
khi chạy test. Có thể liên quan đến cấu hình datasource hoặc database chưa
sẵn sàng, nhưng log hiện có chưa đủ để kết luận chính xác nguyên nhân gốc
(ví dụ thiếu URL, sai thông tin kết nối hay MySQL chưa chạy). Không tự ý
đánh dấu đây là lỗi do `build.gradle`, cũng không tự ý bỏ qua test hoặc
thay đổi cấu hình database chỉ để làm build xanh.

### 17.4. Trạng thái cập nhật của mục 14

Bổ sung vào trạng thái source/build:

- [x] Đã xác nhận Gradle Wrapper chạy được bằng JDK 17.
- [x] Đã xác nhận Gradle đọc cấu hình và chạy được task biên dịch Java.
- [ ] Chưa xác nhận `clean build` thành công.
- [ ] Chưa xác minh test `contextLoads()` chạy thành công.
- [ ] Chưa xác minh kết nối MySQL thực tế.

### 17.5. Phạm vi công việc tiếp theo và điểm dừng

Người dùng yêu cầu chỉ thực hiện hai đầu mục đang làm là mục 1 và mục 3
trong danh sách Flowcode, sau đó **tạm dừng và nhắc trước khi chuyển sang
đầu mục khác**.

Vì vậy:

1. Mục 3 (Gradle Wrapper) đã được xác nhận hoạt động.
2. Mục 1 (`build.gradle`) đã đạt kiểm tra biên dịch nhưng còn vấn đề khi
   chạy test khởi tạo Spring Context; chưa được xác nhận hoàn tất toàn bộ.
3. Chưa bắt đầu mục 2 (`settings.gradle`), mục 4 (`application.yml`) hoặc
   mục 5 (`application-dev.yml`).
4. Khi tiếp tục, cần trao đổi với người dùng về việc có muốn xử lý tiếp
   lỗi `DataSource`/test để hoàn tất kiểm tra build hay không. Không tự
   chuyển sang các mục 2, 4, 5 nếu chưa được người dùng đồng ý.
5. Không thay đổi hoặc xóa các file/dữ liệu khác ngoài phạm vi được người
   dùng cho phép.

---


## 18. Nhật ký tiến độ triển khai Backend – cập nhật tiếp ngày 09/12/2026

> Phần này ghi nhận các công việc tiếp tục sau mục 17. Các ghi nhận
> trước đó được giữ lại như lịch sử tại thời điểm tương ứng. Nếu có khác
> biệt, trạng thái mới nhất trong mục 18 được dùng để tiếp tục công việc.

### 18.1. Quyết định cập nhật hệ quản trị cơ sở dữ liệu

- [x] Người dùng quyết định sử dụng **PostgreSQL** thay cho MySQL trong
  môi trường Backend hiện tại.
- [x] PostgreSQL 17.12 đã được cài đặt trên Windows.
- [x] Windows Service `postgresql-x64-17` được xác nhận đang chạy.
- [x] Đã đăng nhập PostgreSQL bằng tài khoản `postgres`.
- [x] Đã tạo database `bluemoon` và xác nhận có thể kết nối tới database.
- [x] `psql` hoạt động khi gọi bằng đường dẫn đầy đủ:
  `C:\Program Files\PostgreSQL\17\bin\psql.exe`.
- [ ] Chưa cấu hình `psql` vào PATH; hiện không bắt buộc vì có thể gọi
  bằng đường dẫn đầy đủ.

**Lưu ý cập nhật tài liệu:** Các phần trước của README và Flowcode ban
đầu ghi MySQL vì đó là công nghệ trong đề bài/tài liệu ban đầu. Quyết
định triển khai hiện tại đã chuyển sang PostgreSQL. Các chỗ ghi MySQL
trong nội dung lịch sử không tự động phản ánh cấu hình mới nhất.

### 18.2. Cập nhật `build.gradle` – Flowcode mục 1

Đường dẫn: `backend/demo/build.gradle`

Các cấu hình/dependency hiện có:

- [x] Java plugin và Java toolchain 17.
- [x] Spring Boot Gradle Plugin phiên bản `4.2.0`.
- [x] Spring Dependency Management phiên bản `1.1.7`.
- [x] Maven Central.
- [x] Spring WebMVC.
- [x] Spring Data JPA.
- [x] PostgreSQL Driver: `org.postgresql:postgresql`.
- [x] Spring Security.
- [x] Spring Boot Validation.
- [x] JWT với JJWT `0.13.0` (`jjwt-api`, `jjwt-impl`,
  `jjwt-jackson`).
- [x] Springdoc OpenAPI WebMVC UI đã được cập nhật lên `3.2.1`.
- [x] Spring Boot Test, Spring Security Test và JUnit Platform Launcher.
- [ ] `group` hiện vẫn là `com.example`; có thể chuẩn hóa về
  `com.bluemoon` khi thống nhất package Java. Chưa đổi trong lần cập nhật
  này.

Các lệnh đã chạy sau khi cập nhật dependency:

```powershell
.\gradlew.bat --refresh-dependencies
.\gradlew.bat dependencies --configuration runtimeClasspath
.\gradlew.bat compileJava
```

**Kết quả:** Cả ba lệnh đều trả về `BUILD SUCCESSFUL`. Runtime classpath
đã nhận diện PostgreSQL Driver; lần kiểm tra trước ghi nhận phiên bản
`42.7.14`.

**Trạng thái:** Cấu hình dependency và biên dịch Java của mục 1 đã được
xác minh thành công. Tuy nhiên, chưa có bằng chứng rằng toàn bộ
`clean build` và automated tests đều thành công; không đánh đồng
`compileJava` với việc tất cả test đã PASS.

### 18.3. Cập nhật `settings.gradle` – Flowcode mục 2

Đường dẫn: `backend/demo/settings.gradle`

Nội dung tên project hiện tại:

```gradle
rootProject.name = 'bluemoon-backend'
```

- [x] Đã cập nhật tên Gradle project thành `bluemoon-backend`.
- [x] Đã chạy `.\gradlew.bat projects`.
- [x] Gradle hiển thị `Root project 'bluemoon-backend'` và
  `BUILD SUCCESSFUL`.

**Trạng thái:** Hoàn thành.

### 18.4. Gradle Wrapper – Flowcode mục 3

- [x] Gradle Wrapper đã được xác nhận hoạt động bằng JDK 17.
- [x] Gradle version đã được kiểm tra trước đó là `9.9.3`.
- [x] Các lệnh build/kiểm tra tiếp tục được thực hiện qua
  `.\gradlew.bat`.

**Trạng thái:** Hoàn thành; không cần chỉnh sửa Wrapper trong lần cập
nhật này.

### 18.5. Cấu hình `application.yml` – Flowcode mục 4

Đường dẫn: `backend/demo/src/main/resources/application.yml`

Đã tạo cấu hình YAML với các nội dung chính:

- [x] Tên ứng dụng: `bluemoon-backend`.
- [x] Active profile mặc định lấy từ `SPRING_PROFILES_ACTIVE`, mặc định
  là `dev`.
- [x] PostgreSQL datasource:
  `jdbc:postgresql://localhost:5432/bluemoon`.
- [x] Username lấy từ `DB_USERNAME`, mặc định là `postgres`.
- [x] Password lấy từ biến môi trường `DB_PASSWORD`; không ghi mật khẩu
  thật trực tiếp trong file.
- [x] Driver class: `org.postgresql.Driver`.
- [x] JPA `ddl-auto: none`.
- [x] `open-in-view: false`.
- [x] SQL logging có thể bật/tắt qua biến môi trường.
- [x] Server port mặc định `8080`.
- [x] Đã xóa file cấu hình cũ `application.properties` chứa
  `spring.application.name=demo`.

**Trạng thái:** Đã tạo và sử dụng trong lần chạy Spring Boot thành công.

### 18.6. Cấu hình `application-dev.yml` – Flowcode mục 5

Đường dẫn: `backend/demo/src/main/resources/application-dev.yml`

Cấu hình hiện tại:

```yaml
spring:
  jpa:
    show-sql: true

logging:
  level:
    org.hibernate.SQL: DEBUG
    org.hibernate.orm.jdbc.bind: TRACE
```

- [x] Đã tạo cấu hình riêng cho môi trường phát triển local.
- [x] Bật hiển thị SQL khi chạy profile `dev`.
- [x] Bật log câu SQL và bind parameters ở mức DEBUG/TRACE.

**Trạng thái:** Hoàn thành cấu hình.

### 18.7. Kiểm tra khởi động Spring Boot và PostgreSQL

- [x] Đã xác nhận PostgreSQL service đang chạy và database `bluemoon`
  tồn tại.
- [x] Đã thiết lập biến môi trường `DB_PASSWORD` trong cửa sổ
  PowerShell dùng để chạy ứng dụng; mật khẩu không được ghi vào README.
- [x] Đã chạy `.\gradlew.bat bootRun`.
- [x] Log hiển thị Tomcat khởi động trên cổng `8080`.
- [x] Log hiển thị `Started DemoApplication` và thời gian khởi động
  khoảng 5,6 giây.
- [ ] Chưa ghi nhận riêng dòng log `HikariPool-1 - Start completed`
  trong bằng chứng được lưu tại README này.
- [ ] Chưa thực hiện truy vấn dữ liệu qua một API hoặc repository của
  ứng dụng; hiện chưa có API nghiệp vụ được triển khai.

**Kết luận có giới hạn:** Spring Boot đã khởi động thành công với cấu
hình hiện tại. Database PostgreSQL `bluemoon` đã được tạo và kết nối
trực tiếp bằng `psql`. Cần kiểm tra log pool hoặc thực hiện truy vấn
qua ứng dụng nếu muốn lưu bằng chứng riêng về kết nối datasource từ
Spring Boot.

### 18.8. Bảng trạng thái Flowcode 1–5 mới nhất

| STT | File/đầu mục | Trạng thái mới nhất | Bằng chứng |
|---|---|---|---|
| 1 | `backend/demo/build.gradle` | Đã cấu hình dependency PostgreSQL, Spring Security, Validation, JWT, OpenAPI; kiểm tra dependency và `compileJava` thành công | `--refresh-dependencies`, `dependencies --configuration runtimeClasspath`, `compileJava` đều `BUILD SUCCESSFUL` |
| 2 | `backend/demo/settings.gradle` | Hoàn thành | `gradlew projects` hiển thị `bluemoon-backend` |
| 3 | Gradle Wrapper | Hoàn thành | Wrapper chạy bằng JDK 17; Gradle `9.9.3` |
| 4 | `application.yml` | Hoàn thành cấu hình | Đã cấu hình PostgreSQL datasource, JPA, profile, port và logging |
| 5 | `application-dev.yml` | Hoàn thành cấu hình | Đã cấu hình SQL logging cho môi trường dev |

**Phạm vi đã làm:** Đã xử lý các đầu mục Flowcode 1, 2, 3, 4 và 5.
Không tự động chuyển sang mục 6 nếu chưa có sự đồng ý của người dùng.

### 18.9. Git và commit

Người dùng chuẩn bị commit các thay đổi cấu hình Backend lên GitHub.
Commit message tiếng Việt được đề xuất:

```text
Xây dựng cấu hình Backend Spring Boot và PostgreSQL
```

Nội dung mô tả commit:

- Cập nhật cấu hình Gradle và tên dự án.
- Thay thế MySQL bằng PostgreSQL.
- Cấu hình kết nối cơ sở dữ liệu và JPA.
- Thiết lập cấu hình môi trường phát triển.
- Bổ sung Spring Security, JWT và Validation.
- Cập nhật thư viện Swagger / OpenAPI.
- Kiểm tra dependency và biên dịch mã nguồn thành công.

**Lưu ý:** README này chỉ ghi nhận commit message được đề xuất; chưa xác nhận
người dùng đã thực hiện commit hoặc push thành công. Trước khi commit cần
kiểm tra `git status` và bảo đảm không đưa mật khẩu, `.env` hoặc secret
lên GitHub.

### 18.10. Điểm tiếp tục công việc

1. Giữ nguyên phạm vi đã hoàn thành đến Flowcode mục 5.
2. Nếu cần, xác minh riêng log Hikari/datasource và xử lý test
   `contextLoads()` để có bằng chứng `clean build` đầy đủ.
3. Chưa bắt đầu Flowcode mục 6 cho đến khi người dùng cho phép.
4. Khi tiếp tục, kiểm tra source code mới nhất trong repository trước
   khi chỉnh sửa.
5. Không ghi mật khẩu PostgreSQL hoặc secret thật vào README/Git.

------------------------------------------------------------------------

## 19. Cập nhật tiến độ thực tế ngày 10/12/2026

> Phần này cập nhật trạng thái sau khi triển khai PostgreSQL và Flyway.
> Các quyết định và trạng thái trong phần này mới hơn những nội dung
> ghi ngày 09/12/2026. Khi có mâu thuẫn, ưu tiên phần 19 và các quyết
> định mới nhất được xác nhận trong hội thoại.

### 19.1. Các quyết định công nghệ đã cập nhật

- [x] Database sử dụng **PostgreSQL 17.12**, thay cho MySQL được ghi
  trong các phần tài liệu cũ.
- [x] Backend sử dụng Java 17, Gradle Wrapper 9.9.3 và Spring Boot 4.2.0.
- [x] PostgreSQL JDBC Driver được cấu hình trong Gradle.
- [x] Flyway được dùng để quản lý schema; không dùng Hibernate
  `ddl-auto: update`.
- [x] `spring.jpa.hibernate.ddl-auto` giữ giá trị `none`.
- [x] Cơ chế Admin gồm một `ADMIN_ROOT` tối đa và nhiều tài khoản
  `ADMIN` thông thường.
- [x] Phạm vi v1.0 không bao gồm quản lý phương tiện và các khoản phí
  phương tiện/điện/nước/Internet thuộc định hướng v2.0.

### 19.2. Backend foundation đã triển khai và xác minh

- [x] Gradle project và Gradle Wrapper.
- [x] Spring Boot application entry point (`DemoApplication.java`).
- [x] Cấu hình `application.yml` với datasource PostgreSQL, biến môi
  trường `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, server port và profile.
- [x] Cấu hình profile `dev` trong `application-dev.yml`.
- [x] Cấu hình PostgreSQL database `bluemoon` trên localhost:5432.
- [x] Cài đặt PostgreSQL extension và tạo connection profile trong VS Code.
- [x] Kết nối từ ứng dụng Spring Boot tới PostgreSQL 17.12 đã được log
  Hikari xác nhận.
- [x] Thêm `spring-boot-starter-flyway`.
- [x] Thêm `flyway-core` và `flyway-database-postgresql`.
- [x] Cấu hình Flyway bật và tìm migration tại
  `classpath:db/migration`.
- [x] `./gradlew clean build` (Windows: `gradlew.bat clean build`)
  chạy thành công sau khi bổ sung Flyway starter.
- [x] `bootRun` khởi động thành công; Tomcat chạy cổng 8080.
- [x] Flyway xác nhận đã validate 3 migrations và schema version hiện
  tại là 3; log ghi `Schema "public" is up to date`.
- [x] Đã kiểm tra PostgreSQL và xác nhận 6 bảng nghiệp vụ cùng
  `flyway_schema_history` tồn tại trong schema `public`.
- [x] Đã xác nhận các migration V1, V2, V3 có `success = true`.

### 19.3. Migration đã triển khai

Thư mục: `src/main/resources/db/migration/`

- [x] `V1__create_admin_user.sql`: tạo `tai_khoan_admin`, unique
  username/email và ràng buộc chỉ có tối đa một `ADMIN_ROOT`.
- [x] `V2__create_apartment_resident.sql`: tạo `can_ho`, `cu_dan`,
  `cu_dan_can_ho`; có liên kết lịch sử cư trú và ràng buộc chủ hộ hiện tại.
- [x] `V3__create_resident_records.sql`: tạo `bien_dong_nhan_khau` và
  `tam_tru_tam_vang` cùng khóa ngoại và index tra cứu.

Các bảng nghiệp vụ đã xác minh:

1. `tai_khoan_admin`
2. `can_ho`
3. `cu_dan`
4. `cu_dan_can_ho`
5. `bien_dong_nhan_khau`
6. `tam_tru_tam_vang`

Bảng quản lý migration: `flyway_schema_history`.

**Chưa triển khai:** migration V4 trở đi cho Fee, Receivable, Payment,
Receipt và Contribution. Không đánh dấu các module này hoàn thành chỉ
vì đã có kế hoạch trong Flowcode.

### 19.4. Trạng thái Java nghiệp vụ tại snapshot trước mục 20

Tại snapshot được ghi nhận ở thời điểm lập mục này (trước các cập nhật tại
mục 20 và 21), cây thư mục `src/main/java` chỉ có
`com/example/demo/DemoApplication.java`. Đây là mốc lịch sử, không phải
mô tả source mới nhất sau các cập nhật phía dưới.

- [ ] Chuẩn hóa package gốc (đang là `com.example.demo`; Flowcode đề
  xuất `com.bluemoon`). Chưa đổi package.
- [ ] Common response và pagination response.
- [ ] Exception classes và Global Exception Handler.
- [ ] Validation dùng chung.
- [ ] Entity và Enum cho các bảng V1–V3.
- [ ] Repository cho các Entity.
- [ ] Service và Controller nghiệp vụ.
- [ ] Auth, password hashing, JWT và Security riêng cho BlueMoon.
- [ ] CRUD Apartment và Resident.
- [ ] ResidentRecord và ResidenceRegistration.
- [ ] Fee, FeePeriod, Receivable, Payment, Receipt, Contribution.
- [ ] Search và Statistics.
- [ ] Unit test nghiệp vụ và Integration test.
- [ ] API Contract và kiểm thử tích hợp với Frontend.

Spring Security hiện vẫn hiển thị generated development password trong
log. Đây là cấu hình mặc định/dev, **không phải** cơ chế đăng nhập Admin
hoàn chỉnh của BlueMoon. Chưa tạo tài khoản Admin thật và chưa xác minh
JWT authentication.

### 19.5. Đối chiếu thứ tự công việc Flowcode tại snapshot lịch sử

**Dev 1 – Core**

- [x] Chuẩn hóa Gradle/Spring Boot ở mức nền tảng.
- [x] Cấu hình PostgreSQL và Flyway, triển khai V1–V3.
- [ ] Common response, exception, validation.
- [ ] Auth/Security theo cơ chế Admin đã chốt.
- [ ] Apartment và Resident API.
- [ ] ResidentRecord và ResidenceRegistration API.

**Dev 2 – Business**

- [ ] FeeType, FeePrice, FeePeriod.
- [ ] Receivable và tính phí.
- [ ] Payment/transaction và điều chỉnh giao dịch.
- [ ] Receipt và Contribution.
- [ ] Statistics và Search.

**Cả hai**

- [ ] Hoàn thiện ERD/Data Dictionary và thống nhất schema nghiệp vụ
  còn lại.
- [ ] Chốt API Contract.
- [ ] Tích hợp module, kiểm thử theo Use Case và rà soát bảo mật.
- [ ] Hoàn thiện Swagger, README và hướng dẫn triển khai.

### 19.6. Việc tiếp theo tại snapshot lịch sử – đề xuất theo Flowcode

1. Thống nhất package gốc trước khi tạo thêm nhiều class. Flowcode
   đang đề xuất `com.bluemoon`, source hiện tại là `com.example.demo`.
2. Tạo nhóm Common: `ApiResponse`, `PageResponse`, exception,
   `GlobalExceptionHandler` và validation.
3. Tạo Entity/Enum/Repository cho các bảng V1–V3, đối chiếu chính xác
   tên cột và kiểu dữ liệu PostgreSQL.
4. Triển khai Auth/Security: password hashing, đăng nhập, JWT và
   phân quyền `ADMIN_ROOT`/`ADMIN`.
5. Triển khai Apartment, Resident, ResidentRecord và
   ResidenceRegistration theo phân công Dev 1.
6. Dev 2 tiếp tục các module Business sau khi schema và API contract
   liên quan đã được thống nhất.

**Nguyên tắc cập nhật:** chỉ đánh dấu hoàn thành khi có bằng chứng từ
source code, lệnh build/test hoặc kết quả chạy thực tế. Migration đã
chạy thành công không đồng nghĩa với API/CRUD nghiệp vụ đã hoàn thành.


---

## 20. Nhật ký tiến độ Backend – cập nhật ngày 10/12/2026

> Phần này ghi nhận việc chuẩn hóa package và tạo cấu trúc test theo
> `BlueMoon_Backend_Flowcode.xlsx`. Nội dung các mục lịch sử phía trên
> được giữ nguyên. Trạng thái dưới đây dựa trên source ZIP người dùng
> cung cấp và bản source đã điều chỉnh; chưa đồng nghĩa với việc đã
> commit/push lên GitHub.

### 20.1. Chuẩn hóa package gốc theo Flowcode

- [x] Chốt package gốc là `com.bluemoon`.
- [x] Sửa package khai báo của `BlueMoonApplication.java` từ
  `com.example.demo` thành `com.bluemoon`.
- [x] Sửa package các lớp cấu hình sang `com.bluemoon.config`.
- [x] Chuyển các lớp `common` vào
  `src/main/java/com/bluemoon/common/`.
- [x] Chuyển các lớp `security` vào
  `src/main/java/com/bluemoon/security/`.
- [x] Sửa các package/import liên quan từ `com.example.demo...`
  sang `com.bluemoon...`.
- [x] Chuyển test mặc định sang
  `src/test/java/com/bluemoon/BlueMoonApplicationTests.java`.
- [x] Kiểm tra bản source đã điều chỉnh: không còn đường dẫn
  `com/example/demo` và không còn chuỗi package `com.example.demo`
  trong các file Java được đóng gói.

**Lưu ý:** Tên thư mục Gradle hiện vẫn là `backend/demo/` theo repository
và đường dẫn Flowcode; việc chuẩn hóa package Java không yêu cầu đổi tên
thư mục Gradle này.

### 20.2. Tạo cấu trúc test theo đúng Flowcode – Dev 1

Đã tạo các file tại đúng đường dẫn được ghi trong Flowcode, các mục
135–139:

| STT Flowcode | Đường dẫn test | Phạm vi kiểm thử dự kiến |
|---|---|---|
| 135 | `src/test/java/com/bluemoon/auth/AuthServiceTest.java` | Đăng ký, đăng nhập, password encoder, tài khoản khóa, username/email trùng |
| 136 | `src/test/java/com/bluemoon/apartment/ApartmentServiceTest.java` | Tạo/sửa/xóa mềm/tìm kiếm căn hộ và các ràng buộc |
| 137 | `src/test/java/com/bluemoon/resident/ResidentServiceTest.java` | Cư dân, liên kết căn hộ và dữ liệu trùng |
| 138 | `src/test/java/com/bluemoon/residentrecord/ResidentChangeServiceTest.java` | Biến động nhân khẩu và lịch sử cư trú |
| 139 | `src/test/java/com/bluemoon/residenceregistration/ResidenceRecordServiceTest.java` | Tạm trú/tạm vắng, ngày hiệu lực và dữ liệu chồng lấn |

- [x] Đã tạo đủ 5 file test với package tương ứng.
- [x] Đường dẫn và tên file khớp các mục 135–139 trong Flowcode.
- [ ] Chưa triển khai các test case thực thi được: các Service/Entity/
  Repository nghiệp vụ tương ứng chưa hiện diện đầy đủ trong source
  được cung cấp.
- [ ] Các file test hiện được đánh dấu `@Disabled` để tránh tạo test
  giả định API hoặc làm hỏng quá trình biên dịch khi lớp nghiệp vụ
  chưa sẵn sàng.
- [ ] Chưa có kết quả `gradlew test` xác nhận 5 nhóm test nghiệp vụ.

**Phân biệt trạng thái:** Đã tạo *test scaffold* đúng vị trí; chưa thể
coi là đã hoàn thành unit test nghiệp vụ.

### 20.3. Những việc chưa được xác nhận

- [ ] Chưa chạy `.\gradlew.bat clean build` trên bản source sau khi
  chuẩn hóa package.
- [ ] Chưa chạy `.\gradlew.bat test` trên bản source sau khi chuẩn hóa
  package.
- [ ] Chưa xác nhận các dependency giữa Security và Auth đã hoàn chỉnh.
- [ ] Chưa triển khai đầy đủ AuthService, ApartmentService,
  ResidentService, ResidentChangeService và ResidenceRecordService.
- [ ] Chưa commit hoặc push các thay đổi này lên GitHub.

Một số lớp Security hiện tham chiếu tới các lớp Auth nghiệp vụ chưa có
đầy đủ trong source ZIP. Vì vậy không được suy luận rằng việc sửa package
đồng nghĩa toàn bộ ứng dụng đã biên dịch hoặc khởi động thành công.

### 20.4. Bản source đã điều chỉnh

Bản ZIP được tạo sau khi chuẩn hóa package và bổ sung cấu trúc test:

`BlueMoon_Flowcode_paths_corrected.zip`

Bản này giữ cấu trúc dự án `backend/demo/`, loại bỏ thư mục cache/build
và `.git` khỏi gói source, đồng thời chứa các thay đổi ở mục 20.1–20.2.

### 20.5. Commit đề xuất

Commit message:

```text
Chuẩn hóa package com.bluemoon và bổ sung khung test theo Flowcode
```

Nội dung commit:

- Chuẩn hóa package Java từ `com.example.demo` sang `com.bluemoon`.
- Sắp xếp lại các package `config`, `common` và `security`.
- Chuyển test mặc định về package `com.bluemoon`.
- Tạo 5 test scaffold cho Auth, Apartment, Resident,
  ResidentRecord và ResidenceRegistration theo Flowcode.
- Chưa bao gồm việc hoàn thiện unit test nghiệp vụ.

Các lệnh kiểm tra và commit trên máy phát triển:

```powershell
git status
git diff --check
.\gradlew.bat clean build
```

Chỉ tiếp tục commit sau khi đã xem kết quả kiểm tra và rà soát
`git status`, đặc biệt bảo đảm không đưa secret, file `.env`,
mật khẩu database hoặc dữ liệu cá nhân thật lên GitHub.

```powershell
git add backend/demo/src
git add "backend/BlueMoon Progress.md"
git commit -m "Chuẩn hóa package com.bluemoon và bổ sung khung test theo Flowcode"
git push origin Mirai-version
```

**Trạng thái Git:** Commit message và lệnh được đề xuất; chưa có bằng
chứng commit hoặc push đã được thực thi thành công.

### 20.6. Điểm tiếp tục

1. Người dùng giải nén/đưa các thay đổi từ bản ZIP vào working tree
   hiện tại, hoặc áp dụng trực tiếp các thay đổi tương ứng.
2. Chạy `git status` và `git diff --check`.
3. Chạy `.\gradlew.bat clean build`; nếu lỗi, xử lý lỗi thực tế trước
   khi commit.
4. Sau khi xác nhận build, commit và push lên nhánh `Mirai-version`.
5. Tiếp tục triển khai các lớp nghiệp vụ theo Flowcode, sau đó bỏ
   `@Disabled` và viết test thực tế cho các mục 135–139.

---

---

## 21. Triển khai code module nghiệp vụ Dev 1 – cập nhật 10/12/2026

> Phần này ghi nhận một bản source snapshot khác được cung cấp sau các bước ở mục 20.
> Không gộp trạng thái xác minh giữa hai snapshot: phần code đã viết ở đây chưa được
> xác nhận build/run; các kết quả ở mục 20 chỉ xác nhận package và test scaffold của
> bản source tương ứng.

### 20.1. Phạm vi đã viết

Flowcode mục 35–81 (nhóm "Module nghiệp vụ – Dev 1"): `auth`, `user`,
`apartment`, `resident`, `residentrecord`, `residenceregistration`
(UC01–UC15, UC28). Để các module này biên dịch/chạy được, đã viết thêm các
phần nền của Flowcode mục 18–32:

- Đổi package gốc `com.example.demo` → `com.bluemoon`
  (`BlueMoonApplication`, `BlueMoonApplicationTests`; đã xóa `DemoApplication*`).
- `common`: `ApiResponse`, `PageResponse`, `BusinessException`, `NotFoundException`,
  `ValidationErrorResponse`, `AuditableEntity`, `GlobalExceptionHandler`;
  `dto/common/MessageResponse`.
- `security`: `JwtService`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `CurrentUser`.
- `config`: `SecurityConfig`, `CorsConfig`, `OpenApiConfig`.
- `application.yml`: thêm `app.jwt.*` và `app.cors.allowed-origins`.

File **thêm ngoài Flowcode** (cần thiết, đã ghi chú trong code):
`security/AdminPrincipal`, `config/DevAccountSeeder` (profile `dev`, tạo tài
khoản từ `app.test.accounts`), `common/Paging`, `common/SpecUtils`,
`resident/service/ResidentHouseholdService`,
`resident/dto/.../UpdateResidenceRecordRequest`,
`ResidentChangeSpecification`, `ResidentSpecification`, `ResidenceRecordSpecification`.

Không tạo: `AdminProfileMapper` (gộp vào `AdminUserMapper`), `IdResponse`
(chưa dùng), `ValidationErrorResponse` có tạo. Chưa viết: test Dev 1 (Flowcode 135–139),
`application-test.yml`, `SearchController` (UC27 – dùng endpoint search từng module).

### 20.2. API đã có (chưa kiểm thử)

| Nhóm | Endpoint |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/register` (chỉ ADMIN_ROOT), `GET /api/auth/me` |
| Profile | `GET/PUT /api/admin/profile`, `PUT /api/auth/change-password` |
| Căn hộ | `POST/GET /api/apartments`, `GET/PUT/DELETE /api/apartments/{id}` |
| Cư dân | `POST/GET /api/residents`, `GET/PUT/DELETE /api/residents/{id}`, `POST /api/residents/{id}/apartment`, `PUT /api/residents/{id}/head-of-household` |
| Biến động | `POST/GET /api/resident-changes`, `GET /api/resident-changes/{id}` |
| Tạm trú/vắng | `POST/GET /api/residence-records`, `GET/PUT /api/residence-records/{id}`, `PUT /api/residence-records/{id}/end` |

### 20.3. Quy tắc nghiệp vụ đã chọn (cần hai Dev xác nhận)

1. Chỉ `ADMIN_ROOT` được đăng ký Admin mới; tài khoản mới luôn là `ADMIN`.
   `ADMIN_ROOT` đầu tiên (dev) được tạo bởi `DevAccountSeeder`; production cần cách khác.
2. Đăng nhập sai/khóa trả cùng một thông báo; JWT stateless, không có logout phía server,
   đổi mật khẩu **chưa** vô hiệu token cũ (mục 10.1 vẫn mở).
3. Mã căn hộ không đổi sau khi tạo. Chuyển `INACTIVE` bị từ chối nếu còn cư dân đang ở.
   Xóa căn hộ: còn cư dân → 409; từng có dữ liệu → `INACTIVE`; sạch → xóa vật lý.
4. Cư dân: CCCD 9 hoặc 12 số, danh sách che CCCD (4 số cuối), chi tiết trả đầy đủ.
   Xóa: sạch → xóa vật lý; có lịch sử → `INACTIVE` + kết thúc cư trú + ghi `GIAM_NHAN_KHAU`.
5. `ResidentStatus`: `ACTIVE`, `MOVED_OUT`, `INACTIVE`. Tạm trú/tạm vắng **không** ghi đè trạng thái này.
6. Biến động: `TANG_NHAN_KHAU`/`CHUYEN_DEN` tạo liên kết; `GIAM_NHAN_KHAU`/`CHUYEN_DI` kết thúc liên kết
   (→ `INACTIVE`/`MOVED_OUT`); `THAY_DOI_THONG_TIN` chỉ ghi lịch sử. Không cho ngày ở tương lai.
   Chủ hộ không rời đi được khi còn thành viên khác; phải đổi chủ hộ trước.
7. Tạm trú/tạm vắng: `TAM_VANG` chỉ cho cư dân đang có căn hộ; hai hồ sơ `ACTIVE` cùng cư dân + cùng loại
   không được chồng lấn; hồ sơ quá hạn hiển thị cờ `expired` khi đọc (không có job nền).

### 20.4. Trạng thái xác minh

- [x] Kiểm tra bằng `javac` (JDK 21) trên toàn bộ 81 file: **không có lỗi cú pháp** và không có
  tham chiếu sai giữa các lớp của dự án.
- [ ] **Chưa** chạy `gradlew build` (môi trường kiểm tra không tải được thư viện Maven):
  chưa xác minh tương thích Spring Boot 4.2.0 / Spring Security 7 / Hibernate 7 / Spring Data JPA 4.
- [ ] Chưa chạy ứng dụng, chưa gọi API thực tế, chưa có unit/integration test.
- [ ] `JWT_SECRET` (≥ 32 ký tự) là bắt buộc; thiếu thì ứng dụng không khởi động.
  `contextLoads()` vẫn cần PostgreSQL + `JWT_SECRET`.
- [ ] `application-dev.yml` đang chứa mật khẩu rõ của tài khoản thử nghiệm: chỉ dùng dev, không dùng cho production.


---

## 22. Nhật ký kiểm thử thực tế Backend Dev 1 – cập nhật 11/12/2026

> Phần này ghi nhận các thao tác người dùng đã thực hiện trực tiếp trên môi trường
> local thông qua Gradle, PostgreSQL và Swagger UI. Các mục lịch sử phía trên
> được giữ nguyên. Kết quả dưới đây chỉ xác nhận những trường hợp đã chạy; không
> suy rộng thành việc toàn bộ module hoặc toàn bộ nhánh nghiệp vụ đã được kiểm thử.

### 22.1. Môi trường và khởi động ứng dụng

- [x] PostgreSQL Windows Service `postgresql-x64-17` được xác nhận ở trạng thái `Running`.
- [x] Kết nối PostgreSQL 17.12 thành công bằng `psql` với database `bluemoon`, user `postgres`.
- [x] Xác nhận bằng SQL:
  `SELECT current_database(), current_user, version();`
  kết quả trả về database `bluemoon`, user `postgres`, PostgreSQL 17.12.
- [x] Phát hiện các biến môi trường chưa được thiết lập trong một phiên PowerShell mới:
  `DB_URL`, `DB_USERNAME`, `SPRING_PROFILES_ACTIVE`, `DB_PASSWORD`, `JWT_SECRET`.
- [x] Sau khi thiết lập biến môi trường cho phiên PowerShell chạy ứng dụng:
  - `DB_URL=jdbc:postgresql://localhost:5432/bluemoon`
  - `DB_USERNAME=postgres`
  - `SPRING_PROFILES_ACTIVE=dev`
  - `DB_PASSWORD` được nhập trong phiên PowerShell
  - `JWT_SECRET` có độ dài 61 ký tự
- [x] Lệnh Gradle được chạy lại sau khi cấu hình môi trường trả về `BUILD SUCCESSFUL`.
- [x] Ứng dụng khởi động và Swagger UI truy cập được tại local; Swagger gửi request tới
  `http://localhost:8080`.

**Lưu ý:** Các biến môi trường được thiết lập trong PowerShell chỉ tồn tại trong phiên
đó (trừ khi người dùng cấu hình ở cấp User/System). Khi mở terminal mới hoặc khởi động
lại ứng dụng, cần kiểm tra và thiết lập lại. Không ghi giá trị thật của `DB_PASSWORD`,
`JWT_SECRET` hoặc JWT access token vào README/Git.

### 22.2. Kiểm thử Auth và JWT qua Swagger

| STT | API/thao tác | Kết quả quan sát | Trạng thái |
|---|---|---|---|
| 1 | `POST /api/auth/login` với tài khoản dev `root_moon01` | `200 OK`, `success=true`, thông báo đăng nhập thành công; role `ADMIN_ROOT`, status `ACTIVE`; server cấp access token loại `Bearer`, thời hạn 3600 giây | Đạt |
| 2 | Swagger Authorize bằng access token | Swagger chấp nhận token | Đạt |
| 3 | `GET /api/auth/me` sau Authorize | `200 OK` | Đạt |

**Kết luận giới hạn:** Đã xác nhận luồng đăng nhập hợp lệ, cấp JWT và sử dụng JWT để gọi
một endpoint được bảo vệ. Chưa kiểm thử các trường hợp đăng nhập sai, tài khoản bị khóa,
token thiếu/sai chữ ký/hết hạn hoặc kiểm tra đầy đủ ma trận quyền `ADMIN_ROOT`/`ADMIN`.

### 22.3. Kiểm thử API Apartment qua Swagger

Đã thực hiện trên dữ liệu thử nghiệm local. Không dùng dữ liệu cư dân thật.

| STT | API/thao tác | Dữ liệu/kết quả quan sát | Trạng thái |
|---|---|---|---|
| 1 | `GET /api/apartments` | Trả `200 OK` | Đạt |
| 2 | `POST /api/apartments` | Tạo căn hộ `A-0501`, số căn `0501`, tầng 5, diện tích ban đầu `72.50`, loại `2PN`, trạng thái `ACTIVE`; trả `201 Created` | Đạt |
| 3 | Gửi lại `POST` với cùng mã `A-0501` | Trả `409 Conflict`, không tạo bản ghi trùng | Đạt |
| 4 | `GET /api/apartments` sau khi tạo | Căn hộ `A-0501` xuất hiện trong danh sách | Đạt |
| 5 | `GET /api/apartments/{id}` | Trả `200 OK` với ID của căn hộ vừa tạo | Đạt |
| 6 | `PUT /api/apartments/{id}` | Cập nhật diện tích từ `72.50` thành `75.00`; trả `200 OK` | Đạt |
| 7 | `GET /api/apartments/{id}` sau cập nhật | Xác nhận diện tích đã đổi thành `75.00` | Đạt |
| 8 | Tạo căn hộ thử nghiệm `A-0502` | Tạo thành công với `201 Created` | Đạt |
| 9 | `DELETE /api/apartments/{id}` của `A-0502` | Trả kết quả thành công; theo logic Service, căn hộ không có liên kết/lịch sử được xóa vật lý | Đạt |
| 10 | `GET /api/apartments/{id}` sau khi xóa `A-0502` | Trả `404 Not Found` | Đạt |

### 22.4. Đối chiếu logic xóa căn hộ trong `ApartmentService`

Người dùng đã kiểm tra và cung cấp đoạn triển khai `delete(Long id)`. Logic hiện tại có ba nhánh:

1. **Còn cư dân đang cư trú:** kiểm tra
   `linkRepository.existsByApartment_IdAndEndDateIsNull(id)`.
   Nếu còn liên kết chưa có `endDate`, từ chối xóa bằng `BusinessException.conflict`
   (dự kiến HTTP `409`).
2. **Đã từng có liên kết cư dân hoặc biến động nhân khẩu:** kiểm tra
   `linkRepository.existsByApartment_Id(id)` hoặc
   `residentChangeRepository.existsByApartment_Id(id)`.
   Nếu có lịch sử, không xóa vật lý mà chuyển trạng thái căn hộ sang `INACTIVE`.
   Nếu căn hộ đã `INACTIVE`, trả thông báo căn hộ đã ngừng sử dụng.
3. **Không có dữ liệu liên quan:** gọi `apartmentRepository.delete(apartment)` và
   `flush()` để xóa vật lý. Khóa ngoại `RESTRICT` từ bảng khác (nếu có) có thể chặn
   thao tác; GlobalExceptionHandler được ghi chú là trả `409`.

**Phạm vi đã kiểm chứng:** Chỉ nhánh xóa vật lý của căn hộ `A-0502` đã được chạy qua
Swagger và xác minh bằng `GET` trả `404`.

**Chưa kiểm chứng thực tế:**
- [ ] Xóa căn hộ còn cư dân đang cư trú phải bị từ chối (`409`).
- [ ] Xóa căn hộ đã có lịch sử cư trú/biến động phải chuyển `INACTIVE`, không xóa bản ghi.
- [ ] Xóa căn hộ bị bảng nghiệp vụ khác tham chiếu bằng khóa ngoại `RESTRICT` phải trả `409`.
- [ ] Kiểm tra trực tiếp các bản ghi bằng SQL sau từng nhánh xóa.

Căn hộ `A-0501` được giữ lại làm dữ liệu thử nghiệm; căn hộ `A-0502` đã được dùng cho
kiểm thử xóa vật lý.

### 22.5. Tổng hợp mức độ kiểm thử hiện tại

| Nhóm | Nội dung | Trạng thái |
|---|---|---|
| Build/compile | `clean compileJava` | `BUILD SUCCESSFUL` |
| Gradle test/build | Sau khi thiết lập biến môi trường PostgreSQL/JWT, lệnh Gradle được chạy lại và trả `BUILD SUCCESSFUL` | Đạt theo kết quả người dùng cung cấp; cần lưu tên lệnh cụ thể nếu lập báo cáo test chính thức |
| Auth | Đăng nhập hợp lệ và cấp JWT | Đã kiểm thử |
| JWT | Authorize Swagger và gọi `GET /api/auth/me` | Đã kiểm thử |
| Apartment | Create, list, detail, update, duplicate-code conflict | Đã kiểm thử |
| Apartment Delete | Nhánh xóa vật lý và xác minh `404` sau xóa | Đã kiểm thử |
| Apartment Delete | Nhánh còn cư dân, nhánh có lịch sử, FK restrict | Chưa kiểm thử |
| Resident | CRUD và liên kết căn hộ/chủ hộ | Chưa kiểm thử |
| ResidentRecord | Biến động nhân khẩu | Chưa kiểm thử |
| ResidenceRegistration | Tạm trú/tạm vắng | Chưa kiểm thử |
| Security | Sai mật khẩu, token không hợp lệ/hết hạn, 401/403 và phân quyền từng role | Chưa kiểm thử đầy đủ |
| Database | Kiểm tra trực tiếp dữ liệu bằng SQL cho toàn bộ luồng CRUD | Chưa kiểm thử đầy đủ |

### 22.6. Việc cần làm tiếp theo

Người dùng quyết định **tạm dừng kiểm thử API nghiệp vụ** sau khi hoàn thành các bước
cơ bản của Apartment; chưa tiếp tục module Resident ở thời điểm cập nhật này.

Khi quay lại kiểm thử, thứ tự đề xuất:

1. Hoàn thiện các nhánh DELETE Apartment chưa được kiểm chứng: còn cư dân → 409;
   có lịch sử → chuyển `INACTIVE`; FK restrict → 409.
2. Kiểm thử Resident: tạo, danh sách, chi tiết, cập nhật, gán căn hộ và thiết lập chủ hộ.
3. Kiểm thử ResidentRecord và ResidenceRegistration.
4. Kiểm thử các trường hợp bảo mật 401/403 và phân quyền `ADMIN_ROOT`/`ADMIN`.
5. Bổ sung unit/integration test tự động; các kết quả gọi Swagger hiện tại là kiểm thử API
   thủ công, không thay thế test tự động.
6. Cập nhật README bằng kết quả thực tế sau mỗi nhóm kiểm thử tiếp theo.

**Kết luận tại ngày 11/12/2026:** Môi trường local đã kết nối được PostgreSQL, ứng dụng
đã khởi động và Swagger hoạt động. Đăng nhập/JWT cơ bản đã được kiểm chứng. Các API
Apartment Create/Read/Update và nhánh Delete vật lý đã được kiểm thử thủ công thành
công. Chưa được kết luận toàn bộ Dev 1, toàn bộ CRUD hoặc toàn bộ 3 nhánh xóa căn hộ
đã hoàn tất.

---

## 23. Nhật ký build và xác minh Flyway Dev 2 – cập nhật 11/12/2026

> Phần này bổ sung kết quả thực tế sau khi xử lý lỗi migration V5. Các mục lịch sử
> trước đó được giữ nguyên để bảo toàn tiến trình dự án. Kết quả chỉ phản ánh những
> lệnh và thao tác đã được chạy, không đồng nghĩa toàn bộ API nghiệp vụ đã được kiểm thử.

### 23.1. Sửa lỗi migration V5

- [x] Chạy `.\gradlew.bat clean test` trước đó phát hiện lỗi SQL tại migration V5:
  `SQL State: 42703`, PostgreSQL báo cột `bang_don_gia_id` được tham chiếu trong
  foreign key không tồn tại ở bảng đích `bang_don_gia`.
- [x] Đối chiếu schema SQL hiện có: khóa chính của bảng `bang_don_gia` là
  `don_gia_id`, không phải `bang_don_gia_id`.
- [x] Sửa foreign key trong `V5__create_receivable_payment.sql` để tham chiếu đúng:
  `REFERENCES bang_don_gia(don_gia_id)`.
- [x] Giữ nguyên tên cột phía bảng khoản phải thu (`bang_don_gia_id`); chỉ sửa tên
  cột được tham chiếu ở bảng `bang_don_gia`.
- [x] Không chỉnh sửa các migration V1–V4 và không xóa database.

### 23.2. Build và khởi động ứng dụng

- [x] Chạy `.\gradlew.bat clean build` sau khi sửa V5: **`BUILD SUCCESSFUL`**.
- [x] Chạy ứng dụng bằng `.\gradlew.bat bootRun`.
- [x] Swagger UI mở được tại local: `http://localhost:8080/swagger-ui/index.html`.
- [x] Xác nhận ứng dụng tiếp tục chạy dưới task `:bootRun`; đây là tiến trình server
  dài hạn nên Gradle không nhất thiết kết thúc bằng dòng `BUILD SUCCESSFUL` như task
  build. Các cảnh báo SpringDoc về endpoint API Docs/Swagger được bật mặc định không
  phải lỗi khởi động.
- [ ] Chưa ghi nhận được dòng log `Started ...Application` trong đoạn log đã chia sẻ;
  Swagger UI mở được là bằng chứng thực tế cho thấy server đang phản hồi HTTP.

### 23.3. Xác minh lịch sử Flyway trong PostgreSQL

Đã chạy truy vấn:

```sql
SELECT installed_rank, version, description, success
FROM flyway_schema_history
ORDER BY installed_rank;
```

Kết quả trên pgAdmin hiển thị 6 migration, tất cả đều có `success = true`:

| Version | Description | Success |
|---|---|---|
| V1 | `create admin user` | `true` |
| V2 | `create apartment resident` | `true` |
| V3 | `create resident records` | `true` |
| V4 | `create fee and collection period` | `true` |
| V5 | `create receivable payment` | `true` |
| V6 | `create contribution receipt` | `true` |

**Ghi chú trạng thái:**

- [x] Flyway đã ghi nhận thành công V1–V6 trên database đang được kiểm tra.
- [x] Migration V5 đã được áp dụng thành công sau khi sửa foreign key.
- [x] Migration V6 cũng đã được áp dụng thành công.
- [ ] Chưa kiểm tra danh sách bảng thực tế bằng `information_schema.tables` trong
  phiên làm việc này.
- [ ] Chưa kiểm thử các API khoản phải thu, giao dịch thanh toán, lịch sử điều chỉnh
  thanh toán và phiếu thu đóng góp trên Swagger.

### 23.4. Trạng thái sau phiên làm việc

| Hạng mục | Kết quả |
|---|---|
| Sửa lỗi SQL foreign key V5 | Hoàn thành |
| `gradlew.bat clean build` | `BUILD SUCCESSFUL` |
| Flyway V1–V6 | 6/6 migration có `success = true` |
| Khởi động backend | Swagger UI truy cập được |
| Kiểm tra danh sách bảng sau migration | Chưa thực hiện |
| Kiểm thử API nghiệp vụ Dev 2 | Chưa thực hiện trong phiên này |

**Điểm dừng công việc ngày 11/12/2026:** Tạm dừng sau khi xác nhận build thành công,
Swagger UI hoạt động và Flyway V1–V6 đều được ghi nhận thành công. Khi tiếp tục,
kiểm tra danh sách bảng thực tế trong PostgreSQL trước, sau đó mới bắt đầu kiểm thử
API nghiệp vụ Dev 2. Không xem việc migration thành công là bằng chứng các API đã
hoàn thiện hoặc đã được kiểm thử.

---

## 24. Nhật ký cập nhật Contribution và Statistics – Dev 2 (11/12/2026)

> Phần này bổ sung theo `README_DEV2_UPDATE_2026-12-11.md`. Chỉ ghi nhận thay đổi
> source thuộc Dev 2; không viết lại các nhật ký trước đó và không xem các thay đổi
> này là bằng chứng migration V6 đã tương thích hoàn toàn với Entity.

### 24.1. Phạm vi thực hiện

Tiếp tục từ mục 10.6 của `README_DEV2_PROGRESS_CURRENT`, tập trung vào:
- Kiểm tra và cập nhật `Contribution.java`.
- Chuẩn hóa trạng thái đóng góp.
- Bắt buộc xác định Admin ghi nhận đóng góp.
- Điều chỉnh truy vấn thống kê.
- Thay test scaffold bằng các unit test nghiệp vụ.

Theo báo cáo Dev 2, không sửa migration V1–V7 và không thay đổi module Dev 1.

### 24.2. Thay đổi source đã thực hiện

**1. Trạng thái Contribution**

- [x] Thêm enum `ContributionStatus` gồm `CONFIRMED` và `VOIDED`, theo CHECK
  constraint trạng thái được báo cáo trong migration V6.
- [x] Ánh xạ `Contribution.status` vào cột `trang_thai` với `NOT NULL`.
- [x] Đặt trạng thái mặc định của đóng góp mới là `CONFIRMED` tại Entity và khi
  tạo qua Service.

**2. Admin ghi nhận đóng góp**

- [x] Chuyển quan hệ `Contribution.recordedBy` thành bắt buộc
  (`optional = false`, `nullable = false`), tương ứng với `admin_id NOT NULL`
  trong V6.
- [x] Loại bỏ cách bắt `BusinessException` rồi bỏ qua lỗi.
- [x] Service lấy `CurrentUser.adminId()` và yêu cầu Admin phải tồn tại.
- [x] Nếu không có Admin đăng nhập hoặc không tìm thấy Admin, giao dịch phải dừng
  và không lưu Contribution.

**3. Thống kê đóng góp**

- [x] Điều chỉnh `ContributionRepository.statisticsByApartment()` chỉ tổng hợp
  các bản ghi có trạng thái `CONFIRMED`.
- [x] Bản ghi `VOIDED` không được cộng vào tổng tiền hoặc số hộ tham gia thống kê.

### 24.3. Unit test đã bổ sung

Test scaffold chỉ kiểm tra khởi tạo Service được thay bằng ba test nghiệp vụ:

1. Tạo đóng góp hợp lệ: kiểm tra bản ghi được lưu với trạng thái `CONFIRMED` và
   đúng Admin hiện tại.
2. Không tìm thấy Admin: kiểm tra Service ném `NotFoundException` và không lưu dữ liệu.
3. Không có Admin đăng nhập: kiểm tra lỗi xác thực không bị nuốt và không lưu dữ liệu.

**Trạng thái chạy test:** Đã thử lệnh:

```bash
bash gradlew test --tests 'com.bluemoon.contribution.ContributionServiceTest'
```

Lệnh không chạy được vì Gradle Wrapper cần tải Gradle 9.9.3 từ `services.gradle.org`,
nhưng môi trường thực hiện không phân giải được DNS/Internet (`UnknownHostException`).

Do đó:

- [ ] Chưa xác nhận compile thành công cho thay đổi Contribution.
- [ ] Chưa xác nhận `ContributionServiceTest` chạy pass.
- [ ] Không có kết quả `BUILD SUCCESSFUL` cho lần kiểm tra này.
- [ ] Cần chạy lại trên máy phát triển có Gradle distribution và dependency cache.

### 24.4. Các điểm chưa tương thích giữa Entity Contribution và migration V6

Báo cáo Dev 2 xác định các khác biệt sau; giữ nguyên để hai Developer xem xét và
thống nhất ERD/API Contract. Không tự ý sửa migration trong phạm vi cập nhật này.

| Thành phần | Migration V6 | Entity hiện tại |
|---|---|---|
| Khóa/kỳ liên kết | `dot_dong_gop_id` | `ky_thu_id` |
| Loại khoản thu | Không có `loai_khoan_thu_id` | Entity đang ánh xạ trường này |
| Số tiền | `so_tien_dong_gop` | `so_tien_thuc_nhan` |
| Ngày đóng góp | `ngay_dong_gop TIMESTAMP` | `LocalDate` |
| Chiến dịch đóng góp | Có bảng `dot_dong_gop_tu_nguyen` | Chưa có Entity/Repository/Service quản lý chiến dịch riêng |

**Kết luận:** Các thay đổi lần này mới xử lý trạng thái, Admin ghi nhận và điều kiện
thống kê trong mô hình Java hiện tại. Chưa thể kết luận Entity Contribution đã tích
hợp được với schema V6. Việc migration V6 đã được Flyway ghi nhận thành công ở mục
23.3 chỉ xác nhận migration chạy thành công trên database được kiểm tra, không chứng
minh mapping Entity–database tương thích khi chạy API Contribution.

### 24.5. Danh sách file Dev 2 đã thay đổi

- `src/main/java/com/bluemoon/contribution/entity/Contribution.java`
- `src/main/java/com/bluemoon/contribution/entity/ContributionStatus.java` (mới)
- `src/main/java/com/bluemoon/contribution/service/ContributionService.java`
- `src/main/java/com/bluemoon/contribution/repository/ContributionRepository.java`
- `src/test/java/com/bluemoon/contribution/ContributionServiceTest.java`

### 24.6. Việc cần làm tiếp theo

1. Chạy lại compile và `ContributionServiceTest` trên máy có Gradle distribution và
   dependency cache; ghi nhận chính xác kết quả thực tế.
2. Hai Developer thống nhất mô hình đóng góp: dùng `FeePeriod + FeeType` hay dùng
   bảng campaign riêng.
3. Sau khi ERD được duyệt, đồng bộ Entity và schema bằng migration mới nếu V6 đã
   được chia sẻ/áp dụng; không sửa lịch sử migration đã chạy tùy tiện.
4. Bổ sung integration test PostgreSQL cho truy vấn thống kê, xác nhận `VOIDED`
   không được tính vào tổng tiền và số hộ tham gia.
5. Tiếp tục đối chiếu Receipt với Payment, Contribution và schema V6.

**Điểm cần ưu tiên khi tiếp tục Dev 2:** Chốt mô hình dữ liệu Contribution với Dev 1
trước khi mở rộng API hoặc sửa migration. Sau đó xác minh mapping bằng integration
test trên PostgreSQL; không đánh dấu Contribution hoàn tất chỉ dựa trên việc source
đã được chỉnh sửa.

