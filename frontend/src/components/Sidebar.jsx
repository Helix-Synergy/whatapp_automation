import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, MessageSquare, LogOut, Zap, Inbox as InboxIcon } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Inbox', path: '/inbox', icon: <InboxIcon size={20} /> },
    { name: 'Contacts', path: '/contacts', icon: <Users size={20} /> },
    { name: 'Campaigns', path: '/campaigns', icon: <MessageSquare size={20} /> },
  ];

  return (
    <div className="fixed w-64 h-[calc(100vh-2rem)] m-4 bg-white/80 backdrop-blur-xl border border-white/40 shadow-2xl rounded-3xl flex flex-col z-50">
      <div className="p-8 flex items-center space-x-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-200">
          <Zap size={22} fill="white" />
        </div>
        <div>
          <span className="text-xl font-bold tracking-tight text-slate-800 block leading-tight">
            WaMeAuto
          </span>
          <span className="text-[10px] uppercase tracking-widest font-bold text-emerald-600 opacity-80">
            Professional AI
          </span>
        </div>
      </div>
      
      <div className="flex-1 py-4 px-4 space-y-1">
        <p className="px-4 text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">
          Main Menu
        </p>
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-3 px-5 py-3.5 rounded-2xl transition-all duration-300 group ${
                isActive 
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-100' 
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <span className="transition-transform duration-300 group-hover:scale-110">
              {item.icon}
            </span>
            <span className="font-medium tracking-wide">{item.name}</span>
          </NavLink>
        ))}
      </div>

      <div className="p-6">
        <div className="bg-slate-50/50 border border-slate-100 rounded-3xl p-4 mb-4">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-400 flex items-center justify-center text-white font-bold text-sm shadow-md border-2 border-white">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-400 font-medium truncate uppercase tracking-tighter">Verified Agent</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center justify-center space-x-2 w-full py-2.5 text-slate-500 hover:text-red-600 hover:bg-white rounded-xl transition-all duration-300 border border-transparent hover:border-red-100 group"
          >
            <LogOut size={16} className="group-hover:-translate-x-0.5 transition-transform" />
            <span className="text-xs font-bold uppercase tracking-wider">Log out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
