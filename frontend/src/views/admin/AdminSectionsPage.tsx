'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers, Star, Award, Flame, ToggleLeft, ToggleRight,
  ArrowUp, ArrowDown, Trash2, Plus, CheckCircle2, RefreshCw
} from 'lucide-react';
import { apiClient } from '../../api/client';

export const AdminSectionsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'featured' | 'rankings' | 'top' | 'trending'>('featured');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [colleges, setColleges] = useState<any[]>([]);

  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCollegeId, setSelectedCollegeId] = useState('');
  const [badgeText, setBadgeText] = useState('Featured');
  const [orderNum, setOrderNum] = useState(0);

  useEffect(() => {
    loadCollegesList();
  }, []);

  useEffect(() => {
    loadSectionItems(activeTab);
  }, [activeTab]);

  const loadCollegesList = async () => {
    try {
      const res = await apiClient.get('/colleges/?page_size=100');
      setColleges(res.data.results || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSectionItems = async (tab: string) => {
    setLoading(true);
    try {
      const endpoint =
        tab === 'featured'
          ? '/sections/featured/'
          : tab === 'rankings'
          ? '/sections/rankings/'
          : tab === 'top'
          ? '/sections/top/'
          : '/sections/trending/';

      const res = await apiClient.get(endpoint);
      setItems(res.data.results || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getEndpoint = () => {
    return activeTab === 'featured'
      ? '/sections/featured/'
      : activeTab === 'rankings'
      ? '/sections/rankings/'
      : activeTab === 'top'
      ? '/sections/top/'
      : '/sections/trending/';
  };

  const toggleActive = async (item: any) => {
    try {
      await apiClient.patch(`${getEndpoint()}${item.id}/`, {
        is_active: !item.is_active,
      });
      loadSectionItems(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  const changeOrder = async (item: any, delta: number) => {
    const newOrder = Math.max(0, (item.order || 0) + delta);
    try {
      await apiClient.patch(`${getEndpoint()}${item.id}/`, {
        order: newOrder,
      });
      loadSectionItems(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  const deleteItem = async (id: number) => {
    try {
      await apiClient.delete(`${getEndpoint()}${id}/`);
      loadSectionItems(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCollegeId) return;

    try {
      await apiClient.post(getEndpoint(), {
        college: selectedCollegeId,
        badge: badgeText,
        order: orderNum,
        is_active: true,
      });
      setShowAddModal(false);
      setSelectedCollegeId('');
      loadSectionItems(activeTab);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif tracking-tight">Homepage Sections Manager</h1>
          <p className="text-xs text-slate-400 mt-1">Control database-driven rankings, featured campuses, and trending badges</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-md shadow-cyan-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add College to Section</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('featured')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeTab === 'featured'
              ? 'bg-cyan-500 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Featured Colleges</span>
        </button>
        <button
          onClick={() => setActiveTab('rankings')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeTab === 'rankings'
              ? 'bg-cyan-500 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Transparent Ranking</span>
        </button>
        <button
          onClick={() => setActiveTab('top')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeTab === 'top'
              ? 'bg-cyan-500 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Top Colleges</span>
        </button>
        <button
          onClick={() => setActiveTab('trending')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeTab === 'trending'
              ? 'bg-cyan-500 text-white shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Trending Campuses</span>
        </button>
      </div>

      {/* Section Items Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-4">Display Order</th>
                <th className="p-4">College</th>
                <th className="p-4">Badge / Metric</th>
                <th className="p-4">Active Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Loading section items...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No items in this section. Click "Add College to Section" to populate.
                  </td>
                </tr>
              ) : (
                items.map((it) => {
                  const col = it.college_detail || {};
                  return (
                    <tr key={it.id} className="hover:bg-slate-800/40">
                      <td className="p-4">
                        <div className="flex items-center gap-1 font-mono font-bold text-white">
                          <span>#{it.order}</span>
                          <div className="flex flex-col ml-1">
                            <button
                              onClick={() => changeOrder(it, -1)}
                              className="text-slate-400 hover:text-cyan-400"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => changeOrder(it, 1)}
                              className="text-slate-400 hover:text-cyan-400"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-white text-sm">{col.name || 'College'}</div>
                        <div className="text-[11px] text-slate-400">{col.city}, {col.state}</div>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-1 rounded-lg bg-cyan-950/80 border border-cyan-800 text-cyan-300 font-semibold">
                          {it.badge || it.rank_display || 'Verified'}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => toggleActive(it)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                            it.is_active
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {it.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          <span>{it.is_active ? 'Active' : 'Hidden'}</span>
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => deleteItem(it.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                          title="Remove from Section"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add to Section Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl">
            <h3 className="text-base font-bold text-white font-serif mb-4">
              Add College to {activeTab.toUpperCase()} Section
            </h3>
            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Select Institution</label>
                <select
                  required
                  value={selectedCollegeId}
                  onChange={(e) => setSelectedCollegeId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="">Choose a college...</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.stream} - {c.city})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Badge / Highlight Text</label>
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  placeholder="e.g. Tier 1 Campus"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1 font-semibold">Display Priority / Order</label>
                <input
                  type="number"
                  value={orderNum}
                  onChange={(e) => setOrderNum(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold"
                >
                  Save to Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
