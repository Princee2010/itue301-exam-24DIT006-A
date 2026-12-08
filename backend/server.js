require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const requestLogger = require("./middleware/requestLogger");
const { notFound, errorHandler } =
  require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");

require("./listeners/reminderListener");

const app = express();

// Global middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

// 404 handler must be after all routes
app.use(notFound);

// Global error handler must be last
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`MediSlot server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();