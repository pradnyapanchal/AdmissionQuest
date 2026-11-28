'use client';

import React, { useState, useEffect } from 'react';
import { Users, Phone, Mail, MapPin, Calendar, Trash2, RefreshCw } from 'lucide-react';
import { apiClient } from '../../api/client';

export const AdminLeadsPage: React.FC = () => {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/leads/');
      setLeads(res.data.results || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const deleteLead = async (id: number) => {
    try {
      await apiClient.delete(`/leads/${id}/`);
      loadLeads();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-serif tracking-tight">Student Counseling Leads</h1>
          <p className="text-xs text-slate-400 mt-1">Prospective student inquiries collected via homepage and profile pages</p>
        </div>
        <button
          onClick={loadLeads}
          className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="p-4">Student Name</th>
                <th className="p-4">Contact Phone & Email</th>
                <th className="p-4">Stream / College</th>
                <th className="p-4">State</th>
                <th className="p-4">Date Submitted</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">Loading leads...</td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">No student leads recorded yet.</td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-800/40">
                    <td className="p-4 font-bold text-white">{lead.name}</td>
                    <td className="p-4 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-cyan-300 font-medium">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{lead.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Mail className="w-3 h-3 text-slate-500" />
                        <span>{lead.email}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-white font-medium">{lead.stream || 'General'}</div>
                      <div className="text-[11px] text-slate-400">{lead.target_college || 'Multiple'}</div>
                    </td>
                    <td className="p-4 text-slate-300">{lead.state || 'India'}</td>
                    <td className="p-4 text-slate-400">
                      {new Date(lead.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => deleteLead(lead.id)}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                        title="Delete Lead"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
