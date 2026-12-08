const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
};

const errorHandler = (err, req, res, next) => {
  console.error(err.message);

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map(
      (item) => item.message
    );

    return res.status(400).json({
      success: false,
      message: messages.join(", ")
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate value already exists"
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid ID or data format"
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

module.exports = { notFound, errorHandler };