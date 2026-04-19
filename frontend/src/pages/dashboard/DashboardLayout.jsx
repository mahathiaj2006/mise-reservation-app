import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: 'today', label: 'Today' },
    { to: 'reservations', label: 'Reservations' },
    { to: 'tables', label: 'Tables' },
    { to: 'slots', label: 'Slots' },
    ...(user?.role === 'admin' ? [{ to: 'staff', label: 'Staff' }] : []),
  ];

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="bg-stone-800 text-white px-6 py-0 flex items-center gap-6 h-14 shrink-0">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2 mr-4 shrink-0">
          <span className="text-xl">🍽</span>
          <span className="font-bold text-lg tracking-tight">Mise</span>
        </Link>

        {/* Nav tabs */}
        <nav className="flex items-center gap-1 flex-1 overflow-x-auto">
          {links.map(l => (
            <NavLink key={l.to} to={l.to}
              className={({ isActive }) =>
                `text-sm font-medium px-3 py-1.5 rounded-lg whitespace-nowrap transition
                ${isActive
                  ? 'bg-amber-500 text-white'
                  : 'text-stone-300 hover:text-white hover:bg-stone-700'}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="flex items-center gap-3 shrink-0 ml-auto">
          <span className="text-xs text-stone-400 hidden sm:block">{user?.email}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize
            ${user?.role === 'admin' ? 'bg-amber-500 text-white' : 'bg-stone-600 text-stone-200'}`}>
            {user?.role}
          </span>
          <button onClick={handleLogout}
            className="text-xs text-stone-400 hover:text-red-400 transition">
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
}
