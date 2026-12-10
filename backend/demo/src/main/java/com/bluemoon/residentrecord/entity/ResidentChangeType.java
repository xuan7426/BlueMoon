package com.bluemoon.residentrecord.entity;

public enum ResidentChangeType {
    //Tăng nhân khẩu (sinh, đăng ký mới...). Tạo liên kết cư trú.
    TANG_NHAN_KHAU,
    // Giảm nhân khẩu (qua đời, xóa đăng ký...). Kết thúc liên kết, cư dân ngừng quản lý.
    GIAM_NHAN_KHAU,
    // Chuyển đến căn hộ. Tạo liên kết cư trú.
    CHUYEN_DEN,
    // Chuyển đi khỏi căn hộ. Kết thúc liên kết, cư dân chuyển sang MOVED_OUT.
    CHUYEN_DI,
    // Ghi nhận thay đổi thông tin (chỉ lưu lịch sử, không tự sửa dữ liệu).
    THAY_DOI_THONG_TIN
}
