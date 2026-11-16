
USE smart_parking_db;

-- 1. USERS TABLE
CREATE TABLE users (
    user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('driver', 'operator', 'admin') DEFAULT 'driver',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- 2. PARKING LOTS TABLE
CREATE TABLE parking_lots (
    lot_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    description TEXT,
    hourly_rate DECIMAL(10,2) NOT NULL,
    operator_id BIGINT UNSIGNED NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (operator_id)
    REFERENCES users(user_id)
    ON DELETE SET NULL
) ENGINE=InnoDB;


-- 3. PARKING SLOTS TABLE
CREATE TABLE parking_slots (
    slot_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    lot_id BIGINT UNSIGNED NOT NULL,
    slot_number VARCHAR(20) NOT NULL,
    slot_type ENUM('car', 'bike', 'ev') DEFAULT 'car',
    is_active BOOLEAN DEFAULT TRUE,

    UNIQUE (lot_id, slot_number),

    FOREIGN KEY (lot_id)
    REFERENCES parking_lots(lot_id)
    ON DELETE CASCADE
) ENGINE=InnoDB;


-- 4. BOOKINGS TABLE
CREATE TABLE bookings (
    booking_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    driver_id BIGINT UNSIGNED NOT NULL,
    slot_id BIGINT UNSIGNED NOT NULL,
    vehicle_number VARCHAR(20) NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM(
        'confirmed',
        'cancelled',
        'completed',
        'no_show'
    ) DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (end_time > start_time),

    FOREIGN KEY (driver_id)
    REFERENCES users(user_id),

    FOREIGN KEY (slot_id)
    REFERENCES parking_slots(slot_id),

    INDEX idx_slot_booking (slot_id, status, start_time, end_time)
) ENGINE=InnoDB;
