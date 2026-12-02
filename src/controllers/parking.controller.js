
const db = require("../config/db");

exports.getParkingLots = async (req, res, next) => {
    try {
        const [lots] = await db.query(`
            SELECT
                p.lot_id,
                p.name,
                p.address,
                p.city,
                p.description,
                p.hourly_rate,
                COUNT(s.slot_id) AS total_slots
            FROM parking_lots p
            LEFT JOIN parking_slots s
                ON p.lot_id = s.lot_id
                AND s.is_active = TRUE
            WHERE p.is_active = TRUE
            GROUP BY
                p.lot_id,
                p.name,
                p.address,
                p.city,
                p.description,
                p.hourly_rate
            ORDER BY p.lot_id DESC
            
        `);

        res.json(lots);

    } catch (error) {
        next(error);
    }
};

exports.getAvailability = async (req, res, next) => {
    try {
        const lotId = Number(req.params.lotId);
        const { start, end } = req.query;

        if (!Number.isInteger(lotId) || lotId <= 0) {
            return res.status(400).json({
                message: "Invalid parking lot."
            });
        }

        const convertTime = (value) => {
            if (typeof value !== "string") return null;

            const match = value.match(
                /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
            );

            if (!match) return null;

            const [, year, month, day, hour, minute] =
                match.map(Number);

            const date = new Date(
                year, month - 1, day, hour, minute
            );

            if (
                date.getFullYear() !== year ||
                date.getMonth() !== month - 1 ||
                date.getDate() !== day ||
                date.getHours() !== hour ||
                date.getMinutes() !== minute
            ) {
                return null;
            }

            return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
        };

        const startTime = convertTime(start);
        const endTime = convertTime(end);

        if (!startTime || !endTime || startTime >= endTime || new Date(start) <= new Date()) {
            return res.status(400).json({
                message: "Invalid booking date or time."
            });
        }

        const [lots] = await db.execute(
            "SELECT lot_id FROM parking_lots WHERE lot_id = ? AND is_active = TRUE",
            [lotId]
        );

        if (lots.length === 0) {
            return res.status(404).json({
                message: "Parking lot not found."
            });
        }

        const slotType = req.query.type;
        if (slotType && !["car", "bike", "ev"].includes(slotType)) {
            return res.status(400).json({ message: "Select a valid vehicle type." });
        }

        const [slots] = await db.execute(
            `SELECT
                s.slot_id,
                s.slot_number,
                s.slot_type,
                CASE WHEN EXISTS (
                    SELECT 1
                    FROM bookings b
                    WHERE b.slot_id = s.slot_id
                    AND b.status = 'confirmed'
                    AND b.start_time < ?
                    AND b.end_time > ?
                )
                THEN 0 ELSE 1 END AS is_available
             FROM parking_slots s
             WHERE s.lot_id = ?
             AND s.is_active = TRUE
             AND (? IS NULL OR s.slot_type = ?)
             ORDER BY s.slot_number`,
            [endTime, startTime, lotId, slotType || null, slotType || null]
        );

        res.json(slots);

    } catch (error) {
        next(error);
    }
};
