import React from 'react';

export function ListingSkeleton() {
  return (
    <div className="min-h-screen bg-[#f3f7ff] animate-pulse">
      <div className="h-16 bg-[#0b1e4d]" />
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        <div className="h-12 rounded-2xl bg-white border border-[#bfdbfe]" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="hidden lg:block h-96 rounded-2xl bg-white border border-slate-200" />
          <div className="lg:col-span-3 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 p-4 flex gap-4">
                <div className="w-40 sm:w-52 h-full rounded-xl bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-3 py-1">
                  <div className="h-5 w-2/3 rounded bg-slate-200" />
                  <div className="h-3.5 w-1/3 rounded bg-slate-100" />
                  <div className="h-3.5 w-full rounded bg-slate-100" />
                  <div className="h-8 w-36 rounded-lg bg-slate-200 mt-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-[#f3f7ff] animate-pulse">
      <div className="h-16 bg-[#0b1e4d]" />
      <div className="bg-[#dce9ff] py-8 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="h-8 w-3/4 rounded bg-white/70" />
            <div className="h-4 w-1/2 rounded bg-white/60" />
            <div className="h-16 w-full rounded bg-white/50" />
          </div>
          <div className="h-52 rounded-2xl bg-white/70" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
        <div className="h-11 rounded-xl bg-white border border-slate-200" />
        <div className="h-64 rounded-2xl bg-white border border-slate-200" />
      </div>
    </div>
  );
}
