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
      <div className="flex items-center gap-2">
        <div className="h-11 w-36 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
          {image ? (
            <img src={image} alt="Security code" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[10px] text-slate-500">{loading ? 'Loading...' : 'Code'}</span>
          )}
        </div>
        <button
          type="button"
          onClick={loadCaptcha}
          className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 border border-slate-700 shrink-0"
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
          placeholder="Enter code"
          className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white uppercase tracking-widest focus:outline-none focus:border-cyan-400"
        />
      </div>
    </div>
  );
};
