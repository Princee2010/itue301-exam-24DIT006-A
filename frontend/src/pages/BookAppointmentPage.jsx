import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const API_URL = import.meta.env.VITE_API_URL;

const timeSlots = [
  "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30"
];

function BookAppointmentPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(searchParams.get("doctor") || "");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");
  const [minimumDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load doctors");
        }

        setDoctors(data.doctors || []);
      } catch (error) {
        setMessage(error.message);
      }
    };

    fetchDoctors();
  }, []);

  useEffect(() => {
    if (!doctorId || !date) {
      return;
    }

    const controller = new AbortController();
    const fetchAvailability = async () => {
      setAvailabilityLoading(true);
      setMessage("");

      try {
        const query = new URLSearchParams({ doctorId, date });
        const response = await fetch(
          `${API_URL}/api/v1/appointments/availability?${query}`,
          { signal: controller.signal }
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load available times");
        }

        const nextBookedSlots = data.bookedSlots || [];
        setBookedSlots(nextBookedSlots);
        setTimeSlot((currentSlot) =>
          nextBookedSlots.includes(currentSlot) ? "" : currentSlot
        );
      } catch (error) {
        if (error.name !== "AbortError") {
          setBookedSlots([]);
          setMessage(error.message || "Could not load available times");
        }
      } finally {
        if (!controller.signal.aborted) {
          setAvailabilityLoading(false);
        }
      }
    };

    fetchAvailability();
    return () => controller.abort();
  }, [doctorId, date]);

  const selectedDoctor = doctors.find(
    (doctor) => doctor._id === doctorId
  );

  // Fee is derived during render, not stored in state.
  const payableFee = selectedDoctor
    ? Math.round(
        visitType === "video"
          ? selectedDoctor.consultationFee * 0.8
          : selectedDoctor.consultationFee
      )
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Booking failed");
      }

      setMessage(`Appointment booked successfully! Number: ${data.appointment.appointmentNo}`);
      setDoctorId("");
      setDate("");
      setTimeSlot("");
      setVisitType("in-person");
      navigate("/book", { replace: true });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <form className="form-card" onSubmit={handleSubmit}>
        <Link className="back-link" to="/doctors">← Browse doctors</Link>
        <h1>Book Appointment</h1>
        <p>Choose your doctor and an available time for your visit.</p>

        <label htmlFor="doctor">Select doctor</label>
        <select
          id="doctor"
          value={doctorId}
          onChange={(e) => {
            setDoctorId(e.target.value);
            setBookedSlots([]);
            setTimeSlot("");
          }}
          required
        >
          <option value="">Choose a doctor</option>

          {doctors.map((doctor) => (
              <option key={doctor._id} value={doctor._id}>
                {doctor.name} · {doctor.specialization} (₹{doctor.consultationFee})
                {!doctor.isAvailable ? " · unavailable" : ""}
              </option>
          ))}
        </select>

        <label htmlFor="date">Appointment date</label>
        <input
          id="date"
          type="date"
          value={date}
          min={minimumDate}
          onChange={(e) => {
            setDate(e.target.value);
            setBookedSlots([]);
            setTimeSlot("");
          }}
          required
        />

        <label htmlFor="timeSlot">Available time</label>
        <select
          id="timeSlot"
          value={timeSlot}
          onChange={(e) => setTimeSlot(e.target.value)}
          required
          disabled={!doctorId || !date || availabilityLoading}
        >
          <option value="">
            {availabilityLoading ? "Checking availability..." : "Choose a time"}
          </option>
          {timeSlots.map((slot) => (
            <option key={slot} value={slot} disabled={bookedSlots.includes(slot)}>
              {slot}{bookedSlots.includes(slot) ? " · booked" : ""}
            </option>
          ))}
        </select>
        {doctorId && date && !availabilityLoading && (
          <p className="field-hint">
            {timeSlots.length - bookedSlots.length} time slots available for this date.
          </p>
        )}

        <label htmlFor="visitType">Visit type</label>
        <select
          id="visitType"
          value={visitType}
          onChange={(e) => setVisitType(e.target.value)}
        >
          <option value="in-person">In-person</option>
          <option value="video">Video</option>
        </select>

        <h3>Payable fee: ₹{payableFee}</h3>

        {message && <p>{message}</p>}

        <button type="submit" disabled={loading || !selectedDoctor?.isAvailable || availabilityLoading}>
          {loading ? "Booking..." : "Book Appointment"}
        </button>
      </form>
    </div>
  );
}

export default BookAppointmentPage;