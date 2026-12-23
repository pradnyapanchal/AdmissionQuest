'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface ImageCaptchaFieldProps {
  token: string;
  code: string;
  onTokenChange: (token: string) => void;
  onCodeChange: (code: string) => void;
  light?: boolean;
}

export const ImageCaptchaField: React.FC<ImageCaptchaFieldProps> = ({
  code,
  onTokenChange,
  onCodeChange,
  light = false,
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
      <label className={`block text-[11px] font-semibold ${light ? 'text-[#1e3a8a]' : 'text-slate-300'}`}>
        Security Image Code
      </label>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div className={`h-11 sm:h-12 w-32 sm:w-40 rounded-xl flex items-center justify-center overflow-hidden shrink-0 shadow-inner ${light ? 'bg-[#0b1e4d] border border-[#93c5fd]' : 'bg-[#04102b] border border-blue-400/30'}`}>
          {image ? (
            <img src={image} alt="Security code" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[11px] text-slate-300">{loading ? 'Loading...' : 'Unavailable'}</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => void loadCaptcha(false)}
          className={`h-11 sm:h-12 px-2.5 rounded-xl text-xs font-semibold border shrink-0 transition cursor-pointer ${
            light
              ? 'bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe]'
              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700'
          }`}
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
          className={`h-11 sm:h-12 flex-1 min-w-[84px] px-3 text-xs font-semibold rounded-xl border uppercase tracking-[0.15em] placeholder:normal-case placeholder:tracking-normal focus:outline-none ${
            light
              ? 'bg-[#f8fbff] border-[#bfdbfe] text-[#0b1e4d] placeholder:text-slate-400 focus:border-[#1d4ed8]'
              : 'bg-slate-950/90 border-slate-700 text-white focus:border-cyan-400'
          }`}
        />
      </div>
    </div>
  );
};
