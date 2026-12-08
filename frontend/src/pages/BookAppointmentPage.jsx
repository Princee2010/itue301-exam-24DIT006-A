import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";

const API_URL = import.meta.env.VITE_API_URL;

const timeSlots = [
  "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30"
];

function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");
  const [minimumDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <form className="form-card" onSubmit={handleSubmit}>
        <h1>Book Appointment</h1>

        <label>Select Doctor</label>
        <select
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          required
        >
          <option value="">Choose a doctor</option>

          {doctors
            .filter((doctor) => doctor.isAvailable)
            .map((doctor) => (
              <option key={doctor._id} value={doctor._id}>
                {doctor.name} - {doctor.specialization} (₹{doctor.consultationFee})
              </option>
            ))}
        </select>

        <label>Date</label>
        <input
          type="date"
          value={date}
          min={minimumDate}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <label>Time Slot</label>
        <select
          value={timeSlot}
          onChange={(e) => setTimeSlot(e.target.value)}
          required
        >
          <option value="">Choose a time</option>
          {timeSlots.map((slot) => (
            <option key={slot} value={slot}>{slot}</option>
          ))}
        </select>

        <label>Visit Type</label>
        <select
          value={visitType}
          onChange={(e) => setVisitType(e.target.value)}
        >
          <option value="in-person">In-person</option>
          <option value="video">Video</option>
        </select>

        <h3>Payable fee: ₹{payableFee}</h3>

        {message && <p>{message}</p>}

        <button type="submit" disabled={loading || !selectedDoctor}>
          {loading ? "Booking..." : "Book Appointment"}
        </button>
      </form>
    </div>
  );
}

export default BookAppointmentPage;