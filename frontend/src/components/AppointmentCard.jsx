const statusColors = {
  booked: "#2563eb",
  "checked-in": "#0d9488",
  "in-consultation": "#f97316",
  completed: "#16a34a",
  cancelled: "#6b7280"
};

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  const formattedDate = date
    ? new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "UTC"
      })
    : "";

  return (
    <div className="appointment-card">
      <div className="card-header">
        <h3>{appointmentNo}</h3>

        <span
          className="status-badge"
          style={{
            backgroundColor: statusColors[status] || "#6b7280"
          }}
        >
          {status}
        </span>
      </div>

      <p><strong>Doctor:</strong> {doctorName}</p>
      <p><strong>Date:</strong> {formattedDate}</p>
      <p><strong>Time:</strong> {timeSlot}</p>
      <p><strong>Visit Type:</strong> {visitType}</p>
      <p><strong>Fee:</strong> ₹{fee}</p>

      {visitType === "video" && (
        <span className="video-tag">VIDEO</span>
      )}

      {status === "booked" && (
        <button
          className="cancel-btn"
          onClick={() => onCancel(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

export default AppointmentCard;