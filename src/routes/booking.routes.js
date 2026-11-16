
const express = require("express");
const router = express.Router();

const bookingController = require("../controllers/booking.controller");

const {
    requireAuth,
    requireRole
} = require("../middleware/auth.middleware");

// Create booking
router.post(
    "/",
    requireAuth,
    requireRole("driver"),
    bookingController.createBooking
);

// View driver's bookings
router.get(
    "/my",
    requireAuth,
    requireRole("driver"),
    bookingController.getMyBookings
);

// Cancel booking
router.patch(
    "/:bookingId/cancel",
    requireAuth,
    requireRole("driver"),
    bookingController.cancelBooking
);

module.exports = router;
