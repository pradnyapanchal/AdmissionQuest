'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Institution } from '@/types';
import { INSTITUTIONS } from '@/data/institutions';

interface CompareContextType {
  selectedIds: string[];
  selectedInstitutions: Institution[];
  addToCompare: (id: string) => boolean;
  removeFromCompare: (id: string) => void;
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  isComparing: (id: string) => boolean;
  isCompareDrawerOpen: boolean;
  setIsCompareDrawerOpen: (open: boolean) => void;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isCompareDrawerOpen, setIsCompareDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('aq_compare_ids');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSelectedIds(parsed.slice(0, 3));
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const saveIds = (ids: string[]) => {
    setSelectedIds(ids);
    try {
      localStorage.setItem('aq_compare_ids', JSON.stringify(ids));
    } catch (e) {
      // ignore
    }
  };

  const addToCompare = (id: string): boolean => {
    if (selectedIds.includes(id)) return true;
    if (selectedIds.length >= 3) {
      alert('You can compare a maximum of 3 institutions simultaneously.');
      return false;
    }
    const next = [...selectedIds, id];
    saveIds(next);
    return true;
  };

  const removeFromCompare = (id: string) => {
    const next = selectedIds.filter(i => i !== id);
    saveIds(next);
  };

  const toggleCompare = (id: string) => {
    if (selectedIds.includes(id)) {
      removeFromCompare(id);
    } else {
      addToCompare(id);
    }
  };

  const clearCompare = () => {
    saveIds([]);
  };

  const isComparing = (id: string) => selectedIds.includes(id);

  const selectedInstitutions = selectedIds
    .map(id => INSTITUTIONS.find(i => i.id === id || i.slug === id))
    .filter(Boolean) as Institution[];

  return (
    <CompareContext.Provider
      value={{
        selectedIds,
        selectedInstitutions,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        clearCompare,
        isComparing,
        isCompareDrawerOpen,
        setIsCompareDrawerOpen,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return context;
}
