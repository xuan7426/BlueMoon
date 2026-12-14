# BlueMoon -- Hướng dẫn khởi động dự án trên Windows 11

> Tài liệu dành cho môi trường phát triển local. Làm theo hướng dẫn này
> mỗi khi mở project trên máy tính.
>
> **Thư mục repository mẫu:**
> `D:\01. Tai lieu Game\KTPM_project\BlueMoon`\
> Nếu repository nằm ở vị trí khác, thay đường dẫn trong các lệnh
> PowerShell cho phù hợp.

## 1. Công nghệ và cổng chạy

  Thành phần        Phiên bản / cấu hình
  ----------------- -----------------------------------------------
  Java              JDK 17
  Gradle            Gradle Wrapper 9.9.3
  Spring Boot       4.2.0
  PostgreSQL        17.12
  Database          `bluemoon`
  PostgreSQL user   `postgres`
  PostgreSQL port   `5432`
  Backend           `http://localhost:8080`
  Frontend          `http://localhost:5173`
  Swagger UI        `http://localhost:8080/swagger-ui/index.html`

Frontend sử dụng Vite. Cấu hình `vite.config.js` chuyển tiếp request có
prefix `/api` đến `http://localhost:8080`.

------------------------------------------------------------------------

## 2. Việc cần làm mỗi lần mở project

Cần mở **3 cửa sổ PowerShell riêng biệt**: một cho PostgreSQL (chỉ cần
khởi động service), một cho Backend và một cho Frontend.

### Terminal 1 -- Khởi động PostgreSQL

Mở PowerShell. Nếu service chưa chạy, thực hiện:

``` powershell
Start-Service postgresql-x64-17
```

Kiểm tra trạng thái:

``` powershell
Get-Service postgresql-x64-17
```

Kết quả mong đợi: `Status` là `Running`.

Nếu PowerShell báo không đủ quyền khi khởi động service, mở PowerShell
bằng **Run as Administrator** rồi chạy lại.

> PostgreSQL phải chạy trước Backend. Không cần mở giao diện `psql` mỗi
> lần khởi động ứng dụng.

### Terminal 2 -- Thiết lập và chạy Backend

Mở một PowerShell mới, sau đó chạy lần lượt:

``` powershell
cd "D:\01. Tai lieu Game\KTPM_project\BlueMoon\backend\demo"
```

Thiết lập JDK 17 cho phiên terminal hiện tại:

``` powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

Kiểm tra Java:

``` powershell
java -version
```

Thiết lập cấu hình kết nối PostgreSQL và profile:

``` powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/bluemoon"
$env:DB_USERNAME = "postgres"
$env:SPRING_PROFILES_ACTIVE = "dev"
```

Nhập mật khẩu PostgreSQL khi được hỏi. Mật khẩu chỉ được giữ trong biến
môi trường của cửa sổ PowerShell hiện tại:

``` powershell
$env:DB_PASSWORD = Read-Host "Nhap mat khau PostgreSQL"
```

Thiết lập JWT secret cho môi trường local. Lệnh sau tạo secret ngẫu
nhiên mới cho phiên chạy hiện tại, không ghi secret vào source code:

``` powershell
$bytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

Kiểm tra Gradle Wrapper:

``` powershell
.\gradlew.bat --version
```

Khởi chạy Backend:

``` powershell
.\gradlew.bat bootRun
```

Giữ cửa sổ này mở. Khi Spring Boot khởi động thành công, Backend lắng
nghe tại `http://localhost:8080`.

**Không cần chạy `clean build` mỗi lần mở project.** `bootRun` phù hợp
cho việc khởi động môi trường phát triển hằng ngày. Khi cần kiểm tra
toàn bộ build và test, chạy riêng:

``` powershell
.\gradlew.bat clean build
```

#### Lưu ý về JWT secret

-   `JWT_SECRET` là biến bắt buộc theo cấu hình Backend.
-   Secret được tạo lại mỗi lần làm theo hướng dẫn này. Token JWT của
    phiên chạy trước có thể không còn hợp lệ sau khi Backend khởi động
    lại; hãy đăng nhập lại trên Frontend.
-   Không đưa secret thật, mật khẩu PostgreSQL hoặc access token vào
    README, Git hoặc ảnh chụp log.
-   Không dùng secret sinh theo cách này cho production.

### Terminal 3 -- Cài dependencies và chạy Frontend

Mở một PowerShell mới:

``` powershell
cd "D:\01. Tai lieu Game\KTPM_project\BlueMoon\frontend"
```

Kiểm tra Node.js và npm:

``` powershell
node -v
npm.cmd -v
```

Cài dependencies:

``` powershell
npm.cmd install
```

Chỉ cần cài lại khi mới clone project, xóa `node_modules`, hoặc
dependency trong `package.json`/lockfile thay đổi. Sau khi đã cài
dependencies, các lần khởi động tiếp theo có thể bỏ qua lệnh này.

Chạy Frontend:

``` powershell
npm.cmd run dev
```

Mở trình duyệt tại:

``` text
http://localhost:5173
```

> Dùng `npm.cmd` trong PowerShell để tránh lỗi Execution Policy khi
> PowerShell chặn file `npm.ps1`.

------------------------------------------------------------------------

## 3. Khởi tạo PostgreSQL lần đầu (chỉ làm nếu database chưa tồn tại)

Máy phát triển hiện đã có PostgreSQL 17.12, service `postgresql-x64-17`
và database `bluemoon`. Vì vậy, nếu vẫn sử dụng database hiện tại thì
**không tạo lại database**.

Nếu thiết lập trên một máy mới:

1.  Cài PostgreSQL 17 và ghi nhớ mật khẩu của user `postgres`.
2.  Khởi động service PostgreSQL.
3.  Mở PowerShell và đăng nhập vào database mặc định:

``` powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d postgres
```

4.  Kiểm tra database:

``` sql
\l
```

5.  Chỉ khi chưa có database `bluemoon`, tạo database:

``` sql
CREATE DATABASE bluemoon;
```

6.  Kết nối vào database vừa tạo và kiểm tra:

``` sql
\c bluemoon
SELECT current_database(), current_user, version();
```

7.  Thoát `psql`:

``` sql
\q
```

**Cảnh báo:** Không chạy `DROP DATABASE`, không xóa database để xử lý
lỗi khởi động thông thường. Không chạy lại migration SQL bằng tay.
Backend đã cấu hình Flyway để kiểm tra và áp dụng các migration còn
thiếu khi khởi động.

------------------------------------------------------------------------

## 4. Địa chỉ truy cập và kiểm tra

  Thành phần     Địa chỉ
  -------------- ---------------------------------------------
  Frontend       http://localhost:5173
  Backend        http://localhost:8080
  Swagger UI     http://localhost:8080/swagger-ui/index.html
  OpenAPI JSON   http://localhost:8080/v3/api-docs
  PostgreSQL     `localhost:5432`
  Database       `bluemoon`

Có thể kiểm tra Swagger UI sau khi Backend đã khởi động. Các API nghiệp
vụ được bảo vệ có thể yêu cầu đăng nhập và JWT; phản hồi
`401 Unauthorized` khi chưa xác thực không đồng nghĩa Backend không
chạy.

------------------------------------------------------------------------

## 5. Tắt project

-   Trong terminal Frontend: nhấn `Ctrl + C`.
-   Trong terminal Backend: nhấn `Ctrl + C`.
-   PostgreSQL có thể để service chạy nền. Nếu muốn dừng service:

``` powershell
Stop-Service postgresql-x64-17
```

Không cần dừng PostgreSQL sau mỗi lần tắt Frontend/Backend.

------------------------------------------------------------------------

## 6. Xử lý lỗi thường gặp

### 6.1. Không thể kết nối PostgreSQL

Kiểm tra service:

``` powershell
Get-Service postgresql-x64-17
```

Nếu chưa chạy:

``` powershell
Start-Service postgresql-x64-17
```

Kiểm tra đăng nhập trực tiếp:

``` powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d bluemoon
```

Nếu không đăng nhập được, kiểm tra lại mật khẩu, port, tên database và
PostgreSQL service.

### 6.2. Backend báo thiếu `DB_PASSWORD` hoặc `JWT_SECRET`

Các biến `$env:` chỉ tồn tại trong cửa sổ PowerShell đã khai báo chúng.
Hãy thực hiện lại toàn bộ phần thiết lập biến môi trường trong
**Terminal 2**, rồi chạy `bootRun` trong chính cửa sổ đó.

### 6.3. Lỗi `JAVA_HOME` hoặc sai phiên bản Java

Chạy lại:

``` powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
```

Đảm bảo Java 17 được sử dụng.

### 6.4. PowerShell chặn `npm`

Dùng:

``` powershell
npm.cmd install
npm.cmd run dev
```

Không cần thay đổi Execution Policy chỉ để chạy hai lệnh này.

### 6.5. Frontend không gọi được Backend

Kiểm tra:

1.  Backend đã chạy tại port `8080`.
2.  Frontend đã chạy tại port `5173`.
3.  `vite.config.js` có proxy `/api` trỏ tới `http://localhost:8080`.
4.  Request sử dụng đúng prefix `/api`.
5.  Nếu API trả `401`, kiểm tra trạng thái đăng nhập và JWT trước khi
    kết luận lỗi kết nối.

### 6.6. Port 8080 hoặc 5173 đang được sử dụng

Kiểm tra process đang chiếm port:

``` powershell
netstat -ano | findstr :8080
netstat -ano | findstr :5173
```

Nếu port đang được sử dụng bởi một phiên BlueMoon cũ, dừng phiên đó
trước khi khởi động lại. Không tùy tiện đổi port vì Frontend proxy và
cấu hình Backend cần khớp nhau.

### 6.7. Gradle build thất bại

Chạy:

``` powershell
.\gradlew.bat clean build --stacktrace
```

Đọc lỗi đầu tiên có ý nghĩa trong output. Không xóa migration, không tắt
test hoặc sửa schema chỉ để ép build thành công.

------------------------------------------------------------------------

## 7. Những điều không được làm khi khởi động

-   Không tạo lại database `bluemoon` nếu database hiện tại vẫn dùng
    được.
-   Không xóa dữ liệu PostgreSQL để xử lý lỗi thông thường.
-   Không tự chạy lại các file migration bằng tay; để Flyway quản lý.
-   Không commit mật khẩu PostgreSQL, `JWT_SECRET`, access token hoặc
    thông tin đăng nhập cá nhân.
-   Không chạy `npm install` lại ở mọi lần mở project nếu dependencies
    không thay đổi.
-   Không cần chạy `clean build` mỗi lần khởi động hằng ngày.

------------------------------------------------------------------------

## 8. Checklist nhanh

-   [ ] PostgreSQL service `postgresql-x64-17` đang `Running`.
-   [ ] Database `bluemoon` tồn tại.
-   [ ] Terminal Backend đã vào đúng `backend/demo`.
-   [ ] Java 17 đã được thiết lập.
-   [ ] Đã thiết lập `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
-   [ ] Đã thiết lập `SPRING_PROFILES_ACTIVE=dev` và `JWT_SECRET`.
-   [ ] Backend đã khởi động tại port `8080`.
-   [ ] Terminal Frontend đã vào đúng thư mục `frontend`.
-   [ ] Dependencies đã được cài (nếu cần).
-   [ ] Frontend đã khởi động tại port `5173`.
-   [ ] Swagger UI và trang Frontend truy cập được.

**Thứ tự chuẩn:** PostgreSQL → Backend → Frontend.
