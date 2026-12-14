
-- V11: LINK PARKING CHARGES WITH PAYMENT TRANSACTIONS

-- Cho phép giao dịch không thuộc khoản phải thu thông thường.
ALTER TABLE giao_dich_thanh_toan
    ALTER COLUMN khoan_phai_thu_id DROP NOT NULL;

-- Liên kết trực tiếp với phí gửi xe.
ALTER TABLE giao_dich_thanh_toan
    ADD COLUMN parking_charge_id BIGINT;

ALTER TABLE giao_dich_thanh_toan
    ADD CONSTRAINT fk_payment_parking_charge
    FOREIGN KEY (parking_charge_id)
    REFERENCES phi_gui_xe(phi_gui_xe_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT;

-- Mỗi giao dịch chỉ thuộc đúng một loại khoản thu.
ALTER TABLE giao_dich_thanh_toan
    ADD CONSTRAINT chk_payment_exactly_one_source
    CHECK (
        (khoan_phai_thu_id IS NOT NULL
            AND parking_charge_id IS NULL)
        OR
        (khoan_phai_thu_id IS NULL
            AND parking_charge_id IS NOT NULL)
    );

CREATE INDEX idx_payment_parking_charge
    ON giao_dich_thanh_toan(parking_charge_id);
