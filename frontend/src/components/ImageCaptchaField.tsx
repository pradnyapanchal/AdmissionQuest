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

  const loadCaptcha = useCallback(async (retry = true) => {
    setLoading(true);
    try {
      const res = await api.get('/auth/captcha/');
      onTokenChange(res.data?.token || '');
      setImage(res.data?.image || '');
    } catch {
      if (retry) {
        setTimeout(() => { void loadCaptcha(false); }, 1500);
      }
    }
    finally {
      setLoading(false);
    }
  }, [onTokenChange]);

  useEffect(() => {
    void loadCaptcha();
  }, [loadCaptcha]);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold text-slate-300">
        Security Image Code
      </label>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div className="h-12 w-40 rounded-xl bg-[#04102b] border border-blue-400/30 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
          {image ? (
            <img src={image} alt="Security code" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[11px] text-slate-400">{loading ? 'Loading...' : 'Unavailable'}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadCaptcha(false)}
          className="h-12 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 shrink-0 transition cursor-pointer"
          title="Refresh image code"
        >
          Refresh
        </button>
        <input
          type="text"
          required={Boolean(image)}
          maxLength={8}
          value={code}
          onChange={(e) => onCodeChange(e.target.value.toUpperCase())}
          placeholder="Code"
          className="h-12 w-full min-w-[90px] px-3 text-xs font-semibold rounded-xl bg-slate-950/90 border border-slate-700 text-white uppercase tracking-[0.15em] placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:border-cyan-400"
        />
      </div>
    </div>
  );
};
