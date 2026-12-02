
const db = require("../config/db");

function parseDateTime(value) {
    if (typeof value !== "string") return null;

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);

    if (!match) return null;

    const [, y, m, d, h, min] = match;
    const year = Number(y);
    const month = Number(m);
    const day = Number(d);
    const hour = Number(h);
    const minute = Number(min);

    const date = new Date(year, month - 1, day, hour, minute);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day ||
        date.getHours() !== hour ||
        date.getMinutes() !== minute
    ) {
        return null;
    }

    return {
        date,
        sql: `${y}-${m}-${d} ${h}:${min}:00`
    };
}


exports.createBooking = async (req, res, next) => {
    let connection;
    let transactionStarted = false;

    try {
        const { slot_id, vehicle_number, start_time, end_time } = req.body;

        const slotId = Number(slot_id);

        if (!Number.isSafeInteger(slotId) || slotId <= 0) {
            return res.status(400).json({
                message: "Invalid parking slot."
            });
        }

        const vehicle = typeof vehicle_number === "string"
            ? vehicle_number.trim().toUpperCase()
            : "";

        if (!/^[A-Z0-9 -]{5,20}$/.test(vehicle)) {
            return res.status(400).json({
                message: "Enter a valid vehicle number."
            });
        }

        const start = parseDateTime(start_time);
        const end = parseDateTime(end_time);

        if (!start || !end || end.date <= start.date) {
            return res.status(400).json({
                message: "Invalid booking date or time."
            });
        }

        if (start.date <= new Date()) {
            return res.status(400).json({
                message: "Booking must be in the future."
            });
        }

        const durationMinutes =
            (end.date.getTime() - start.date.getTime()) / 60000;

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // Lock the parking slot during booking
        const [slots] = await connection.execute(
            `SELECT
                s.slot_id,
                s.is_active AS slot_active,
                p.is_active AS lot_active,
                p.hourly_rate
             FROM parking_slots s
             JOIN parking_lots p ON s.lot_id = p.lot_id
             WHERE s.slot_id = ?
             FOR UPDATE`,
            [slotId]
        );

        if (
            slots.length === 0 ||
            !slots[0].slot_active ||
            !slots[0].lot_active
        ) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                message: "Parking slot is unavailable."
            });
        }

        // Check overlapping confirmed bookings
        const [conflicts] = await connection.execute(
            `SELECT booking_id
             FROM bookings
             WHERE slot_id = ?
             AND status = 'confirmed'
             AND start_time < ?
             AND end_time > ?
             LIMIT 1
             FOR UPDATE`,
            [slotId, end.sql, start.sql]
        );

        if (conflicts.length > 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(409).json({
                message: "This slot is already booked for the selected time."
            });
        }

        // Charge for each started hour
        const chargedHours = Math.ceil(durationMinutes / 60);

        const totalAmount = (
            chargedHours * Number(slots[0].hourly_rate)
        ).toFixed(2);

        // Save booking
        const [result] = await connection.execute(
            `INSERT INTO bookings
            (driver_id, slot_id, vehicle_number,
             start_time, end_time, total_amount)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.session.user.user_id,
                slotId,
                vehicle,
                start.sql,
                end.sql,
                totalAmount
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(201).json({
            message: "Parking booked successfully!",
            booking_id: result.insertId,
            total_amount: totalAmount,
            charged_hours: chargedHours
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

// GET BOOKINGS OF LOGGED-IN DRIVER
exports.getMyBookings = async (req, res, next) => {
    try {
        const [bookings] = await db.execute(
            `SELECT
                b.booking_id,
                b.vehicle_number,
                DATE_FORMAT(b.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
                DATE_FORMAT(b.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
                b.total_amount,
                b.status,
                s.slot_number,
                s.slot_type,
                p.name AS parking_lot
             FROM bookings b
             JOIN parking_slots s ON b.slot_id = s.slot_id
             JOIN parking_lots p ON s.lot_id = p.lot_id
             WHERE b.driver_id = ?
             ORDER BY b.created_at DESC`,
            [req.session.user.user_id]
        );

        res.json(bookings);

    } catch (error) {
        next(error);
    }
};


// CANCEL BOOKING
exports.cancelBooking = async (req, res, next) => {
    try {
        const bookingId = Number(req.params.bookingId);

        if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
            return res.status(400).json({
                message: "Invalid booking ID."
            });
        }

        const [result] = await db.execute(
            `UPDATE bookings
             SET status = 'cancelled'
             WHERE booking_id = ?
             AND driver_id = ?
             AND status = 'confirmed'
             AND start_time > NOW()`,
            [bookingId, req.session.user.user_id]
        );

        if (result.affectedRows === 0) {
            const [existing] = await db.execute(
                `SELECT booking_id, status, start_time
                 FROM bookings
                 WHERE booking_id = ?
                 AND driver_id = ?`,
                [bookingId, req.session.user.user_id]
            );

            if (existing.length === 0) {
                return res.status(404).json({
                    message: "Booking not found."
                });
            }

            return res.status(409).json({
                message: "Booking cannot be cancelled. It may already be cancelled or its start time may have passed."
            });
        }

        res.json({
            message: "Booking cancelled successfully."
        });

    } catch (error) {
        next(error);
    }
};
