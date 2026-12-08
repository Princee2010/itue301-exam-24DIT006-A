import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function NavBar() {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const homePath = !token ? "/" : role === "doctor" ? "/doctor" : "/doctors";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <Link to={homePath} className="brand">MediSlot</Link>

      <div className="nav-links">
        {token && (
          <>
            {role === "patient" && (
              <>
                <Link to="/doctors">Find a doctor</Link>
                <Link to="/my-appointments">My appointments</Link>
              </>
            )}
            {role === "doctor" && <Link to="/doctor">Doctor panel</Link>}

            <span className="nav-greeting">Hi, {user?.name?.split(" ")[0] || "there"}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        )}

        {!token && (
          <>
            <Link to="/">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default NavBar;