export type Category = 'boarding_school' | 'engineering_college' | 'management_college';

export type CourseLevel = 'undergraduate' | 'postgraduate' | 'diploma' | 'doctoral';

export type DoctoralMode = 'Full-time' | 'Part-time' | 'Both';

export interface Course {
  id: string;
  name: string;
  degree: string;
  level: CourseLevel;
  branch?: string;
  specialisation?: string;
  specialization?: string;
  duration: string;
  durationYears?: number;
  annualFee: number;
  feePerYear?: number;
  totalFee?: number;
  seats: number;
  eligibility: string;
  minEligibility?: string;
  examAccepted: string[];
  lastCutoff?: string;
  cutoffsByYear?: Record<string, Record<string, string>>;
  // Doctoral fields
  mode?: DoctoralMode;
  research_areas?: string[];
  fellowship_or_stipend?: string;
  supervisor_required?: boolean;
  intake_per_year?: number;
  doctoralFulltime?: boolean;
  doctoralParttime?: boolean;
}

export interface FacultyMember {
  name: string;
  role: string;
  qualification: string;
  experience: string;
  photo?: string;
}

export interface Review {
  id: string;
  author: string;
  role: string;
  date: string;
  rating: number;
  comment: string;
  status: 'approved' | 'pending';
}

export interface Institution {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: Category;
  ownership: 'Government' | 'Private' | 'Autonomous';
  establishedYear: number;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  rating: number;
  reviewCount: number;
  ratingBreakdown?: {
    academics: number;
    placements: number;
    faculty: number;
    campusLife: number;
    valueForMoney: number;
  };
  verified: boolean;
  admissionsOpen: boolean;
  featured: boolean;
  recommended: boolean;
  completenessScore: number;
  approvalStatus: 'approved' | 'pending';
  logo: string;
  coverImage: string;
  gallery: string[];
  videos?: string[];
  naacGrade?: string;
  nirfRank?: number | string;
  aicteApproved?: boolean;
  nbaAccredited?: boolean;
  campusSize?: string;
  affiliatedUniversity?: string;
  hostelAvailable: boolean;
  hostelFeePerYear?: number;
  feeRange: { min: number; max: number };
  averagePackage?: number;
  highestPackage?: number;
  medianPackage?: number;
  placementPercentage?: number;
  topRecruiters?: string[];
  placementHistory?: { year: string; avgPackage: number; highestPackage: number; percentage: number }[];
  // Boarding schools
  board?: string[];
  gender?: 'Co-ed' | 'Boys' | 'Girls';
  classesOffered?: string;
  dailyRoutine?: { time: string; activity: string }[];
  classWiseFees?: { classGrade: string; tuitionFee: number; boardingFee: number; totalFee: number }[];
  academicResults?: { exam: string; passRate: string; topScore: string; avgScore: string }[];
  // Common details
  about: string;
  highlights: string[];
  facilities: string[];
  admissionProcess: { step: number; title: string; description: string }[];
  importantDates?: { event: string; date: string }[];
  scholarships?: string[];
  courses: Course[];
  faculty?: FacultyMember[];
  studentFacultyRatio?: string;
  reviews?: Review[];
  faqs?: { question: string; answer: string }[];
}

export interface FilterParams {
  category?: Category;
  state?: string;
  city?: string;
  level?: string[]; // array of levels: 'undergraduate', 'postgraduate', 'diploma', 'doctoral'
  doctoralMode?: string;
  branch?: string;
  programme?: string;
  exam?: string;
  board?: string;
  gender?: string;
  minFee?: number;
  maxFee?: number;
  ownership?: string;
  minRating?: number;
  verifiedOnly?: boolean;
  admissionsOpenOnly?: boolean;
  hostelOnly?: boolean;
  naacOnly?: boolean;
  search?: string;
  sort?: 'relevance' | 'fee_asc' | 'fee_desc' | 'rating' | 'ranking' | 'placement';
  page?: number;
  limit?: number;
}
