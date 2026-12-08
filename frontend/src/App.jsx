import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";

// DoctorPanel is loaded only when its route is opened.
const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));

function App() {
  return (
    <>
      <NavBar />

      <Routes>
        <Route path="/" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/book" element={<BookAppointmentPage />} />
          <Route path="/my-appointments" element={<MyAppointmentsPage />} />
        </Route>

        <Route element={<ProtectedRoute requiredRole="doctor" />}>
          <Route
            path="/doctor"
            element={
              <Suspense fallback={<h2>Loading doctor tools…</h2>}>
                <DoctorPanel />
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </>
  );
}

export default App;