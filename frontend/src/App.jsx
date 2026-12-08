import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/useAuth";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import DoctorsPage from "./pages/DoctorsPage";

const DoctorPanel = lazy(() => import("./pages/DoctorPanel"));

function App() {
  const { token, role } = useAuth();
  const homePath = !token ? "/" : role === "doctor" ? "/doctor" : "/doctors";

  return (
    <>
      <NavBar />

      <Routes>
        <Route path="/" element={token ? <Navigate to={homePath} replace /> : <LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute requiredRole="patient" />}>
          <Route path="/doctors" element={<DoctorsPage />} />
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