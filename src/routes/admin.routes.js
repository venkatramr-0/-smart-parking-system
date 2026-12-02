
const express = require("express");
const router = express.Router();

const adminController = require("../controllers/admin.controller");

const {
    requireAuth,
    requireRole
} = require("../middleware/auth.middleware");

// Dashboard statistics
router.get(
    "/stats",
    requireAuth,
    requireRole("admin"),
    adminController.getDashboardStats
);

// View parking lots
router.get(
    "/parking-lots",
    requireAuth,
    requireRole("admin"),
    adminController.getAllParkingLots
);

// Add parking lot
router.post(
    "/parking-lots",
    requireAuth,
    requireRole("admin"),
    adminController.addParkingLot
);

router.patch("/parking-lots/:lotId/status", requireAuth, requireRole("admin"), adminController.updateParkingLotStatus);

// View slots belonging to a parking lot
router.get(
    "/parking-lots/:lotId/slots",
    requireAuth,
    requireRole("admin"),
    adminController.getParkingSlots
);

// Add a parking slot
router.post(
    "/parking-lots/:lotId/slots",
    requireAuth,
    requireRole("admin"),
    adminController.addParkingSlot
);

// Edit or activate/deactivate a slot
router.patch(
    "/slots/:slotId",
    requireAuth,
    requireRole("admin"),
    adminController.updateParkingSlot
);

// VIEW ALL USERS
router.get(
    "/users",
    requireAuth,
    requireRole("admin"),
    adminController.getAllUsers
);

// ACTIVATE / DEACTIVATE USER
router.patch(
    "/users/:userId/status",
    requireAuth,
    requireRole("admin"),
    adminController.updateUserStatus
);

// VIEW ALL BOOKINGS
router.get(
    "/bookings",
    requireAuth,
    requireRole("admin"),
    adminController.getAllBookings
);

module.exports = router;
