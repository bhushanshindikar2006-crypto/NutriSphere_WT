-- V23: Align MySQL hotel order status enums with Java OrderStatus (add DELIVERED) and widen refresh_token column.

ALTER TABLE hotel_orders
    MODIFY COLUMN status ENUM('PENDING','CONFIRMED','PREPARING','READY','DELIVERED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING';

ALTER TABLE order_status_history
    MODIFY COLUMN status ENUM('PENDING','CONFIRMED','PREPARING','READY','DELIVERED','COMPLETED','CANCELLED') NOT NULL;

ALTER TABLE users
    MODIFY COLUMN refresh_token VARCHAR(512) NULL;
