const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const mongoose = require("mongoose");
const appointmentEvents = require("../events/appointmentEvents");

// Generate unique appointment number
const generateAppointmentNo = () => {
  return "MS" + Date.now() +
    Math.floor(1000 + Math.random() * 9000);
};

// Book appointment
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;

    // Check doctor
    const doctor = await Doctor.findById(doctorId);

    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Doctor does not exist or is not available"
      });
    }

    // Store date at UTC midnight
    const appointmentDate = new Date(date);
    appointmentDate.setUTCHours(0, 0, 0, 0);

    // Check if slot already booked
    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: "cancelled" }
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: "This doctor and time slot are already booked"
      });
    }

    // Calculate fee on server
    const fee = Math.round(
      visitType === "video"
        ? doctor.consultationFee * 0.8
        : doctor.consultationFee
    );

    // Create appointment
    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      slotKey: `${doctorId}:${appointmentDate.toISOString().slice(0, 10)}:${timeSlot}`,
      visitType,
      fee,
      status: "booked"
    });

    appointmentEvents.emit("appointment-booked", {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointmentDate,
      timeSlot
    });

    res.status(201).json({
      success: true,
      message: "Appointment booked successfully",
      appointment
    });

  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.slotKey) {
      return res.status(409).json({
        success: false,
        message: "This doctor and time slot are already booked"
      });
    }
    next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;
    const appointmentDate = new Date(date);

    if (
      !mongoose.isValidObjectId(doctorId) ||
      !date ||
      Number.isNaN(appointmentDate.getTime()) ||
      appointmentDate.toISOString().slice(0, 10) !== date
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid doctor and appointment date are required"
      });
    }

    const appointments = await Appointment.find({
      doctorId,
      date: appointmentDate,
      status: { $ne: "cancelled" }
    }).select("timeSlot -_id");

    res.status(200).json({
      success: true,
      bookedSlots: appointments.map((appointment) => appointment.timeSlot)
    });
  } catch (error) {
    next(error);
  }
};

// Get patient's appointments
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({
      patientId: req.user.id
    })
      .populate("doctorId", "name specialization")
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      appointments
    });
  } catch (error) {
    next(error);
  }
};

// Cancel own appointment
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot cancel another patient's appointment"
      });
    }

    if (appointment.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: "Only booked appointments can be cancelled"
      });
    }

    appointment.status = "cancelled";
    appointment.slotKey = undefined;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: "Appointment cancelled",
      appointment
    });
  } catch (error) {
    next(error);
  }
};

// Doctor updates appointment status
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    const nextStatus = {
      booked: "checked-in",
      "checked-in": "in-consultation",
      "in-consultation": "completed"
    };

    if (req.body.status !== nextStatus[appointment.status]) {
      return res.status(400).json({
        success: false,
        message: "Invalid status transition"
      });
    }

    appointment.status = req.body.status;
    await appointment.save();

    res.status(200).json({
      success: true,
      message: "Appointment status updated",
      appointment
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getAvailableSlots,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus
};