const assert = require("node:assert/strict");
const test = require("node:test");

const Doctor = require("../models/Doctor");
const {
  getDoctors,
  toggleAvailability
} = require("../controllers/doctorController");

test("caches doctor reads and invalidates the cache after availability changes", async (t) => {
  const originalFind = Doctor.find;
  const originalFindById = Doctor.findById;
  let findCalls = 0;
  const doctor = {
    isAvailable: true,
    async save() {}
  };

  Doctor.find = async () => {
    findCalls += 1;
    return [{ name: "Dr. Test", isAvailable: doctor.isAvailable }];
  };
  Doctor.findById = async () => doctor;

  t.after(() => {
    Doctor.find = originalFind;
    Doctor.findById = originalFindById;
  });

  const read = async () => {
    let cacheHeader;
    let statusCode;
    let body;
    const res = {
      set(name, value) {
        if (name === "X-Cache") cacheHeader = value;
        return this;
      },
      status(code) {
        statusCode = code;
        return this;
      },
      json(value) {
        body = value;
        return this;
      }
    };

    await getDoctors({}, res, (error) => {
      throw error;
    });

    return { cacheHeader, statusCode, body };
  };

  assert.equal((await read()).cacheHeader, "MISS");
  assert.equal((await read()).cacheHeader, "HIT");
  assert.equal(findCalls, 1);

  let toggleStatus;
  await toggleAvailability(
    { params: { id: "doctor-id" } },
    {
      status(code) {
        toggleStatus = code;
        return this;
      },
      json() {}
    },
    (error) => {
      throw error;
    }
  );

  assert.equal(toggleStatus, 200);
  assert.equal((await read()).cacheHeader, "MISS");
  assert.equal(findCalls, 2);
});
