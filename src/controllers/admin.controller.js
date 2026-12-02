
const db = require("../config/db");

// ADMIN DASHBOARD STATISTICS
exports.getDashboardStats = async (req, res, next) => {
    try {
        const [[stats]] = await db.query(`
            SELECT
                (SELECT COUNT(*) FROM users WHERE is_active = TRUE) AS total_users,
                (SELECT COUNT(*) FROM parking_lots WHERE is_active = TRUE) AS total_lots,
                (SELECT COUNT(*) FROM parking_slots WHERE is_active = TRUE) AS total_slots,
                (SELECT COUNT(*) FROM bookings) AS total_bookings,
                (SELECT COUNT(*) FROM bookings WHERE status = 'confirmed' AND end_time > NOW()) AS active_bookings,
                (SELECT COALESCE(SUM(total_amount), 0) FROM bookings WHERE status IN ('confirmed', 'completed')) AS gross_revenue
        `);
        res.json(stats);

    } catch (error) {
        next(error);
    }
};

exports.updateParkingLotStatus = async (req, res, next) => {
    try {
        const lotId = Number(req.params.lotId);
        const { is_active } = req.body;
        if (!Number.isSafeInteger(lotId) || lotId <= 0 || typeof is_active !== "boolean") {
            return res.status(400).json({ message: "Invalid parking lot or status." });
        }
        if (!is_active) {
            const [activeBookings] = await db.execute(`
                SELECT b.booking_id FROM bookings b
                JOIN parking_slots s ON s.slot_id = b.slot_id
                WHERE s.lot_id = ? AND b.status = 'confirmed' AND b.end_time > NOW()
                LIMIT 1`, [lotId]);
            if (activeBookings.length) {
                return res.status(409).json({ message: "This lot has an active or upcoming booking." });
            }
        }
        const [result] = await db.execute("UPDATE parking_lots SET is_active = ? WHERE lot_id = ?", [is_active, lotId]);
        if (!result.affectedRows) return res.status(404).json({ message: "Parking lot not found." });
        res.json({ message: `Parking lot ${is_active ? "activated" : "deactivated"}.` });
    } catch (error) { next(error); }
};


// VIEW ALL PARKING LOTS
exports.getAllParkingLots = async (req, res, next) => {
    try {
        const [lots] = await db.query(`
            SELECT
                p.lot_id,
                p.name,
                p.address,
                p.city,
                p.hourly_rate,
                p.is_active,
                COUNT(s.slot_id) AS total_slots
            FROM parking_lots p
            LEFT JOIN parking_slots s
                ON p.lot_id = s.lot_id
            GROUP BY p.lot_id
            ORDER BY p.lot_id DESC
        `);

        res.json(lots);

    } catch (error) {
        next(error);
    }
};


// ADD NEW PARKING LOT
exports.addParkingLot = async (req, res, next) => {
    try {
        const {
            name,
            address,
            city,
            description,
            hourly_rate
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof address !== "string" ||
            typeof city !== "string" ||
            !name.trim() ||
            !address.trim() ||
            !city.trim()
        ) {
            return res.status(400).json({
                message: "Name, address and city are required."
            });
        }

        const rate = Number(hourly_rate);

        if (!Number.isFinite(rate) || rate <= 0 || rate > 99999999.99) {
            return res.status(400).json({
                message: "Enter a valid hourly rate."
            });
        }

        const [result] = await db.execute(
            `INSERT INTO parking_lots
            (name, address, city, description, hourly_rate)
            VALUES (?, ?, ?, ?, ?)`,
            [
                name.trim(),
                address.trim(),
                city.trim(),
                typeof description === "string"
                    ? description.trim()
                    : null,
                rate
            ]
        );

        res.status(201).json({
            message: "Parking lot added successfully!",
            lot_id: result.insertId
        });

    } catch (error) {
        next(error);
    }
};

// GET PARKING SLOTS FOR A LOT
exports.getParkingSlots = async (req, res, next) => {
    try {
        const lotId = Number(req.params.lotId);

        if (!Number.isSafeInteger(lotId) || lotId <= 0) {
            return res.status(400).json({
                message: "Invalid parking lot ID."
            });
        }

        const [slots] = await db.execute(
            `SELECT
                slot_id,
                lot_id,
                slot_number,
                slot_type,
                is_active
             FROM parking_slots
             WHERE lot_id = ?
             ORDER BY slot_number`,
            [lotId]
        );

        res.json(slots);

    } catch (error) {
        next(error);
    }
};


// ADD NEW PARKING SLOT
exports.addParkingSlot = async (req, res, next) => {
    try {
        const lotId = Number(req.params.lotId);
        const { slot_number, slot_type } = req.body;

        if (!Number.isSafeInteger(lotId) || lotId <= 0) {
            return res.status(400).json({
                message: "Invalid parking lot ID."
            });
        }

        const slotNumber = typeof slot_number === "string"
            ? slot_number.trim().toUpperCase()
            : "";

        const validTypes = ["car", "bike", "ev"];

        if (!/^[A-Z0-9_-]{1,20}$/.test(slotNumber)) {
            return res.status(400).json({
                message: "Enter a valid slot number."
            });
        }

        if (!validTypes.includes(slot_type)) {
            return res.status(400).json({
                message: "Select a valid slot type."
            });
        }

        const [lots] = await db.execute(
            `SELECT lot_id
             FROM parking_lots
             WHERE lot_id = ? AND is_active = TRUE`,
            [lotId]
        );

        if (lots.length === 0) {
            return res.status(404).json({
                message: "Active parking lot not found."
            });
        }

        const [result] = await db.execute(
            `INSERT INTO parking_slots
             (lot_id, slot_number, slot_type)
             VALUES (?, ?, ?)`,
            [lotId, slotNumber, slot_type]
        );

        res.status(201).json({
            message: "Parking slot added successfully!",
            slot_id: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "This slot number already exists in this parking lot."
            });
        }

        next(error);
    }
};


// UPDATE PARKING SLOT
exports.updateParkingSlot = async (req, res, next) => {
    let connection;

    try {
        const slotId = Number(req.params.slotId);
        const { slot_number, slot_type, is_active } = req.body;

        if (!Number.isSafeInteger(slotId) || slotId <= 0) {
            return res.status(400).json({
                message: "Invalid slot ID."
            });
        }

        const validTypes = ["car", "bike", "ev"];
        const updates = [];
        const values = [];

        if (slot_number !== undefined) {
            const number = typeof slot_number === "string"
                ? slot_number.trim().toUpperCase()
                : "";

            if (!/^[A-Z0-9_-]{1,20}$/.test(number)) {
                return res.status(400).json({
                    message: "Invalid slot number."
                });
            }

            updates.push("slot_number = ?");
            values.push(number);
        }

        if (slot_type !== undefined) {
            if (!validTypes.includes(slot_type)) {
                return res.status(400).json({
                    message: "Invalid slot type."
                });
            }

            updates.push("slot_type = ?");
            values.push(slot_type);
        }

        if (is_active !== undefined) {
            if (typeof is_active !== "boolean") {
                return res.status(400).json({
                    message: "Invalid active status."
                });
            }

            updates.push("is_active = ?");
            values.push(is_active);
        }

        if (updates.length === 0) {
            return res.status(400).json({
                message: "No valid changes provided."
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [slots] = await connection.execute(
            `SELECT slot_id
             FROM parking_slots
             WHERE slot_id = ?
             FOR UPDATE`,
            [slotId]
        );

        if (slots.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Parking slot not found."
            });
        }

        if (is_active === false) {
            const [bookings] = await connection.execute(
                `SELECT booking_id
                 FROM bookings
                 WHERE slot_id = ?
                 AND status = 'confirmed'
                 AND end_time > NOW()
                 LIMIT 1`,
                [slotId]
            );

            if (bookings.length > 0) {
                await connection.rollback();

                return res.status(409).json({
                    message: "Cannot deactivate a slot with an active or upcoming booking."
                });
            }
        }

        values.push(slotId);

        await connection.execute(
            `UPDATE parking_slots
             SET ${updates.join(", ")}
             WHERE slot_id = ?`,
            values
        );

        await connection.commit();

        res.json({
            message: "Parking slot updated successfully!"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "That slot number already exists in this parking lot."
            });
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// VIEW ALL USERS
exports.getAllUsers = async (req, res, next) => {
    try {
        const [users] = await db.query(`
            SELECT
                user_id,
                full_name,
                email,
                phone,
                role,
                is_active,
                created_at
            FROM users
            ORDER BY user_id DESC
        `);

        res.json(users);

    } catch (error) {
        next(error);
    }
};


// ACTIVATE / DEACTIVATE USER
exports.updateUserStatus = async (req, res, next) => {
    let connection;
    let transactionStarted = false;

    try {
        const userId = Number(req.params.userId);
        const { is_active } = req.body;

        if (
            !Number.isSafeInteger(userId) ||
            userId <= 0 ||
            typeof is_active !== "boolean"
        ) {
            return res.status(400).json({
                message: "Invalid user ID or status."
            });
        }

        // Prevent admin from deactivating themselves
        if (
            userId === Number(req.session.user.user_id) &&
            is_active === false
        ) {
            return res.status(409).json({
                message: "You cannot deactivate your own account."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        const [users] = await connection.execute(
            `SELECT user_id, role, is_active
             FROM users
             WHERE user_id = ?
             FOR UPDATE`,
            [userId]
        );

        if (users.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: "User not found."
            });
        }

        // Protect the last active admin
        if (
            users[0].role === "admin" &&
            is_active === false
        ) {
            const [[count]] = await connection.execute(
                `SELECT COUNT(*) AS total
                 FROM users
                 WHERE role = 'admin'
                 AND is_active = TRUE`
            );

            if (Number(count.total) <= 1) {
                await connection.rollback();
                transactionStarted = false;

                return res.status(409).json({
                    message: "At least one active admin must remain."
                });
            }
        }

        await connection.execute(
            `UPDATE users
             SET is_active = ?
             WHERE user_id = ?`,
            [is_active, userId]
        );

        await connection.commit();
        transactionStarted = false;

        res.json({
            message: is_active
                ? "User activated successfully."
                : "User deactivated successfully."
        });

    } catch (error) {

        if (connection && transactionStarted) {
            await connection.rollback();
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// VIEW ALL BOOKINGS
exports.getAllBookings = async (req, res, next) => {
    try {
        const [bookings] = await db.query(`
            SELECT
                b.booking_id,
                u.full_name AS driver_name,
                u.email AS driver_email,
                b.vehicle_number,
                p.name AS parking_lot,
                s.slot_number,
                DATE_FORMAT(
                    b.start_time, '%Y-%m-%d %H:%i:%s'
                ) AS start_time,
                DATE_FORMAT(
                    b.end_time, '%Y-%m-%d %H:%i:%s'
                ) AS end_time,
                b.total_amount,
                b.status
            FROM bookings b
            JOIN users u ON b.driver_id = u.user_id
            JOIN parking_slots s ON b.slot_id = s.slot_id
            JOIN parking_lots p ON s.lot_id = p.lot_id
            ORDER BY b.created_at DESC
        `);

        res.json(bookings);

    } catch (error) {
        next(error);
    }
};
