require("dotenv").config();

const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");

const doctors = [
  {
    name: "Dr. Rahul Sharma",
    specialization: "Cardiologist",
    consultationFee: 800,
    isAvailable: true
  },
  {
    name: "Dr. Neha Patel",
    specialization: "Dermatologist",
    consultationFee: 600,
    isAvailable: true
  },
  {
    name: "Dr. Amit Shah",
    specialization: "Neurologist",
    consultationFee: 1000,
    isAvailable: false
  }
];

async function seedDoctors() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const doctor of doctors) {
      await Doctor.updateOne(
        { name: doctor.name },
        { $set: doctor },
        { upsert: true, runValidators: true }
      );
    }

    console.log("Three doctors seeded successfully");
  } catch (error) {
    console.error("Seed error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedDoctors();