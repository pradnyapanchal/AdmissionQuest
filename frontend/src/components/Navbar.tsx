'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Compass, Search, GraduationCap, Building2, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/colleges?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#060e1e]/90 backdrop-blur-md border-b border-cyan-900/30">
      <div className="w-full px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-500 p-0.5 shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all duration-300">
            <div className="w-full h-full bg-[#060e1e] rounded-[10px] flex items-center justify-center">
              <Compass className="w-5 h-5 text-cyan-400 group-hover:rotate-45 transition-transform duration-500" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white flex items-center gap-1 font-serif">
              Admission<span className="text-cyan-400">Quest</span>
            </div>
            <div className="text-[10px] font-medium tracking-widest uppercase text-cyan-400/80 -mt-1">
              Transparent Portal
            </div>
          </div>
        </Link>

        {/* Global Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search colleges, degrees, cities (e.g. IIT Bombay, MBA)..."
            className="w-full pl-10 pr-4 py-2 bg-slate-900/80 border border-slate-700/60 rounded-xl text-sm text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        </form>

        {/* Navigation Links */}
        <nav className="flex items-center gap-2 lg:gap-4 text-sm font-medium">
          <Link
            href="/colleges"
            className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
              pathname === '/colleges'
                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Colleges</span>
          </Link>
          <Link
            href="/colleges?stream=Engineering"
            className="hidden sm:flex px-3 py-1.5 text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg transition-colors"
          >
            Engineering
          </Link>
          <Link
            href="/colleges?stream=Management"
            className="hidden sm:flex px-3 py-1.5 text-slate-300 hover:text-white hover:bg-slate-800/50 rounded-lg transition-colors"
          >
            Management
          </Link>

          {/* Super Admin Access */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-medium shadow-md shadow-cyan-500/20 hover:from-cyan-400 hover:to-blue-500 transition-all flex items-center gap-1.5 text-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin Dashboard</span>
              </Link>
              <button
                onClick={logout}
                className="px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              href="/admin/login"
              className="px-3.5 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/10 transition-all flex items-center gap-1.5 text-xs font-semibold"
            >
              <User className="w-3.5 h-3.5" />
              <span>Super Admin</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};
