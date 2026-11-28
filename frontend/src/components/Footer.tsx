import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, Database, Award, ArrowUpRight } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#030814] border-t border-cyan-900/30 text-slate-400 text-sm mt-20">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center">
                <Compass className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-white font-serif tracking-tight">
                Admission<span className="text-cyan-400">Quest</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              India's transparent higher education discovery portal. Powered by Django REST Framework & PostgreSQL with verified metrics on placements, fees, and admissions.
            </p>
            <div className="flex items-center gap-2 text-xs text-cyan-400">
              <Database className="w-3.5 h-3.5" />
              <span>PostgreSQL Production Ready</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-4">Colleges & Streams</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/colleges?stream=Engineering" className="hover:text-cyan-400 transition-colors">Engineering Colleges</Link></li>
              <li><Link to="/colleges?stream=Management" className="hover:text-cyan-400 transition-colors">Management & B-Schools</Link></li>
              <li><Link to="/colleges?ownership=Public/Govt" className="hover:text-cyan-400 transition-colors">Government & IITs/IIMs</Link></li>
              <li><Link to="/colleges?ownership=Private" className="hover:text-cyan-400 transition-colors">Top Private Universities</Link></li>
            </ul>
          </div>

          {/* Portal Features */}
          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-4">Transparency</h4>
            <ul className="space-y-2 text-xs">
              <li><span className="text-slate-400">NIRF & NAAC Verified Data</span></li>
              <li><span className="text-slate-400">Transparent Fee Structures</span></li>
              <li><span className="text-slate-400">Audited Placement Packages</span></li>
              <li><span className="text-slate-400">Cutoffs & Category Quotas</span></li>
            </ul>
          </div>

          {/* Super Admin & API */}
          <div>
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase mb-4">Administration</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/admin/login" className="flex items-center gap-1 hover:text-cyan-400 transition-colors">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Super Admin Portal</span>
                </Link>
              </li>
              <li>
                <a href="http://localhost:8000/api/docs/" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-cyan-400 transition-colors">
                  <span>OpenAPI / Swagger Docs</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
              <li>
                <a href="http://localhost:8000/health/" target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-cyan-400 transition-colors">
                  <span>API Health Check</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} AdmissionQuest Portal. All data verified from institutional disclosures.</div>
          <div className="flex gap-6">
            <Link to="/colleges" className="hover:text-slate-300">Colleges Directory</Link>
            <Link to="/admin" className="hover:text-slate-300">Admin Control</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
