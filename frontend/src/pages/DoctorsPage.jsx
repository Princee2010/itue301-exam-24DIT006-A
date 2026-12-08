import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const response = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load doctors");
        }

        setDoctors(data.doctors || []);
      } catch (requestError) {
        setError(requestError.message || "Could not load doctors");
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, []);

  return (
    <main className="directory-page">
      <section className="directory-heading">
        <p className="eyebrow">PERSONALIZED CARE, MADE SIMPLE</p>
        <h1>Find the right doctor for you</h1>
        <p>Explore our specialists, compare consultation fees, and book a time that works for you.</p>
      </section>

      {loading && <p className="directory-message">Loading our doctors...</p>}
      {error && <p className="error directory-message" role="alert">{error}</p>}
      {!loading && !error && doctors.length === 0 && (
        <p className="directory-message">No doctors are listed right now. Please check back soon.</p>
      )}

      {!loading && !error && doctors.length > 0 && (
        <section className="doctor-grid" aria-label="Available doctors">
          {doctors.map((doctor) => (
            <article className="doctor-card" key={doctor._id}>
              <div className="doctor-card-top">
                <div className="doctor-avatar" aria-hidden="true">
                  {doctor.name.split(" ").filter(Boolean).slice(-2).map((part) => part[0]).join("")}
                </div>
                <span className={`availability-badge ${doctor.isAvailable ? "is-available" : "is-unavailable"}`}>
                  <span aria-hidden="true" />
                  {doctor.isAvailable ? "Accepting patients" : "Currently unavailable"}
                </span>
              </div>

              <p className="doctor-specialty">{doctor.specialization}</p>
              <h2>{doctor.name}</h2>
              <div className="doctor-card-footer">
                <p><span>Consultation</span><strong>₹{doctor.consultationFee}</strong></p>
                <Link
                  className={`doctor-book-link${doctor.isAvailable ? "" : " is-disabled"}`}
                  to={doctor.isAvailable ? `/book?doctor=${encodeURIComponent(doctor._id)}` : "#"}
                  aria-disabled={!doctor.isAvailable}
                  onClick={(event) => {
                    if (!doctor.isAvailable) event.preventDefault();
                  }}
                >
                  {doctor.isAvailable ? "Book a visit" : "Unavailable"}
                  {doctor.isAvailable && <span aria-hidden="true">→</span>}
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default DoctorsPage;
