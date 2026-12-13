import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Home from './pages/Home.jsx';
import ListingPage from './pages/ListingPage.jsx';
import Login from './pages/Login.jsx';
import Trips from './pages/Trips.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ListingForm from './pages/ListingForm.jsx';

function RequireAuth({ host, children }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="status">Loading…</p>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (host && user.role !== 'host') return <p className="status">This page is for hosts only.</p>;
  return children;
}

export default function App() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <header className="nav">
        <Link to="/" className="brand">StayFinder</Link>
        <nav>
          <NavLink to="/" end>Explore</NavLink>
          {user && <NavLink to="/trips">My trips</NavLink>}
          {user?.role === 'host' && <NavLink to="/dashboard">Host dashboard</NavLink>}
          {user ? (
            <button className="link" onClick={() => { signOut(); navigate('/'); }}>Log out ({user.name})</button>
          ) : (
            <NavLink to="/login">Log in / Sign up</NavLink>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings/:id" element={<ListingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/trips" element={<RequireAuth><Trips /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuth host><Dashboard /></RequireAuth>} />
          <Route path="/dashboard/new" element={<RequireAuth host><ListingForm /></RequireAuth>} />
          <Route path="/dashboard/edit/:id" element={<RequireAuth host><ListingForm /></RequireAuth>} />
          <Route path="*" element={<p className="status">Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
