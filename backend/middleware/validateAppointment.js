const mongoose = require("mongoose");

const allowedSlots = [
  "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30"
];

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid doctor ID"
    });
  }

  const appointmentDate = new Date(date);

  if (!date || Number.isNaN(appointmentDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment date"
    });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  appointmentDate.setUTCHours(0, 0, 0, 0);

  if (appointmentDate < today) {
    return res.status(400).json({
      success: false,
      message: "Appointment date cannot be in the past"
    });
  }

  if (!allowedSlots.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: "Invalid time slot"
    });
  }

  if (!["in-person", "video"].includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: "Invalid visit type"
    });
  }

  next();
};

module.exports = validateAppointment;