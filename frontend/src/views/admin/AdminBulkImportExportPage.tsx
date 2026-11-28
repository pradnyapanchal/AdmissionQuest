'use client';

import React, { useState } from 'react';
import {
  UploadCloud, Download, FileText, CheckCircle2, AlertCircle, FileSpreadsheet
} from 'lucide-react';
import { bulkImportColleges, apiClient } from '../../api/client';

export const AdminBulkImportExportPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !jsonText.trim()) {
      setErrorMsg('Please select a JSON file or paste JSON payload.');
      return;
    }

    setImporting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await bulkImportColleges(file || jsonText);
      setSuccessMsg(`Successfully imported ${res.count || 1} college(s) into PostgreSQL database!`);
      setFile(null);
      setJsonText('');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Bulk import failed. Please check JSON schema.');
    } finally {
      setImporting(false);
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await apiClient.get('/auth/export-csv/', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'colleges_export.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      console.error(err);
      alert('Failed to download CSV export.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white font-serif tracking-tight">Bulk Data Import & CSV Export</h1>
        <p className="text-xs text-slate-400 mt-1">Directly ingest JSON datasets or export tabular CSV spreadsheets from PostgreSQL</p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Bulk JSON Import Panel */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4">
              <UploadCloud className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base font-serif mb-1">Bulk JSON Ingestion</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Upload a single college JSON file or an array of college objects. Idempotently parses degrees, fees, cutoffs, and contacts.
            </p>

            <form onSubmit={handleImportSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 mb-1.5 font-medium">Choose .JSON File</label>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-cyan-400 hover:file:bg-slate-700"
                />
              </div>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-800"></div>
                <span className="flex-shrink mx-3 text-slate-500 text-[10px] uppercase">OR PASTE RAW JSON</span>
                <div className="flex-grow border-t border-slate-800"></div>
              </div>

              <div>
                <textarea
                  rows={4}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder='{"name": "Indian Institute of Technology...", ...}'
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-[11px] text-slate-200 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={importing}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
              >
                {importing ? 'Processing & Ingesting...' : 'Start Ingestion into PostgreSQL'}
              </button>
            </form>
          </div>
        </div>

        {/* CSV Export Panel */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-white text-base font-serif mb-1">Spreadsheet CSV Export</h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Generate and download a comprehensive CSV spreadsheet containing all registered colleges, streams, locations, ratings, and accreditations.
            </p>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Format: Comma-Separated Values (CSV)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Fields: ID, Name, Slug, Stream, City, State, Rating</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Compatible with Excel, Sheets, and Pandas</span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={handleExportCSV}
              disabled={exporting}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? 'Generating Spreadsheet...' : 'Download Colleges CSV'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
