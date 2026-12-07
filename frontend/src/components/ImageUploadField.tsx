'use client';

import React, { useRef, useState } from 'react';
import { Upload, Loader2, X } from 'lucide-react';
import { api } from '@/lib/api';

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  className?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'https://... or drag & drop / upload JPG, PNG, WebP',
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [err, setErr] = useState('');

  const uploadFile = async (file: File) => {
    setUploading(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/sections/upload-media/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.url) {
        onChange(res.data.url);
      }
    } catch (error: any) {
      setErr(error?.response?.data?.error || 'Upload failed. Check image format.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  };

  return (
    <div
      className={`space-y-1.5 ${className}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) uploadFile(file);
      }}
    >
      {label && <label className="block text-[11px] font-semibold text-slate-700">{label}</label>}
      <div
        className={`flex items-center gap-2 rounded-lg p-1 border transition ${
          dragging ? 'border-blue-500 bg-blue-50' : 'border-transparent'
        }`}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0f1e3d] hover:bg-[#1a3366] text-white text-xs font-medium cursor-pointer shrink-0 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Remove image"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" /> Remove
          </button>
        )}
      </div>
      {err && <p className="text-[11px] text-rose-600">{err}</p>}
      {value && (
        <div className="relative w-fit mt-1.5 flex items-center gap-2">
          <img src={value} alt="Preview" className="h-20 w-20 rounded-xl border-2 border-blue-200 object-cover bg-slate-100 shadow-xs" />
          <span className="text-[10px] text-emerald-700 font-semibold">Image Preview Ready</span>
        </div>
      )}
    </div>
  );
};
