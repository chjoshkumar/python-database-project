import { useNavigate, Link } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/dashboard" style={{ textDecoration: 'none' }}>
        <h1>DevNotes</h1>
      </Link>
      <button onClick={handleLogout} className="btn btn-secondary">Logout</button>
    </nav>
  );
}

