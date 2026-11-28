'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2, GraduationCap, DollarSign, Award, Users, Image as ImageIcon,
  Layers, UploadCloud, Download, CheckCircle2, RefreshCw, PlusCircle, ArrowUpRight
} from 'lucide-react';
import { fetchDashboardStats } from '../../api/client';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err: any) {
      console.error('Failed to load dashboard stats', err);
      setError('Could not retrieve database metrics. Ensure you are signed in as Super Admin.');
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    { label: 'Total Colleges', value: stats?.colleges_count || 0, icon: Building2, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Engineering Campuses', value: stats?.engineering_colleges || 0, icon: GraduationCap, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Management B-Schools', value: stats?.management_colleges || 0, icon: Award, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Academic Courses', value: stats?.courses_count || 0, icon: Layers, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Fee Structures', value: stats?.fees_count || 0, icon: DollarSign, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Cutoff Records', value: stats?.cutoffs_count || 0, icon: Award, color: 'text-rose-400', bg: 'bg-rose-500/10' },
    { label: 'Placement Years', value: stats?.placements_count || 0, icon: Users, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { label: 'Student Leads', value: stats?.leads_count || 0, icon: Users, color: 'text-orange-400', bg: 'bg-orange-500/10' },
  ];

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white font-serif tracking-tight">Super Admin Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Live metrics and entity control driven by PostgreSQL & Django REST</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadStats}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <Link
            href="/admin/colleges/new"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-1.5 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add New College</span>
          </Link>
        </div>
      </div>

      {/* Database Status Alert */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-white text-xs md:text-sm">PostgreSQL Engine Active & Synchronized</div>
            <div className="text-[11px] text-emerald-300/80">
              Connected via psycopg to <code className="font-mono">admissionquest_db</code>
            </div>
          </div>
        </div>
        <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
          Healthy
        </span>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/30 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <div className={`p-2 rounded-xl ${card.bg} ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl md:text-3xl font-extrabold text-white mt-3 font-serif">
                {loading ? '...' : card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Link
          href="/admin/colleges"
          className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-cyan-500/40 transition-all group flex flex-col justify-between"
        >
          <div>
            <Building2 className="w-6 h-6 text-cyan-400 mb-3" />
            <h3 className="font-bold text-white text-base group-hover:text-cyan-400 transition-colors">
              Manage Colleges
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Search, filter, view details, edit fields, and safely delete college entities with full relational cascades.
            </p>
          </div>
          <div className="mt-5 text-xs text-cyan-400 font-semibold flex items-center gap-1">
            <span>View directory</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        <Link
          href="/admin/sections"
          className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-blue-500/40 transition-all group flex flex-col justify-between"
        >
          <div>
            <Layers className="w-6 h-6 text-blue-400 mb-3" />
            <h3 className="font-bold text-white text-base group-hover:text-blue-400 transition-colors">
              Homepage Sections
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Control the homepage: reorder Featured colleges, Transparent Rankings, Top Stream picks, and News Blogs.
            </p>
          </div>
          <div className="mt-5 text-xs text-blue-400 font-semibold flex items-center gap-1">
            <span>Configure sections</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        <Link
          href="/admin/import-export"
          className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-emerald-500/40 transition-all group flex flex-col justify-between"
        >
          <div>
            <UploadCloud className="w-6 h-6 text-emerald-400 mb-3" />
            <h3 className="font-bold text-white text-base group-hover:text-emerald-400 transition-colors">
              Bulk Import & CSV Export
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Upload JSON datasets directly into PostgreSQL or export a clean CSV spreadsheet of all registered colleges.
            </p>
          </div>
          <div className="mt-5 text-xs text-emerald-400 font-semibold flex items-center gap-1">
            <span>Import / Export tools</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </Link>
      </div>
    </div>
  );
};
