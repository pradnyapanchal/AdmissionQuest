import { FilterParams, Institution, CourseLevel } from '@/types';
import { INSTITUTIONS } from './institutions';

export interface FilterResult {
  institutions: Institution[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facetCounts: {
    levels: {
      undergraduate: number;
      postgraduate: number;
      diploma: number;
      doctoral: number;
    };
    categories: Record<string, number>;
    states: Record<string, number>;
    cities: Record<string, number>;
    ownerships: Record<string, number>;
    boards: Record<string, number>;
    branches: Record<string, number>;
  };
}

export function filterInstitutions(params: FilterParams): FilterResult {
  const all = [...INSTITUTIONS];

  // 1. Initial category filter if present
  let filtered = all.filter(item => {
    if (params.category && item.category !== params.category) {
      return false;
    }
    return true;
  });

  // 2. State & City
  if (params.state) {
    const sLower = params.state.toLowerCase();
    filtered = filtered.filter(item => item.state.toLowerCase() === sLower);
  }
  if (params.city) {
    const cLower = params.city.toLowerCase();
    filtered = filtered.filter(item => item.city.toLowerCase() === cLower);
  }

  // 3. Ownership
  if (params.ownership) {
    filtered = filtered.filter(item => item.ownership.toLowerCase() === params.ownership?.toLowerCase());
  }

  // 4. Rating
  if (params.minRating) {
    filtered = filtered.filter(item => item.rating >= (params.minRating || 0));
  }

  // 5. Verified
  if (params.verifiedOnly) {
    filtered = filtered.filter(item => item.verified);
  }

  // 6. Admissions Open
  if (params.admissionsOpenOnly) {
    filtered = filtered.filter(item => item.admissionsOpen);
  }

  // 7. Hostel
  if (params.hostelOnly) {
    filtered = filtered.filter(item => item.hostelAvailable);
  }

  // 8. Board (for boarding schools)
  if (params.board) {
    const bLower = params.board.toLowerCase();
    filtered = filtered.filter(item => 
      item.board?.some(b => b.toLowerCase().includes(bLower))
    );
  }

  // 9. Gender (for boarding schools)
  if (params.gender) {
    filtered = filtered.filter(item => item.gender?.toLowerCase() === params.gender?.toLowerCase());
  }

  // 10. Fee Range
  if (params.minFee !== undefined) {
    filtered = filtered.filter(item => item.feeRange.max >= (params.minFee || 0));
  }
  if (params.maxFee !== undefined) {
    filtered = filtered.filter(item => item.feeRange.min <= (params.maxFee || Infinity));
  }

  // 11. Search query
  if (params.search) {
    const q = params.search.toLowerCase().trim();
    filtered = filtered.filter(item =>
      item.name.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.state.toLowerCase().includes(q) ||
      item.courses.some(c => c.name.toLowerCase().includes(q) || c.branch?.toLowerCase().includes(q))
    );
  }

  // 12. Level Filter ("any of" matching)
  // Undergraduate, Postgraduate, Diploma, Doctoral
  const selectedLevels = (params.level || []).filter(Boolean) as CourseLevel[];
  if (selectedLevels.length > 0) {
    filtered = filtered.filter(item => {
      // Must offer at least one of the selected levels
      return item.courses.some(c => selectedLevels.includes(c.level));
    });

    // 13. Doctoral Mode filter (Full-time vs Part-time) when Doctoral is selected
    if (selectedLevels.includes('doctoral') && params.doctoralMode) {
      const modeReq = params.doctoralMode.toLowerCase();
      filtered = filtered.filter(item => {
        return item.courses.some(c => {
          if (c.level !== 'doctoral') return false;
          if (!c.mode) return true;
          return c.mode.toLowerCase() === modeReq || c.mode.toLowerCase() === 'both';
        });
      });
    }

    // 14. Branch/Programme cross-filter with chosen level!
    // "Branch, programme and exam match the courses of the chosen level only"
    if (params.branch) {
      const brLower = params.branch.toLowerCase();
      filtered = filtered.filter(item => {
        return item.courses.some(c => {
          if (!selectedLevels.includes(c.level)) return false;
          return c.branch?.toLowerCase().includes(brLower) || c.name.toLowerCase().includes(brLower);
        });
      });
    }

    if (params.programme) {
      const pLower = params.programme.toLowerCase();
      filtered = filtered.filter(item => {
        return item.courses.some(c => {
          if (!selectedLevels.includes(c.level)) return false;
          return c.degree.toLowerCase().includes(pLower) || c.name.toLowerCase().includes(pLower);
        });
      });
    }

    if (params.exam) {
      const exLower = params.exam.toLowerCase();
      filtered = filtered.filter(item => {
        return item.courses.some(c => {
          if (!selectedLevels.includes(c.level)) return false;
          return c.examAccepted.some(e => e.toLowerCase().includes(exLower));
        });
      });
    }
  } else {
    // If no specific level chosen, branch/programme/exam match across any course
    if (params.branch) {
      const brLower = params.branch.toLowerCase();
      filtered = filtered.filter(item =>
        item.courses.some(c => c.branch?.toLowerCase().includes(brLower) || c.name.toLowerCase().includes(brLower))
      );
    }
    if (params.programme) {
      const pLower = params.programme.toLowerCase();
      filtered = filtered.filter(item =>
        item.courses.some(c => c.degree.toLowerCase().includes(pLower) || c.name.toLowerCase().includes(pLower))
      );
    }
    if (params.exam) {
      const exLower = params.exam.toLowerCase();
      filtered = filtered.filter(item =>
        item.courses.some(c => c.examAccepted.some(e => e.toLowerCase().includes(exLower)))
      );
    }
  }

  // 15. Sort
  const sort = params.sort || 'relevance';
  if (sort === 'fee_asc') {
    filtered.sort((a, b) => a.feeRange.min - b.feeRange.min);
  } else if (sort === 'fee_desc') {
    filtered.sort((a, b) => b.feeRange.max - a.feeRange.max);
  } else if (sort === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  } else if (sort === 'ranking') {
    filtered.sort((a, b) => {
      const rankA = typeof a.nirfRank === 'number' ? a.nirfRank : 9999;
      const rankB = typeof b.nirfRank === 'number' ? b.nirfRank : 9999;
      return rankA - rankB;
    });
  } else if (sort === 'placement') {
    filtered.sort((a, b) => (b.averagePackage || 0) - (a.averagePackage || 0));
  } else {
    // Relevance: featured first, then verified, then rating
    filtered.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return b.rating - a.rating;
    });
  }

  // 16. Reorder courses on result card so chosen level appears first
  const processedInstitutions = filtered.map(inst => {
    if (selectedLevels.length > 0) {
      const primaryCourses = inst.courses.filter(c => selectedLevels.includes(c.level));
      const otherCourses = inst.courses.filter(c => !selectedLevels.includes(c.level));
      return {
        ...inst,
        courses: [...primaryCourses, ...otherCourses]
      };
    }
    return inst;
  });

  // Calculate dynamic facet counts based on current state/city/category context
  const baseForFacets = all.filter(item => {
    if (params.category && item.category !== params.category) return false;
    if (params.state && item.state.toLowerCase() !== params.state.toLowerCase()) return false;
    return true;
  });

  const levelCounts = {
    undergraduate: baseForFacets.filter(i => i.courses.some(c => c.level === 'undergraduate')).length,
    postgraduate: baseForFacets.filter(i => i.courses.some(c => c.level === 'postgraduate')).length,
    diploma: baseForFacets.filter(i => i.courses.some(c => c.level === 'diploma')).length,
    doctoral: baseForFacets.filter(i => i.courses.some(c => c.level === 'doctoral')).length,
  };

  const statesCount: Record<string, number> = {};
  const citiesCount: Record<string, number> = {};
  const ownershipCount: Record<string, number> = {};
  const boardsCount: Record<string, number> = {};
  const branchesCount: Record<string, number> = {};

  baseForFacets.forEach(i => {
    statesCount[i.state] = (statesCount[i.state] || 0) + 1;
    citiesCount[i.city] = (citiesCount[i.city] || 0) + 1;
    ownershipCount[i.ownership] = (ownershipCount[i.ownership] || 0) + 1;
    i.board?.forEach(b => {
      boardsCount[b] = (boardsCount[b] || 0) + 1;
    });
    i.courses.forEach(c => {
      if (c.branch) {
        branchesCount[c.branch] = (branchesCount[c.branch] || 0) + 1;
      }
    });
  });

  // Pagination (20 cards per page)
  const page = Math.max(1, params.page || 1);
  const limit = params.limit || 20;
  const total = processedInstitutions.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const paginated = processedInstitutions.slice((page - 1) * limit, page * limit);

  return {
    institutions: paginated,
    total,
    page,
    limit,
    totalPages,
    facetCounts: {
      levels: levelCounts,
      categories: {
        boarding_school: all.filter(i => i.category === 'boarding_school').length,
        engineering_college: all.filter(i => i.category === 'engineering_college').length,
        management_college: all.filter(i => i.category === 'management_college').length,
      },
      states: statesCount,
      cities: citiesCount,
      ownerships: ownershipCount,
      boards: boardsCount,
      branches: branchesCount
    }
  };
}
