package com.bluemoon.resident.entity;

/*
ACIVE: đang được quản lý (có thể đang có hoặc chưa có căn hộ hiện tại).
MOVED_OUT: đã chuyển đi. INACTIVE: ngừng quản lý (xóa mềm / giảm nhân khẩu).
Trạng thái tạm trú/tạm vắng nằm ở hồ sơ residenceregistration, không ghi đè vào đây.
*/
public enum ResidentStatus {
    ACTIVE,
    MOVED_OUT,
    INACTIVE
}
