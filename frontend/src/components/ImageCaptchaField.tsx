'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ImageCaptchaFieldProps {
  token: string;
  code: string;
  onTokenChange: (token: string) => void;
  onCodeChange: (code: string) => void;
}

export const ImageCaptchaField: React.FC<ImageCaptchaFieldProps> = ({
  code,
  onTokenChange,
  onCodeChange,
}) => {
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);

  const loadCaptcha = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/captcha/');
      onTokenChange(res.data?.token || '');
      setImage(res.data?.image || '');
    } catch { /* ignore */ }
    finally {
      setLoading(false);
    }
  }, [onTokenChange]);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha]);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold text-slate-300">
        Security Image Code
      </label>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <div className="h-12 w-44 rounded-xl bg-[#04102b] border border-blue-400/30 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
          {image ? (
            <img src={image} alt="Security code" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[11px] text-slate-400">{loading ? 'Loading...' : 'Code'}</span>
          )}
        </div>
        <button
          type="button"
          onClick={loadCaptcha}
          className="h-12 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 shrink-0 transition cursor-pointer"
          title="Refresh image code"
        >
          Refresh
        </button>
        <input
          type="text"
          required
          maxLength={8}
          value={code}
          onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
          placeholder="ENTER CODE"
          className="h-12 w-full min-w-[120px] px-3.5 text-xs font-semibold rounded-xl bg-slate-950/90 border border-slate-700 text-white uppercase tracking-[0.2em] focus:outline-none focus:border-cyan-400"
        />
      </div>
    </div>
  );
};
