const Doctor = require("../models/Doctor");

// Get all doctors
const getDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find();

    res.status(200).json({
      success: true,
      doctors
    });
  } catch (error) {
    next(error);
  }
};

// Toggle doctor availability
const toggleAvailability = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    res.status(200).json({
      success: true,
      message: "Availability updated",
      doctor
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDoctors, toggleAvailability };