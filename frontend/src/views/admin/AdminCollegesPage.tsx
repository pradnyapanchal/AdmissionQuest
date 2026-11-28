'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2, PlusCircle, Search, Edit2, Trash2, ExternalLink,
  ChevronLeft, ChevronRight, AlertTriangle, X, Check, RefreshCw
} from 'lucide-react';
import { fetchColleges, apiClient } from '../../api/client';

export const AdminCollegesPage: React.FC = () => {
  const router = useRouter();
  const [colleges, setColleges] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stream, setStream] = useState('');
  const [page, setPage] = useState(1);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, [page, stream]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page };
      if (search) params.search = search;
      if (stream) params.stream = stream;

      const data = await fetchColleges(params);
      setColleges(data.results || []);
      setTotalCount(data.count || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadData();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.delete(`/colleges/${deleteTarget.slug}/`);
      setDeleteTarget(null);
      loadData();
    } catch (err: any) {
      console.error('Delete failed:', err);
      setDeleteError(err.response?.data?.detail || 'Failed to delete college.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.ceil(totalCount / 12) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif tracking-tight">Colleges Directory</h1>
          <p className="text-xs text-slate-400 mt-1">Manage institutions, degrees, fees, cutoffs, and media assets</p>
        </div>
        <Link
          href="/admin/colleges/new"
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New College</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by college name, city or state..."
            className="w-full pl-9 pr-20 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-400"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end text-xs">
          <select
            value={stream}
            onChange={(e) => {
              setStream(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
          >
            <option value="">All Streams</option>
            <option value="Engineering">Engineering</option>
            <option value="Management">Management</option>
            <option value="Boarding School">Boarding School</option>
          </select>
          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-300 hover:text-white"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Colleges Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-4">Institution Name</th>
                <th className="p-4">Stream</th>
                <th className="p-4">Location</th>
                <th className="p-4">Ownership</th>
                <th className="p-4">Rating</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Loading institutions from PostgreSQL...
                  </td>
                </tr>
              ) : colleges.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No colleges found. Use "Add New College" or "Bulk Import" to populate.
                  </td>
                </tr>
              ) : (
                colleges.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-white text-sm line-clamp-1">{c.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">{c.slug}</div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-md bg-cyan-950 border border-cyan-800/50 text-cyan-300 font-semibold text-[11px]">
                        {c.stream}
                      </span>
                    </td>
                    <td className="p-4">
                      <div>{c.city}</div>
                      <div className="text-slate-500 text-[11px]">{c.state}</div>
                    </td>
                    <td className="p-4 text-slate-300">{c.ownership}</td>
                    <td className="p-4">
                      <span className="font-bold text-amber-400">{c.rating}★</span>
                      <span className="text-slate-500 ml-1">({c.reviews_count})</span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/college/${c.slug}`}
                          target="_blank"
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                          title="View Live Profile"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/colleges/${c.slug}/edit`}
                          className="p-1.5 rounded-lg bg-blue-900/40 text-blue-300 hover:bg-blue-800/60"
                          title="Edit College"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => setDeleteTarget(c)}
                          className="p-1.5 rounded-lg bg-rose-900/40 text-rose-300 hover:bg-rose-800/60"
                          title="Delete College"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              Showing {colleges.length} of {totalCount} colleges
            </div>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:text-white disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-white font-bold">{page} / {totalPages}</span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:text-white disabled:opacity-40"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-rose-500/40 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white text-center font-serif">Confirm Delete</h3>
            <p className="text-xs text-slate-300 text-center mt-2">
              Are you sure you want to permanently delete <strong className="text-rose-300">{deleteTarget.name}</strong>?
              This will remove all associated courses, cutoffs, and fees from PostgreSQL.
            </p>

            {deleteError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-950 text-rose-300 text-xs">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-3 text-xs">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold shadow-md transition-all disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
