
-- V8: Them truong CCCD cho tai khoan Admin.
-- De NULL tam thoi de co the cap nhat du lieu tai khoan cu.

ALTER TABLE tai_khoan_admin
ADD COLUMN so_cccd VARCHAR(12);

-- Dam bao CCCD neu duoc nhap phai gom dung 12 chu so.
ALTER TABLE tai_khoan_admin
ADD CONSTRAINT chk_tai_khoan_admin_cccd_format
CHECK (so_cccd IS NULL OR so_cccd ~ '^[0-9]{12}$');
