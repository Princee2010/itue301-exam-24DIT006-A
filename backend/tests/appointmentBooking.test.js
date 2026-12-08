const assert = require("node:assert/strict");
const test = require("node:test");

const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const {
  bookAppointment,
  getAvailableSlots
} = require("../controllers/appointmentController");

function createHarness(t, {
  doctor,
  existingAppointment = null,
  createError = null
} = {}) {
  const originalFindById = Doctor.findById;
  const originalFindOne = Appointment.findOne;
  const originalCreate = Appointment.create;

  let appointmentQuery;
  let createdAppointment;
  let statusCode;
  let responseBody;
  let nextError;

  Doctor.findById = async () => doctor || null;
  Appointment.findOne = async (query) => {
    appointmentQuery = query;
    if (
      existingAppointment?.status === "cancelled" &&
      query.status?.$ne === "cancelled"
    ) {
      return null;
    }
    return existingAppointment;
  };
  Appointment.create = async (appointment) => {
    if (createError) throw createError;
    createdAppointment = appointment;
    return appointment;
  };

  t.after(() => {
    Doctor.findById = originalFindById;
    Appointment.findOne = originalFindOne;
    Appointment.create = originalCreate;
  });

  const req = {
    body: {
      doctorId: "doctor-id",
      date: "2026-12-10",
      timeSlot: "09:00",
      visitType: "in-person",
      fee: 1
    },
    user: { id: "patient-id" }
  };

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  return {
    req,
    get appointmentQuery() {
      return appointmentQuery;
    },
    get createdAppointment() {
      return createdAppointment;
    },
    get responseBody() {
      return responseBody;
    },
    get statusCode() {
      return statusCode;
    },
    async run() {
      await bookAppointment(req, res, (error) => {
        nextError = error;
      });
      if (nextError) throw nextError;
    }
  };
}

test("rejects booking when the doctor does not exist", async (t) => {
  const harness = createHarness(t);

  await harness.run();

  assert.equal(harness.statusCode, 400);
  assert.equal(harness.responseBody.message, "Doctor does not exist or is not available");
  assert.equal(harness.appointmentQuery, undefined);
});

test("rejects booking when the doctor is unavailable", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: false, consultationFee: 500 }
  });

  await harness.run();

  assert.equal(harness.statusCode, 400);
  assert.equal(harness.appointmentQuery, undefined);
});

test("rejects a slot that has an appointment not cancelled", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 },
    existingAppointment: { status: "booked" }
  });

  await harness.run();

  assert.equal(harness.statusCode, 409);
  assert.deepEqual(harness.appointmentQuery.status, { $ne: "cancelled" });
  assert.equal(harness.createdAppointment, undefined);
});

test("allows a cancelled slot to be booked and calculates the video fee on the backend", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 },
    existingAppointment: { status: "cancelled" }
  });
  harness.req.body.visitType = "video";

  await harness.run();

  assert.equal(harness.statusCode, 201);
  assert.deepEqual(harness.appointmentQuery.status, { $ne: "cancelled" });
  assert.equal(harness.createdAppointment.fee, 400);
  assert.equal(harness.createdAppointment.patientId, "patient-id");
});

test("rejects a slot claimed by a concurrent booking", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 },
    createError: { code: 11000, keyPattern: { slotKey: 1 } }
  });

  await harness.run();

  assert.equal(harness.statusCode, 409);
  assert.equal(harness.responseBody.message, "This doctor and time slot are already booked");
});

test("stores a stable key for each doctor's date and time slot", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 }
  });

  await harness.run();

  assert.equal(
    harness.createdAppointment.slotKey,
    "doctor-id:2026-12-10:09:00"
  );
});

test("lists occupied slots for the requested doctor and date", async (t) => {
  const originalFind = Appointment.find;
  let query;
  Appointment.find = (value) => {
    query = value;
    return {
      select: async () => [{ timeSlot: "09:00" }, { timeSlot: "10:30" }]
    };
  };
  t.after(() => {
    Appointment.find = originalFind;
  });

  const req = {
    query: {
      doctorId: "507f1f77bcf86cd799439011",
      date: "2026-12-10"
    }
  };
  let statusCode;
  let responseBody;
  let nextError;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    }
  };

  await getAvailableSlots(req, res, (error) => {
    nextError = error;
  });

  if (nextError) throw nextError;
  assert.equal(statusCode, 200);
  assert.deepEqual(responseBody.bookedSlots, ["09:00", "10:30"]);
  assert.deepEqual(query, {
    doctorId: "507f1f77bcf86cd799439011",
    date: new Date("2026-12-10T00:00:00.000Z"),
    status: { $ne: "cancelled" }
  });
});

test("rejects malformed dates when checking slot availability", async () => {
  let statusCode;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    }
  };

  await getAvailableSlots(
    { query: { doctorId: "507f1f77bcf86cd799439011", date: "not-a-date" } },
    res,
    (error) => {
      throw error;
    }
  );

  assert.equal(statusCode, 400);
});

test("normalizes the lookup and saved appointment date to UTC midnight", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 }
  });
  harness.req.body.date = "2026-12-10T18:45:00.000Z";

  await harness.run();

  const expectedDate = new Date("2026-12-10T00:00:00.000Z");
  assert.equal(harness.appointmentQuery.date.toISOString(), expectedDate.toISOString());
  assert.equal(harness.createdAppointment.date.toISOString(), expectedDate.toISOString());
});

test("uses the doctor's full consultation fee for an in-person visit", async (t) => {
  const harness = createHarness(t, {
    doctor: { isAvailable: true, consultationFee: 500 }
  });

  await harness.run();

  assert.equal(harness.statusCode, 201);
  assert.equal(harness.createdAppointment.fee, 500);
});
