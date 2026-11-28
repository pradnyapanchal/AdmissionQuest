const fs = require('fs');
const path = require('path');

const colleges = [
  { id: 1, cat: 'engineering_college', name: 'Skyline Institute of Technology', shortName: 'SIT', city: 'Bengaluru', state: 'Karnataka', rating: 4.7, reviewCount: 512, nirfRank: 38, naacGrade: 'A++', nbaAccredited: true, averagePackage: 14.2, highestPackage: 52.0, establishedYear: 1998, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'sit-1', name: 'B.Tech', degree: 'B.Tech', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 180, annualFee: 320000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['JEE Main'] },
      { id: 'sit-2', name: 'B.Tech', degree: 'B.Tech', branch: 'ECE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 290000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['JEE Main'] },
      { id: 'sit-3', name: 'B.Tech', degree: 'B.Tech', branch: 'AI/ML', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 340000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['JEE Main'] },
      { id: 'sit-4', name: 'M.Tech', degree: 'M.Tech', branch: 'CSE', level: 'postgraduate', duration: '2 years', seats: 36, annualFee: 220000, eligibility: 'B.Tech / B.E. min 55%', examAccepted: ['GATE'] },
      { id: 'sit-5', name: 'M.Tech', degree: 'M.Tech', branch: 'ECE', level: 'postgraduate', duration: '2 years', seats: 24, annualFee: 200000, eligibility: 'B.Tech / B.E. min 55%', examAccepted: ['GATE'] },
      { id: 'sit-6', name: 'Ph.D.', degree: 'Ph.D.', branch: 'CSE', level: 'doctoral', duration: '3 to 5 years', seats: 10, annualFee: 30000, eligibility: 'Master degree, min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Full-time', research_areas: ['Machine learning', 'Distributed systems'], fellowship_or_stipend: 'Rs 37,000 per month', supervisor_required: true },
      { id: 'sit-7', name: 'Ph.D.', degree: 'Ph.D.', branch: 'ECE', level: 'doctoral', duration: '3 to 5 years', seats: 6, annualFee: 30000, eligibility: 'Master degree, min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Part-time', research_areas: ['VLSI', 'Signal processing'], fellowship_or_stipend: 'Employer sponsored', supervisor_required: true }
    ]
  },
  { id: 2, cat: 'engineering_college', name: 'Himalayan Institute of Engineering', shortName: 'HIE', city: 'Dehradun', state: 'Uttarakhand', rating: 4.4, reviewCount: 240, nirfRank: 92, naacGrade: 'A', nbaAccredited: true, averagePackage: 8.6, highestPackage: 31.0, establishedYear: 2004, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'hie-1', name: 'B.Tech', degree: 'B.Tech', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 240000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['JEE Main'] },
      { id: 'hie-2', name: 'B.Tech', degree: 'B.Tech', branch: 'Mechanical', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 210000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['JEE Main'] },
      { id: 'hie-3', name: 'B.Tech', degree: 'B.Tech', branch: 'Civil', level: 'undergraduate', duration: '4 years', seats: 60, annualFee: 190000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['JEE Main'] },
      { id: 'hie-4', name: 'M.Tech', degree: 'M.Tech', branch: 'CSE', level: 'postgraduate', duration: '2 years', seats: 18, annualFee: 160000, eligibility: 'B.Tech min 55%', examAccepted: ['GATE'] }
    ]
  },
  { id: 3, cat: 'engineering_college', name: 'Deccan College of Engineering', shortName: 'DCE', city: 'Pune', state: 'Maharashtra', rating: 4.5, reviewCount: 380, nirfRank: 61, naacGrade: 'A+', nbaAccredited: true, averagePackage: 9.8, highestPackage: 42.0, establishedYear: 1962, ownership: 'Government', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'dce-1', name: 'B.E.', degree: 'B.E.', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 150, annualFee: 110000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['MHT CET', 'JEE Main'] },
      { id: 'dce-2', name: 'B.E.', degree: 'B.E.', branch: 'Mechanical', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 100000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['MHT CET', 'JEE Main'] },
      { id: 'dce-3', name: 'B.E.', degree: 'B.E.', branch: 'Civil', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 90000, eligibility: 'Class 12 PCM, min 50%', examAccepted: ['MHT CET', 'JEE Main'] },
      { id: 'dce-4', name: 'M.E.', degree: 'M.E.', branch: 'CSE', level: 'postgraduate', duration: '2 years', seats: 30, annualFee: 90000, eligibility: 'B.E. min 55%', examAccepted: ['GATE'] },
      { id: 'dce-5', name: 'Ph.D.', degree: 'Ph.D.', branch: 'Mechanical', level: 'doctoral', duration: '3 to 5 years', seats: 6, annualFee: 30000, eligibility: 'M.E./M.Tech min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Full-time', research_areas: ['Thermal engineering', 'Design'], fellowship_or_stipend: 'Rs 31,000 per month', supervisor_required: true }
    ]
  },
  { id: 4, cat: 'engineering_college', name: 'Orchard Tech University', shortName: 'OTU', city: 'Hyderabad', state: 'Telangana', rating: 4.6, reviewCount: 430, nirfRank: 45, naacGrade: 'A+', nbaAccredited: true, averagePackage: 12.4, highestPackage: 48.0, establishedYear: 2008, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'otu-1', name: 'B.Tech', degree: 'B.Tech', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 240, annualFee: 360000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['TS EAMCET', 'JEE Main'] },
      { id: 'otu-2', name: 'B.Tech', degree: 'B.Tech', branch: 'AI/ML', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 380000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['TS EAMCET', 'JEE Main'] },
      { id: 'otu-3', name: 'B.Tech', degree: 'B.Tech', branch: 'ECE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 320000, eligibility: 'Class 12 PCM, min 60%', examAccepted: ['TS EAMCET', 'JEE Main'] },
      { id: 'otu-4', name: 'M.Tech', degree: 'M.Tech', branch: 'AI/ML', level: 'postgraduate', duration: '2 years', seats: 24, annualFee: 240000, eligibility: 'B.Tech min 55%', examAccepted: ['GATE'] },
      { id: 'otu-5', name: 'Ph.D.', degree: 'Ph.D.', branch: 'CSE', level: 'doctoral', duration: '3 to 5 years', seats: 12, annualFee: 30000, eligibility: 'Master degree min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Full-time', research_areas: ['AI', 'Cyber security'], fellowship_or_stipend: 'Rs 40,000 per month', supervisor_required: true }
    ]
  },
  { id: 5, cat: 'engineering_college', name: 'Riverstone Engineering College', shortName: 'REC', city: 'Chennai', state: 'Tamil Nadu', rating: 4.2, reviewCount: 190, nirfRank: 118, naacGrade: 'A', nbaAccredited: false, averagePackage: 6.9, highestPackage: 22.0, establishedYear: 1996, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'rec-1', name: 'B.E.', degree: 'B.E.', branch: 'ECE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 140000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['TNEA', 'JEE Main'] },
      { id: 'rec-2', name: 'B.E.', degree: 'B.E.', branch: 'Electrical', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 130000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['TNEA', 'JEE Main'] },
      { id: 'rec-3', name: 'B.E.', degree: 'B.E.', branch: 'Mechanical', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 130000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['TNEA', 'JEE Main'] },
      { id: 'rec-4', name: 'Diploma', degree: 'Diploma', branch: 'Mechanical', level: 'diploma', duration: '3 years', seats: 60, annualFee: 60000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'rec-5', name: 'Diploma', degree: 'Diploma', branch: 'Electrical', level: 'diploma', duration: '3 years', seats: 60, annualFee: 60000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] }
    ]
  },
  { id: 6, cat: 'engineering_college', name: 'Coastal Polytechnic and Engineering', shortName: 'CPE', city: 'Mangaluru', state: 'Karnataka', rating: 4.1, reviewCount: 96, nirfRank: undefined, naacGrade: 'B++', nbaAccredited: false, averagePackage: 4.8, highestPackage: 12.0, establishedYear: 1989, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'cpe-1', name: 'Diploma', degree: 'Diploma', branch: 'Civil', level: 'diploma', duration: '3 years', seats: 60, annualFee: 50000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'cpe-2', name: 'Diploma', degree: 'Diploma', branch: 'CSE', level: 'diploma', duration: '3 years', seats: 60, annualFee: 55000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'cpe-3', name: 'Diploma', degree: 'Diploma', branch: 'Mechanical', level: 'diploma', duration: '3 years', seats: 60, annualFee: 50000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'cpe-4', name: 'B.E.', degree: 'B.E.', branch: 'Civil', level: 'undergraduate', duration: '4 years', seats: 60, annualFee: 120000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['KCET'] }
    ]
  },
  { id: 7, cat: 'engineering_college', name: 'Kaveri School of Engineering', shortName: 'KSE', city: 'Mysuru', state: 'Karnataka', rating: 4.3, reviewCount: 154, nirfRank: 140, naacGrade: 'A', nbaAccredited: false, averagePackage: 7.2, highestPackage: 26.0, establishedYear: 2000, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'kse-1', name: 'B.E.', degree: 'B.E.', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 180000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['KCET', 'COMEDK'] },
      { id: 'kse-2', name: 'B.E.', degree: 'B.E.', branch: 'ECE', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 170000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['KCET', 'COMEDK'] },
      { id: 'kse-3', name: 'M.Tech', degree: 'M.Tech', branch: 'ECE', level: 'postgraduate', duration: '2 years', seats: 18, annualFee: 120000, eligibility: 'B.E. min 55%', examAccepted: ['GATE'] },
      { id: 'kse-4', name: 'Ph.D.', degree: 'Ph.D.', branch: 'ECE', level: 'doctoral', duration: '3 to 5 years', seats: 4, annualFee: 30000, eligibility: 'Master degree min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Part-time', research_areas: ['Embedded systems'], fellowship_or_stipend: 'Self funded', supervisor_required: true }
    ]
  },
  { id: 8, cat: 'engineering_college', name: 'Aravalli Institute of Technology', shortName: 'AIT', city: 'Jaipur', state: 'Rajasthan', rating: 3.9, reviewCount: 70, nirfRank: undefined, naacGrade: 'B+', nbaAccredited: false, averagePackage: 4.4, highestPackage: 14.0, establishedYear: 2010, ownership: 'Private', hostelAvailable: true, verified: false, admissionsOpen: false,
    courses: [
      { id: 'ait-1', name: 'B.Tech', degree: 'B.Tech', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 90, annualFee: 150000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['JEE Main', 'REAP'] },
      { id: 'ait-2', name: 'B.Tech', degree: 'B.Tech', branch: 'Civil', level: 'undergraduate', duration: '4 years', seats: 60, annualFee: 130000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['JEE Main', 'REAP'] },
      { id: 'ait-3', name: 'Diploma', degree: 'Diploma', branch: 'Civil', level: 'diploma', duration: '3 years', seats: 60, annualFee: 45000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] }
    ]
  },
  { id: 9, cat: 'engineering_college', name: 'Northgate Institute of Technology', shortName: 'NITD', city: 'Delhi', state: 'Delhi', rating: 4.5, reviewCount: 305, nirfRank: 52, naacGrade: 'A+', nbaAccredited: true, averagePackage: 11.5, highestPackage: 44.0, establishedYear: 1999, ownership: 'Autonomous', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'nitd-1', name: 'B.Tech', degree: 'B.Tech', branch: 'CSE', level: 'undergraduate', duration: '4 years', seats: 150, annualFee: 300000, eligibility: 'Class 12 PCM min 60%', examAccepted: ['JEE Main'] },
      { id: 'nitd-2', name: 'B.Tech', degree: 'B.Tech', branch: 'ECE', level: 'undergraduate', duration: '4 years', seats: 120, annualFee: 280000, eligibility: 'Class 12 PCM min 60%', examAccepted: ['JEE Main'] },
      { id: 'nitd-3', name: 'B.Tech', degree: 'B.Tech', branch: 'Electrical', level: 'undergraduate', duration: '4 years', seats: 60, annualFee: 260000, eligibility: 'Class 12 PCM min 60%', examAccepted: ['JEE Main'] },
      { id: 'nitd-4', name: 'M.Tech', degree: 'M.Tech', branch: 'CSE', level: 'postgraduate', duration: '2 years', seats: 30, annualFee: 210000, eligibility: 'B.Tech min 55%', examAccepted: ['GATE'] },
      { id: 'nitd-5', name: 'Ph.D.', degree: 'Ph.D.', branch: 'CSE', level: 'doctoral', duration: '3 to 5 years', seats: 8, annualFee: 30000, eligibility: 'Master degree min 60%', examAccepted: ['GATE', 'UGC NET'], mode: 'Full-time', research_areas: ['Data science', 'Networks'], fellowship_or_stipend: 'Rs 35,000 per month', supervisor_required: true }
    ]
  },
  { id: 10, cat: 'engineering_college', name: 'Meadow Technical Campus', shortName: 'MTC', city: 'Pune', state: 'Maharashtra', rating: 4.0, reviewCount: 88, nirfRank: undefined, naacGrade: 'B++', nbaAccredited: false, averagePackage: 5.2, highestPackage: 16.0, establishedYear: 2006, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'mtc-1', name: 'Diploma', degree: 'Diploma', branch: 'Mechanical', level: 'diploma', duration: '3 years', seats: 60, annualFee: 50000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'mtc-2', name: 'Diploma', degree: 'Diploma', branch: 'CSE', level: 'diploma', duration: '3 years', seats: 60, annualFee: 55000, eligibility: 'Class 10 min 45%', examAccepted: ['State polytechnic test'] },
      { id: 'mtc-3', name: 'B.E.', degree: 'B.E.', branch: 'Mechanical', level: 'undergraduate', duration: '4 years', seats: 60, annualFee: 120000, eligibility: 'Class 12 PCM min 50%', examAccepted: ['MHT CET'] }
    ]
  },
  { id: 11, cat: 'management_college', name: 'Crestview School of Management', shortName: 'CSM', city: 'Mumbai', state: 'Maharashtra', rating: 4.6, reviewCount: 410, nirfRank: 24, naacGrade: 'A++', nbaAccredited: true, averagePackage: 18.5, highestPackage: 62.0, establishedYear: 1990, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'csm-1', name: 'MBA', degree: 'MBA', branch: 'Marketing', level: 'postgraduate', duration: '2 years', seats: 90, annualFee: 1100000, eligibility: 'Graduate with min 50%', examAccepted: ['CAT'] },
      { id: 'csm-2', name: 'MBA', degree: 'MBA', branch: 'Finance', level: 'postgraduate', duration: '2 years', seats: 90, annualFee: 1100000, eligibility: 'Graduate with min 50%', examAccepted: ['CAT'] },
      { id: 'csm-3', name: 'PGDM', degree: 'PGDM', branch: 'Business Analytics', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 1000000, eligibility: 'Graduate with min 50%', examAccepted: ['XAT'] },
      { id: 'csm-4', name: 'Doctor of Management', degree: 'Doctor of Management', branch: 'Management', level: 'doctoral', duration: '3 to 5 years', seats: 6, annualFee: 50000, eligibility: 'Master degree min 60%', examAccepted: ['UGC NET', 'GATE'], mode: 'Full-time', research_areas: ['Consumer behaviour', 'Finance'], fellowship_or_stipend: 'Rs 42,000 per month', supervisor_required: true }
    ]
  },
  { id: 12, cat: 'management_college', name: 'Harbor Institute of Business', shortName: 'HIB', city: 'Bengaluru', state: 'Karnataka', rating: 4.4, reviewCount: 260, nirfRank: 41, naacGrade: 'A+', nbaAccredited: true, averagePackage: 12.4, highestPackage: 38.0, establishedYear: 2002, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'hib-1', name: 'BBA', degree: 'BBA', branch: 'General', level: 'undergraduate', duration: '3 years', seats: 120, annualFee: 320000, eligibility: 'Class 12 min 50%', examAccepted: ['CUET', 'IPMAT'] },
      { id: 'hib-2', name: 'MBA', degree: 'MBA', branch: 'HR', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 800000, eligibility: 'Graduate min 50%', examAccepted: ['CAT'] },
      { id: 'hib-3', name: 'MBA', degree: 'MBA', branch: 'Marketing', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 800000, eligibility: 'Graduate min 50%', examAccepted: ['MAT'] },
      { id: 'hib-4', name: 'PGDM', degree: 'PGDM', branch: 'Finance', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 900000, eligibility: 'Graduate min 50%', examAccepted: ['CMAT'] }
    ]
  },
  { id: 13, cat: 'management_college', name: 'Silverleaf Management Institute', shortName: 'SMI', city: 'Dehradun', state: 'Uttarakhand', rating: 4.1, reviewCount: 110, nirfRank: undefined, naacGrade: 'A', nbaAccredited: false, averagePackage: 7.1, highestPackage: 20.0, establishedYear: 2009, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'smi-1', name: 'BMS', degree: 'BMS', branch: 'General', level: 'undergraduate', duration: '3 years', seats: 90, annualFee: 180000, eligibility: 'Class 12 min 50%', examAccepted: ['CUET'] },
      { id: 'smi-2', name: 'MBA', degree: 'MBA', branch: 'HR', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 450000, eligibility: 'Graduate min 50%', examAccepted: ['MAT'] },
      { id: 'smi-3', name: 'MBA', degree: 'MBA', branch: 'Operations', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 450000, eligibility: 'Graduate min 50%', examAccepted: ['CMAT'] }
    ]
  },
  { id: 14, cat: 'management_college', name: 'Northgate Business Academy', shortName: 'NBA', city: 'Delhi', state: 'Delhi', rating: 4.5, reviewCount: 290, nirfRank: 33, naacGrade: 'A+', nbaAccredited: true, averagePackage: 15.2, highestPackage: 48.0, establishedYear: 1995, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'nba-1', name: 'BBA', degree: 'BBA', branch: 'General', level: 'undergraduate', duration: '3 years', seats: 120, annualFee: 420000, eligibility: 'Class 12 min 50%', examAccepted: ['CUET', 'IPMAT'] },
      { id: 'nba-2', name: 'MBA', degree: 'MBA', branch: 'Finance', level: 'postgraduate', duration: '2 years', seats: 90, annualFee: 1200000, eligibility: 'Graduate min 50%', examAccepted: ['CAT'] },
      { id: 'nba-3', name: 'PGDM', degree: 'PGDM', branch: 'Marketing', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 1100000, eligibility: 'Graduate min 50%', examAccepted: ['XAT'] },
      { id: 'nba-4', name: 'Doctor of Management', degree: 'Doctor of Management', branch: 'Management', level: 'doctoral', duration: '3 to 5 years', seats: 6, annualFee: 50000, eligibility: 'Master degree min 60%', examAccepted: ['UGC NET', 'GATE'], mode: 'Full-time', research_areas: ['Strategy', 'Operations'], fellowship_or_stipend: 'Rs 38,000 per month', supervisor_required: true }
    ]
  },
  { id: 15, cat: 'management_college', name: 'Deccan Management Institute', shortName: 'DMI', city: 'Pune', state: 'Maharashtra', rating: 4.2, reviewCount: 140, nirfRank: undefined, naacGrade: 'A', nbaAccredited: false, averagePackage: 9.4, highestPackage: 26.0, establishedYear: 2003, ownership: 'Autonomous', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'dmi-1', name: 'MBA', degree: 'MBA', branch: 'Business Analytics', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 700000, eligibility: 'Graduate min 50%', examAccepted: ['CAT'] },
      { id: 'dmi-2', name: 'MBA', degree: 'MBA', branch: 'Operations', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 650000, eligibility: 'Graduate min 50%', examAccepted: ['CMAT'] },
      { id: 'dmi-3', name: 'BBA', degree: 'BBA', branch: 'General', level: 'undergraduate', duration: '3 years', seats: 90, annualFee: 260000, eligibility: 'Class 12 min 50%', examAccepted: ['CUET'] }
    ]
  },
  { id: 16, cat: 'management_college', name: 'Orchard School of Business', shortName: 'OSB', city: 'Hyderabad', state: 'Telangana', rating: 4.3, reviewCount: 200, nirfRank: 57, naacGrade: 'A+', nbaAccredited: true, averagePackage: 11.0, highestPackage: 32.0, establishedYear: 2007, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true,
    courses: [
      { id: 'osb-1', name: 'BBA', degree: 'BBA', branch: 'General', level: 'undergraduate', duration: '3 years', seats: 120, annualFee: 360000, eligibility: 'Class 12 min 50%', examAccepted: ['CUET', 'IPMAT'] },
      { id: 'osb-2', name: 'MBA', degree: 'MBA', branch: 'Marketing', level: 'postgraduate', duration: '2 years', seats: 90, annualFee: 900000, eligibility: 'Graduate min 50%', examAccepted: ['CAT'] },
      { id: 'osb-3', name: 'MBA', degree: 'MBA', branch: 'Finance', level: 'postgraduate', duration: '2 years', seats: 60, annualFee: 950000, eligibility: 'Graduate min 50%', examAccepted: ['GMAT'] }
    ]
  },
  { id: 17, cat: 'boarding_school', name: 'Doon Valley Residential School', shortName: 'DVRS', city: 'Dehradun', state: 'Uttarakhand', rating: 4.7, reviewCount: 320, establishedYear: 1985, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true, board: ['CBSE', 'IB'], gender: 'Co-ed', classesOffered: 'Class 5 to 12', feeRange: { min: 480000, max: 820000 }, facilities: ['Hostel', 'Sports', 'Swimming pool', 'Horse riding', 'Labs'], courses: [] },
  { id: 18, cat: 'boarding_school', name: 'Nilgiri Hill School', shortName: 'NHS', city: 'Ooty', state: 'Tamil Nadu', rating: 4.5, reviewCount: 210, establishedYear: 1962, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true, board: ['ICSE/ISC', 'IGCSE'], gender: 'Boys', classesOffered: 'Class 3 to 12', feeRange: { min: 390000, max: 640000 }, facilities: ['Hostel', 'Sports', 'Music', 'Labs'], courses: [] },
  { id: 19, cat: 'boarding_school', name: 'Sahyadri Boarding School', shortName: 'SBS', city: 'Pune', state: 'Maharashtra', rating: 4.3, reviewCount: 150, establishedYear: 1998, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true, board: ['CBSE', 'State'], gender: 'Co-ed', classesOffered: 'Class 5 to 12', feeRange: { min: 240000, max: 410000 }, facilities: ['Hostel', 'Sports', 'Labs', 'Medical room'], courses: [] },
  { id: 20, cat: 'boarding_school', name: 'Hill Crest Girls Academy', shortName: 'HCGA', city: 'Dehradun', state: 'Uttarakhand', rating: 4.6, reviewCount: 180, establishedYear: 1979, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true, board: ['ICSE/ISC', 'CBSE'], gender: 'Girls', classesOffered: 'Class 5 to 12', feeRange: { min: 360000, max: 580000 }, facilities: ['Hostel', 'Music', 'Labs', 'Swimming pool'], courses: [] },
  { id: 21, cat: 'boarding_school', name: 'Aravalli Public Boarding School', shortName: 'APBS', city: 'Jaipur', state: 'Rajasthan', rating: 4.0, reviewCount: 84, establishedYear: 2005, ownership: 'Private', hostelAvailable: true, verified: false, admissionsOpen: true, board: ['CBSE'], gender: 'Boys', classesOffered: 'Class 6 to 12', feeRange: { min: 220000, max: 340000 }, facilities: ['Hostel', 'Sports', 'Medical room'], courses: [] },
  { id: 22, cat: 'boarding_school', name: 'Cauvery Residential Academy', shortName: 'CRA', city: 'Mysuru', state: 'Karnataka', rating: 4.4, reviewCount: 126, establishedYear: 2011, ownership: 'Private', hostelAvailable: true, verified: true, admissionsOpen: true, board: ['IB', 'IGCSE'], gender: 'Co-ed', classesOffered: 'Class 1 to 12', feeRange: { min: 520000, max: 900000 }, facilities: ['Hostel', 'Sports', 'Music', 'Labs', 'Swimming pool'], courses: [] }
];

function makeSlug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const list = colleges.map(c => {
  const slug = makeSlug(c.name);
  const fees = (c.courses || []).map(x => x.annualFee).filter(Boolean);
  const minF = c.feeRange?.min || (fees.length ? Math.min(...fees) : 200000);
  const maxF = c.feeRange?.max || (fees.length ? Math.max(...fees) : 400000);

  return {
    id: 'inst-' + c.id,
    slug: slug,
    name: c.name,
    shortName: c.shortName,
    category: c.cat,
    ownership: c.ownership || 'Private',
    establishedYear: c.establishedYear,
    city: c.city,
    state: c.state,
    address: c.name + ' Campus, ' + c.city + ', ' + c.state,
    phone: '+91 80 2345 6789',
    email: 'admissions@' + slug.slice(0, 15) + '.edu.in',
    website: 'https://www.' + slug.slice(0, 15) + '.edu.in',
    rating: c.rating,
    reviewCount: c.reviewCount,
    ratingBreakdown: {
      academics: Math.min(5.0, Number((c.rating + 0.2).toFixed(1))),
      placements: Math.min(5.0, Number((c.rating + 0.1).toFixed(1))),
      faculty: Number(c.rating.toFixed(1)),
      campusLife: Math.max(3.8, Number((c.rating - 0.2).toFixed(1))),
      valueForMoney: Math.min(5.0, Number((c.rating + 0.1).toFixed(1)))
    },
    verified: c.verified ?? true,
    admissionsOpen: c.admissionsOpen ?? true,
    featured: [1, 3, 4, 11, 14, 17, 20].includes(c.id),
    recommended: [1, 2, 9, 11, 12, 17, 18].includes(c.id),
    completenessScore: 95,
    approvalStatus: 'approved',
    logo: 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80',
    coverImage: 'https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80'
    ],
    naacGrade: c.naacGrade,
    nirfRank: c.nirfRank,
    aicteApproved: c.cat === 'engineering_college',
    nbaAccredited: c.nbaAccredited ?? false,
    campusSize: (35 + c.id * 5) + ' Acres',
    affiliatedUniversity: 'State Technical University of ' + c.state,
    hostelAvailable: c.hostelAvailable ?? true,
    hostelFeePerYear: Math.round((0.9 + (c.id % 3) * 0.2) * 100000),
    feeRange: { min: minF, max: maxF },
    averagePackage: c.averagePackage,
    highestPackage: c.highestPackage,
    medianPackage: c.averagePackage ? Number((c.averagePackage * 0.9).toFixed(1)) : undefined,
    placementPercentage: c.averagePackage ? 88 : undefined,
    topRecruiters: c.cat !== 'boarding_school' ? ['Google', 'Microsoft', 'Amazon', 'Deloitte', 'TCS', 'Infosys'] : [],
    board: c.board || [],
    gender: c.gender,
    classesOffered: c.classesOffered,
    about: c.name + ' located in ' + c.city + ', ' + c.state + ' was established in ' + c.establishedYear + '. It is renowned for its academic excellence, premier faculty, and career outcomes.',
    highlights: [
      'Accredited and recognized academic excellence',
      'Dedicated placement and career advancement cell',
      'Modern laboratories, digital library, and sports complex',
      'Industry-aligned multidisciplinary curriculum'
    ],
    facilities: c.facilities || ['Computer labs', 'Central library', 'Hostel', 'Sports complex', 'Wi-Fi campus', 'Incubation centre'],
    studentFacultyRatio: '1:15',
    admissionProcess: [
      { step: 1, title: 'Online Registration', description: 'Submit application form on the portal.' },
      { step: 2, title: 'Entrance Examination / Assessment', description: 'Appear for accepted entrance or interaction.' },
      { step: 3, title: 'Seat Allotment & Document Verification', description: 'Report for counselling and fee payment.' }
    ],
    courses: c.courses || []
  };
});

const tsCode = 'import { Institution } from \'@/types\';\n\nexport const INSTITUTIONS: Institution[] = ' + JSON.stringify(list, null, 2) + ';\n';
fs.writeFileSync(path.join(__dirname, '../src/data/institutions.ts'), tsCode, 'utf8');
console.log('Successfully written institutions.ts with ' + list.length + ' institutions!');
