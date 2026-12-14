-- =========================================================
-- V7: BO SUNG SNAPSHOT CHO KHOAN PHAI THU
-- Dev 2
-- Luu cach tinh va tinh bat buoc tai thoi diem lap khoan phai thu.
-- KHONG sua V5/V6 vi cac migration nay da duoc dung chung.
-- Database: PostgreSQL
-- =========================================================

-- 1. Them cot snapshot. cach_tinh_snapshot duoc phep NULL vi
--    loai_khoan_thu.cach_tinh trong V4 cung co the NULL.
ALTER TABLE khoan_phai_thu
    ADD COLUMN cach_tinh_snapshot VARCHAR(100);

-- Tam thoi co DEFAULT de dam bao cac dong cu khong bi NULL trong qua trinh backfill.
ALTER TABLE khoan_phai_thu
    ADD COLUMN bat_buoc_snapshot BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. Backfill du lieu da ton tai tu loai khoan thu hien tai.
--    LUU Y: day la gia tri suy ra tu FeeType hien tai, KHONG the dam bao
--    phan anh chinh xac gia tri lich su tai ngay tao khoan phai thu.
UPDATE khoan_phai_thu kp
SET
    cach_tinh_snapshot = lkt.cach_tinh,
    bat_buoc_snapshot = lkt.bat_buoc
FROM loai_khoan_thu lkt
WHERE kp.loai_khoan_thu_id = lkt.loai_khoan_thu_id;

-- 3. Bo DEFAULT tam thoi. Tu nay Java Service phai truyen gia tri snapshot
--    khi tao Receivable moi; NOT NULL giup phat hien truong hop bo sot.
ALTER TABLE khoan_phai_thu
    ALTER COLUMN bat_buoc_snapshot DROP DEFAULT;

-- 4. Index khong can thiet cho hai cot snapshot; khong tao index de tranh ton tai chi phi.
