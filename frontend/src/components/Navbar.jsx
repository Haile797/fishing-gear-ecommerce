import { Link, useNavigate } from 'react-router-dom';
import { Anchor, ShoppingCart, Package, LayoutDashboard, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-slate-900 text-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-sky-400">
          <Anchor className="w-7 h-7" />
          <span>Fishing Gear Ecommerce</span>
        </Link>

        <div className="flex items-center gap-6 text-sm font-medium">
          <Link to="/" className="hover:text-sky-400 transition">Catalog</Link>

          {user ? (
            <>
              <Link to="/cart" className="flex items-center gap-1.5 hover:text-sky-400 transition">
                <ShoppingCart className="w-4 h-4" />
                <span>Cart</span>
              </Link>
              <Link to="/orders" className="flex items-center gap-1.5 hover:text-sky-400 transition">
                <Package className="w-4 h-4" />
                <span>Orders</span>
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 transition">
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Admin Panel</span>
                </Link>
              )}
              <div className="flex items-center gap-3 pl-3 border-l border-slate-700">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <User className="w-4 h-4 text-sky-400" />
                  {user.full_name}
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-slate-800 hover:bg-red-600 px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="hover:text-sky-400 transition">Sign In</Link>
              <Link to="/register" className="bg-sky-600 hover:bg-sky-500 px-4 py-2 rounded-lg transition">
                Create Account
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}