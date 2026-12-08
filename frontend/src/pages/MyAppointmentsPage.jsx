import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { useNavigate } from "react-router-dom";
import AppointmentCard from "../components/AppointmentCard";

const API_URL = import.meta.env.VITE_API_URL;

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");

  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  useEffect(() => {
    const fetchAppointments = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/v1/appointments/my`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (response.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch appointments");
        }

        setAppointments(data.appointments || []);
      } catch {
        setError(
          "Unable to load your appointments. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAppointments();
  }, [token, logout, navigate]);

  // Both filters work on the already-fetched array.
  const filteredAppointments = appointments.filter((appointment) => {
    return (
      (statusFilter === "All" || appointment.status === statusFilter) &&
      (typeFilter === "All" || appointment.visitType === typeFilter)
    );
  });

  // Cancel appointment without fetching the entire list again.
  const handleCancel = async (id) => {
    setCancelError("");

    try {
      const response = await fetch(
        `${API_URL}/api/v1/appointments/${id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Cancellation failed");
      }

      const updatedAppointment = data.appointment;

      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment._id === id
            ? updatedAppointment
            : appointment
        )
      );
    } catch (err) {
      setCancelError(err.message || "Cancellation failed. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <h2>Loading your appointments...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <p className="error">{error}</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="content-card">
        <h1>My Appointments</h1>

        <div className="filters">
          <div>
            <label>Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="booked">Booked</option>
              <option value="checked-in">Checked-in</option>
              <option value="in-consultation">In-consultation</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label>Visit Type:</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </div>
        </div>

        {cancelError && <p className="error" role="alert">{cancelError}</p>}

        {filteredAppointments.length === 0 ? (
          <p>No appointments found.</p>
        ) : (
          filteredAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name || "Doctor"}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={(appointmentNo) => {
                if (appointmentNo === appointment.appointmentNo) {
                  handleCancel(appointment._id);
                }
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default MyAppointmentsPage;