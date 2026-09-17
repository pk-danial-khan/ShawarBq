import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, UtensilsCrossed, LineChart, LogOut } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

export default function Layout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  // Real-time pending orders count for badge
  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('status', '==', 'pending')
    );
    const unsub = onSnapshot(q, (snap) => {
      setPendingCount(snap.size);
    });
    return () => unsub();
  }, []);

  const navItems = [
    { path: '/', label: 'Orders', icon: LayoutDashboard, badge: pendingCount },
    { path: '/menu', label: 'Menu', icon: UtensilsCrossed, badge: 0 },
    { path: '/analytics', label: 'Analytics', icon: LineChart, badge: 0 },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 w-64 shadow-sm">
      <div className="p-6 border-b border-gray-100 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-neutral-950 border border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-sm tracking-wider shadow-sm">
          SB
        </div>
        <div>
          <h2 className="text-base font-bold text-gray-900 leading-tight">ShawarBQ</h2>
          <p className="text-[11px] text-amber-600 font-semibold tracking-wide">Beyond Basic Bite</p>
        </div>
      </div>
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors relative ${
                active
                  ? 'bg-red-50 text-red-600 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
              }`}
            >
              <item.icon size={18} className={active ? 'text-red-600' : 'text-gray-400'} />
              {item.label}
              {item.badge > 0 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-red-600 text-white text-[11px] font-bold rounded-full">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3.5 py-2.5 w-full text-left rounded-lg text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-900 font-medium transition-colors"
        >
          <LogOut size={18} className="text-gray-400" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-neutral-50 dark:bg-neutral-900">
      <div className="hidden md:block">
        <SidebarContent />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="md:hidden flex items-center justify-between p-4 bg-white dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700">
          <h1 className="text-lg font-bold text-neutral-800 dark:text-white">ShawarBQ Admin</h1>
          <div className="flex items-center gap-2">
            {pendingCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-red-500 text-white text-[11px] font-bold rounded-full">
                {pendingCount}
              </span>
            )}
            <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-neutral-600 dark:text-neutral-300">
              <Menu size={24} />
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64">
            <SidebarContent />
            <button onClick={() => setIsMobileMenuOpen(false)} className="absolute top-4 right-[-48px] p-2 text-white">
              <X size={24} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
