import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, CreditCard, Server, GitMerge, Settings, LogOut, Terminal } from 'lucide-react';
import clsx from 'clsx';

export const Sidebar = () => {
  const { logout, user } = useAuth();

  const links = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/payments', icon: CreditCard, label: 'Payments' },
    { to: '/providers', icon: Server, label: 'Providers' },
    { to: '/routing', icon: GitMerge, label: 'Routing' },
    { to: '/sandbox', icon: Terminal, label: 'Developer Sandbox' },
  ];

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6">
        <div className="flex items-center gap-2">
          <img src="https://img.icons8.com/?size=100&id=42252&format=png&color=000000" alt="PayRoute Logo" className="w-8 h-8" />
          <h1 className="text-2xl font-bold text-indigo-600">PayRoute</h1>
        </div>
        <p className="text-xs text-gray-500 mt-1">Payment Orchestration</p>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700 hover:bg-gray-100'
              )
            }
          >
            <link.icon className="w-5 h-5" />
            {link.label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-200">
        <div className="mb-4">
          <p className="text-sm font-medium text-gray-900">{user?.name}</p>
          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700 transition-colors w-full"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
};
