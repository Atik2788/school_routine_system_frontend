import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Calendar, 
  LayoutDashboard, 
  Clock, 
  CreditCard, 
  Send, 
  LogOut, 
  LogIn, 
  UserCircle,
  Settings 
} from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  
  // localStorage থেকে ইউজার ডাটা চেক করা
  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : null;

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  // সব আইটেমগুলোর লিস্ট (isPublic দিয়ে কন্ট্রোল করা হয়েছে)
  const allNavItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/', isPublic: false },
    { name: 'Monthly Routine', icon: <Calendar size={20} />, path: '/view-routine', isPublic: true },
    { name: 'Routine Make', icon: <Calendar size={20} />, path: '/make-routine', isPublic: false },
    { name: 'Daily Routine', icon: <Clock size={20} />, path: '/daily-routine', isPublic: false },
    { name: 'Add Teacher', icon: <UserCircle size={20} />, path: '/add-teacher', isPublic: false },
    { name: 'Teachers List', icon: <UserCircle size={20} />, path: '/teachers-list', isPublic: false },
    { name: 'Add Subject', icon: <UserCircle size={20} />, path: '/sub-management', isPublic: false },
    { name: 'Deleted Teachers List', icon: <UserCircle size={20} />, path: '/deleted-teacher', isPublic: false },
    { name: 'Payment', icon: <CreditCard size={20} />, path: '/payment', isPublic: false },
    { name: 'Send Message', icon: <Send size={20} />, path: '/messages', isPublic: false },
    { name: 'Setting', icon: <Settings size={20} />, path: '/setting', isPublic: false },
  ];

  // ইউজার লগইন করা থাকলে সব দেখাবে, না থাকলে শুধু পাবলিক আইটেম (Monthly Routine) দেখাবে
  const visibleNavItems = user ? allNavItems : allNavItems.filter(item => item.isPublic);

  return (
    <aside className="w-64 h-screen bg-[#1e293b] border-r border-slate-700 flex flex-col sticky top-0">
      {/* Logo Section */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-700">
        <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
          <Calendar className="text-white" size={24} />
        </div>
        <span className="text-white font-bold text-lg tracking-tight">
          Routine<span className="text-indigo-400">ERP</span>
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {visibleNavItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              }`}
            >
              {item.icon}
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User Profile / Admin Login Section */}
      <div className="p-4 border-t border-slate-700 bg-[#1e293b]/50">
        {user ? (
          // ১. লগইন করা থাকলে প্রোফাইল ও লগআউট বাটন দেখাবে
          <div className="flex items-center justify-between px-2 py-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
            <div className="flex items-center gap-3">
              <UserCircle size={32} className="text-indigo-400" />
              <div className="flex flex-col">
                <span className="text-white text-sm font-bold">{user?.role || 'Admin'}</span>
                <span className="text-green-500 text-xs font-semibold">Online</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        ) : (
          // ২. লগইন করা না থাকলে শুধু "Admin Login" বাটন দেখাবে
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-slate-800/60 hover:bg-indigo-600 border border-slate-700 hover:border-indigo-500 text-slate-300 hover:text-white font-bold text-sm rounded-xl transition-all duration-200 shadow-sm"
          >
            <LogIn size={18} />
            Admin Login
          </Link>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;