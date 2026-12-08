const Doctor = require("../models/Doctor");
const NodeCache = require("node-cache");

const doctorsCache = new NodeCache({ stdTTL: 60 });
const doctorsCacheKey = "doctors:all";

// Get all doctors
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorsCache.get(doctorsCacheKey);

    if (cachedDoctors !== undefined) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors
      });
    }

    const doctors = await Doctor.find();
    doctorsCache.set(doctorsCacheKey, doctors);

    res.set("X-Cache", "MISS");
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
    doctorsCache.del(doctorsCacheKey);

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