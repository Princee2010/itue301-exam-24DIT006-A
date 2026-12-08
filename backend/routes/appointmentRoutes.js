const express = require("express");
const router = express.Router();

const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");

const {
  bookAppointment,
  getAvailableSlots,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus
} = require("../controllers/appointmentController");

router.get("/availability", getAvailableSlots);

// Patient books an appointment
router.post(
  "/",
  authGuard,
  authorize("patient"),
  validateAppointment,
  bookAppointment
);

// Patient views own appointments
router.get(
  "/my",
  authGuard,
  authorize("patient"),
  getMyAppointments
);

// Patient cancels own appointment
router.patch(
  "/:id/cancel",
  authGuard,
  authorize("patient"),
  cancelAppointment
);

// Doctor changes appointment status
router.patch(
  "/:id/status",
  authGuard,
  authorize("doctor"),
  updateAppointmentStatus
);

module.exports = router;