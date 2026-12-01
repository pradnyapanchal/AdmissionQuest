import React from 'react';

export function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] animate-pulse p-6 md:p-10 space-y-8" aria-label="Loading homepage">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between">
        <div className="h-9 w-44 rounded-lg bg-[#0c1d36]" />
        <div className="flex gap-3">
          <div className="h-9 w-24 rounded-full bg-[#0c1d36]" />
          <div className="h-9 w-24 rounded-full bg-[#0c1d36]" />
          <div className="h-9 w-32 rounded-full bg-[#102647]" />
        </div>
      </div>
      <div className="max-w-[1440px] mx-auto py-12 space-y-5">
        <div className="h-10 w-2/3 max-w-2xl rounded-xl bg-[#102647]" />
        <div className="h-5 w-1/2 max-w-xl rounded-lg bg-[#0e203c]" />
        <div className="h-14 w-full max-w-2xl rounded-2xl bg-[#08162a] border border-[#8cafeb]/15" />
      </div>
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-44 rounded-2xl bg-[#08162a] border border-[#8cafeb]/15 p-5 space-y-3">
            <div className="h-4 w-3/4 rounded bg-[#102647]" />
            <div className="h-3 w-1/2 rounded bg-[#0e203c]" />
            <div className="h-20 w-full rounded-xl bg-[#040d1a]/70" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListingSkeleton() {
  return (
    <div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] animate-pulse p-6 md:p-10 space-y-6" aria-label="Loading directory">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between">
        <div className="h-9 w-44 rounded-lg bg-[#0c1d36]" />
        <div className="h-9 w-36 rounded-full bg-[#0c1d36]" />
      </div>
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 h-[420px] rounded-2xl bg-[#08162a] border border-[#8cafeb]/15" />
        <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-2xl bg-[#08162a] border border-[#8cafeb]/15 p-5 space-y-3">
              <div className="h-4 w-3/4 rounded bg-[#102647]" />
              <div className="h-3 w-1/2 rounded bg-[#0e203c]" />
              <div className="h-16 w-full rounded-xl bg-[#040d1a]/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileRouteSkeleton() {
  return (
    <div className="min-h-screen bg-[#040d1a] text-[#e8f0fb] animate-pulse pb-16" aria-label="Loading profile">
      <div className="w-full border-b border-[rgba(140,175,235,0.14)] px-4 md:px-8 py-3">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center">
          <div className="h-8 w-40 rounded-lg bg-[#0c1d36]" />
          <div className="h-9 w-32 rounded-full bg-[#0c1d36]" />
        </div>
      </div>
      <div className="w-full bg-[#071529] px-4 md:px-8 py-8">
        <div className="max-w-[1440px] mx-auto flex items-center gap-5">
          <div className="w-[88px] h-[88px] rounded-2xl bg-[#102647] shrink-0" />
          <div className="space-y-3 flex-1">
            <div className="h-7 w-2/3 max-w-md rounded bg-[#102647]" />
            <div className="h-4 w-1/2 max-w-sm rounded bg-[#0e203c]" />
          </div>
        </div>
      </div>
      <div className="w-full px-4 md:px-8 pt-6">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-7">
          <div className="space-y-4">
            <div className="h-11 w-full rounded-xl bg-[#08162a]" />
            <div className="h-52 w-full rounded-2xl bg-[#08162a]" />
          </div>
          <div className="h-64 w-full rounded-2xl bg-[#08162a]" />
        </div>
      </div>
    </div>
  );
}
