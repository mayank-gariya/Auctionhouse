import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="nav">
      <Link to="/" className="brand"><span>AH</span>Auction House</Link>
      <nav>
        <button onClick={() => scrollTo("auctions")}>Auctions</button>
        <Link to="/arena">Host &amp; join</Link>
        <button onClick={() => scrollTo("steps")}>How it works</button>
      </nav>
      <div className="nav-actions">
        {user ? (
          <>
            <span title={user.email}>{user.username}</span>
            <button className="btn black" onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/signin">sign in</Link>
            <Link to="/signup" className="btn black">create account</Link>
          </>
        )}
      </div>
    </header>
  );
}
