import { Institution } from '@/types';

export const INSTITUTIONS: Institution[] = [
  {
    "id": "inst-1",
    "slug": "skyline-institute-of-technology",
    "name": "Skyline Institute of Technology",
    "shortName": "SIT",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 1998,
    "city": "Bengaluru",
    "state": "Karnataka",
    "address": "Skyline Institute of Technology Campus, Bengaluru, Karnataka",
    "phone": "+91 80 2345 6789",
    "email": "admissions@skyline-institu.edu.in",
    "website": "https://www.skyline-institu.edu.in",
    "rating": 4.7,
    "reviewCount": 512,
    "ratingBreakdown": {
      "academics": 4.9,
      "placements": 4.8,
      "faculty": 4.7,
      "campusLife": 4.5,
      "valueForMoney": 4.8
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A++",
    "nirfRank": 38,
    "aicteApproved": true,
    "nbaAccredited": true,
    "campusSize": "40 Acres",
    "affiliatedUniversity": "State Technical University of Karnataka",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 30000,
      "max": 340000
    },
    "averagePackage": 14.2,
    "highestPackage": 52,
    "medianPackage": 12.8,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Skyline Institute of Technology located in Bengaluru, Karnataka was established in 1998. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "sit-1",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 180,
        "annualFee": 320000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "sit-2",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "ECE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 290000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "sit-3",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "AI/ML",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 340000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "sit-4",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "CSE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 36,
        "annualFee": 220000,
        "eligibility": "B.Tech / B.E. min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "sit-5",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "ECE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 24,
        "annualFee": 200000,
        "eligibility": "B.Tech / B.E. min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "sit-6",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "CSE",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 10,
        "annualFee": 30000,
        "eligibility": "Master degree, min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Full-time",
        "research_areas": [
          "Machine learning",
          "Distributed systems"
        ],
        "fellowship_or_stipend": "Rs 37,000 per month",
        "supervisor_required": true
      },
      {
        "id": "sit-7",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "ECE",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 6,
        "annualFee": 30000,
        "eligibility": "Master degree, min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Part-time",
        "research_areas": [
          "VLSI",
          "Signal processing"
        ],
        "fellowship_or_stipend": "Employer sponsored",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-2",
    "slug": "himalayan-institute-of-engineering",
    "name": "Himalayan Institute of Engineering",
    "shortName": "HIE",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2004,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Himalayan Institute of Engineering Campus, Dehradun, Uttarakhand",
    "phone": "+91 80 2345 6789",
    "email": "admissions@himalayan-insti.edu.in",
    "website": "https://www.himalayan-insti.edu.in",
    "rating": 4.4,
    "reviewCount": 240,
    "ratingBreakdown": {
      "academics": 4.6,
      "placements": 4.5,
      "faculty": 4.4,
      "campusLife": 4.2,
      "valueForMoney": 4.5
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A",
    "nirfRank": 92,
    "aicteApproved": true,
    "nbaAccredited": true,
    "campusSize": "45 Acres",
    "affiliatedUniversity": "State Technical University of Uttarakhand",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 160000,
      "max": 240000
    },
    "averagePackage": 8.6,
    "highestPackage": 31,
    "medianPackage": 7.7,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Himalayan Institute of Engineering located in Dehradun, Uttarakhand was established in 2004. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "hie-1",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 240000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "hie-2",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "Mechanical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 210000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "hie-3",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "Civil",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 60,
        "annualFee": 190000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "hie-4",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "CSE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 18,
        "annualFee": 160000,
        "eligibility": "B.Tech min 55%",
        "examAccepted": [
          "GATE"
        ]
      }
    ]
  },
  {
    "id": "inst-3",
    "slug": "deccan-college-of-engineering",
    "name": "Deccan College of Engineering",
    "shortName": "DCE",
    "category": "engineering_college",
    "ownership": "Government",
    "establishedYear": 1962,
    "city": "Pune",
    "state": "Maharashtra",
    "address": "Deccan College of Engineering Campus, Pune, Maharashtra",
    "phone": "+91 80 2345 6789",
    "email": "admissions@deccan-college-.edu.in",
    "website": "https://www.deccan-college-.edu.in",
    "rating": 4.5,
    "reviewCount": 380,
    "ratingBreakdown": {
      "academics": 4.7,
      "placements": 4.6,
      "faculty": 4.5,
      "campusLife": 4.3,
      "valueForMoney": 4.6
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 61,
    "aicteApproved": true,
    "nbaAccredited": true,
    "campusSize": "50 Acres",
    "affiliatedUniversity": "State Technical University of Maharashtra",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 30000,
      "max": 110000
    },
    "averagePackage": 9.8,
    "highestPackage": 42,
    "medianPackage": 8.8,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Deccan College of Engineering located in Pune, Maharashtra was established in 1962. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "dce-1",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 150,
        "annualFee": 110000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "MHT CET",
          "JEE Main"
        ]
      },
      {
        "id": "dce-2",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Mechanical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 100000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "MHT CET",
          "JEE Main"
        ]
      },
      {
        "id": "dce-3",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Civil",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 90000,
        "eligibility": "Class 12 PCM, min 50%",
        "examAccepted": [
          "MHT CET",
          "JEE Main"
        ]
      },
      {
        "id": "dce-4",
        "name": "M.E.",
        "degree": "M.E.",
        "branch": "CSE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 30,
        "annualFee": 90000,
        "eligibility": "B.E. min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "dce-5",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "Mechanical",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 6,
        "annualFee": 30000,
        "eligibility": "M.E./M.Tech min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Full-time",
        "research_areas": [
          "Thermal engineering",
          "Design"
        ],
        "fellowship_or_stipend": "Rs 31,000 per month",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-4",
    "slug": "orchard-tech-university",
    "name": "Orchard Tech University",
    "shortName": "OTU",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2008,
    "city": "Hyderabad",
    "state": "Telangana",
    "address": "Orchard Tech University Campus, Hyderabad, Telangana",
    "phone": "+91 80 2345 6789",
    "email": "admissions@orchard-tech-un.edu.in",
    "website": "https://www.orchard-tech-un.edu.in",
    "rating": 4.6,
    "reviewCount": 430,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.6,
      "campusLife": 4.4,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 45,
    "aicteApproved": true,
    "nbaAccredited": true,
    "campusSize": "55 Acres",
    "affiliatedUniversity": "State Technical University of Telangana",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 30000,
      "max": 380000
    },
    "averagePackage": 12.4,
    "highestPackage": 48,
    "medianPackage": 11.2,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Orchard Tech University located in Hyderabad, Telangana was established in 2008. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "otu-1",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 240,
        "annualFee": 360000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "TS EAMCET",
          "JEE Main"
        ]
      },
      {
        "id": "otu-2",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "AI/ML",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 380000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "TS EAMCET",
          "JEE Main"
        ]
      },
      {
        "id": "otu-3",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "ECE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 320000,
        "eligibility": "Class 12 PCM, min 60%",
        "examAccepted": [
          "TS EAMCET",
          "JEE Main"
        ]
      },
      {
        "id": "otu-4",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "AI/ML",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 24,
        "annualFee": 240000,
        "eligibility": "B.Tech min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "otu-5",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "CSE",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 12,
        "annualFee": 30000,
        "eligibility": "Master degree min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Full-time",
        "research_areas": [
          "AI",
          "Cyber security"
        ],
        "fellowship_or_stipend": "Rs 40,000 per month",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-5",
    "slug": "riverstone-engineering-college",
    "name": "Riverstone Engineering College",
    "shortName": "REC",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 1996,
    "city": "Chennai",
    "state": "Tamil Nadu",
    "address": "Riverstone Engineering College Campus, Chennai, Tamil Nadu",
    "phone": "+91 80 2345 6789",
    "email": "admissions@riverstone-engi.edu.in",
    "website": "https://www.riverstone-engi.edu.in",
    "rating": 4.2,
    "reviewCount": 190,
    "ratingBreakdown": {
      "academics": 4.4,
      "placements": 4.3,
      "faculty": 4.2,
      "campusLife": 4,
      "valueForMoney": 4.3
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A",
    "nirfRank": 118,
    "aicteApproved": true,
    "nbaAccredited": false,
    "campusSize": "60 Acres",
    "affiliatedUniversity": "State Technical University of Tamil Nadu",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 60000,
      "max": 140000
    },
    "averagePackage": 6.9,
    "highestPackage": 22,
    "medianPackage": 6.2,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Riverstone Engineering College located in Chennai, Tamil Nadu was established in 1996. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "rec-1",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "ECE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 140000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "TNEA",
          "JEE Main"
        ]
      },
      {
        "id": "rec-2",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Electrical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 130000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "TNEA",
          "JEE Main"
        ]
      },
      {
        "id": "rec-3",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Mechanical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 130000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "TNEA",
          "JEE Main"
        ]
      },
      {
        "id": "rec-4",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Mechanical",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 60000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "rec-5",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Electrical",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 60000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      }
    ]
  },
  {
    "id": "inst-6",
    "slug": "coastal-polytechnic-and-engineering",
    "name": "Coastal Polytechnic and Engineering",
    "shortName": "CPE",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 1989,
    "city": "Mangaluru",
    "state": "Karnataka",
    "address": "Coastal Polytechnic and Engineering Campus, Mangaluru, Karnataka",
    "phone": "+91 80 2345 6789",
    "email": "admissions@coastal-polytec.edu.in",
    "website": "https://www.coastal-polytec.edu.in",
    "rating": 4.1,
    "reviewCount": 96,
    "ratingBreakdown": {
      "academics": 4.3,
      "placements": 4.2,
      "faculty": 4.1,
      "campusLife": 3.9,
      "valueForMoney": 4.2
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "B++",
    "aicteApproved": true,
    "nbaAccredited": false,
    "campusSize": "65 Acres",
    "affiliatedUniversity": "State Technical University of Karnataka",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 50000,
      "max": 120000
    },
    "averagePackage": 4.8,
    "highestPackage": 12,
    "medianPackage": 4.3,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Coastal Polytechnic and Engineering located in Mangaluru, Karnataka was established in 1989. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "cpe-1",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Civil",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 50000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "cpe-2",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "CSE",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 55000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "cpe-3",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Mechanical",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 50000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "cpe-4",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Civil",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 60,
        "annualFee": 120000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "KCET"
        ]
      }
    ]
  },
  {
    "id": "inst-7",
    "slug": "kaveri-school-of-engineering",
    "name": "Kaveri School of Engineering",
    "shortName": "KSE",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2000,
    "city": "Mysuru",
    "state": "Karnataka",
    "address": "Kaveri School of Engineering Campus, Mysuru, Karnataka",
    "phone": "+91 80 2345 6789",
    "email": "admissions@kaveri-school-o.edu.in",
    "website": "https://www.kaveri-school-o.edu.in",
    "rating": 4.3,
    "reviewCount": 154,
    "ratingBreakdown": {
      "academics": 4.5,
      "placements": 4.4,
      "faculty": 4.3,
      "campusLife": 4.1,
      "valueForMoney": 4.4
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A",
    "nirfRank": 140,
    "aicteApproved": true,
    "nbaAccredited": false,
    "campusSize": "70 Acres",
    "affiliatedUniversity": "State Technical University of Karnataka",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 30000,
      "max": 180000
    },
    "averagePackage": 7.2,
    "highestPackage": 26,
    "medianPackage": 6.5,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Kaveri School of Engineering located in Mysuru, Karnataka was established in 2000. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "kse-1",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 180000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "KCET",
          "COMEDK"
        ]
      },
      {
        "id": "kse-2",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "ECE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 170000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "KCET",
          "COMEDK"
        ]
      },
      {
        "id": "kse-3",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "ECE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 18,
        "annualFee": 120000,
        "eligibility": "B.E. min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "kse-4",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "ECE",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 4,
        "annualFee": 30000,
        "eligibility": "Master degree min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Part-time",
        "research_areas": [
          "Embedded systems"
        ],
        "fellowship_or_stipend": "Self funded",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-8",
    "slug": "aravalli-institute-of-technology",
    "name": "Aravalli Institute of Technology",
    "shortName": "AIT",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2010,
    "city": "Jaipur",
    "state": "Rajasthan",
    "address": "Aravalli Institute of Technology Campus, Jaipur, Rajasthan",
    "phone": "+91 80 2345 6789",
    "email": "admissions@aravalli-instit.edu.in",
    "website": "https://www.aravalli-instit.edu.in",
    "rating": 3.9,
    "reviewCount": 70,
    "ratingBreakdown": {
      "academics": 4.1,
      "placements": 4,
      "faculty": 3.9,
      "campusLife": 3.8,
      "valueForMoney": 4
    },
    "verified": false,
    "admissionsOpen": false,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "B+",
    "aicteApproved": true,
    "nbaAccredited": false,
    "campusSize": "75 Acres",
    "affiliatedUniversity": "State Technical University of Rajasthan",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 45000,
      "max": 150000
    },
    "averagePackage": 4.4,
    "highestPackage": 14,
    "medianPackage": 4,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Aravalli Institute of Technology located in Jaipur, Rajasthan was established in 2010. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "ait-1",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 90,
        "annualFee": 150000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "JEE Main",
          "REAP"
        ]
      },
      {
        "id": "ait-2",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "Civil",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 60,
        "annualFee": 130000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "JEE Main",
          "REAP"
        ]
      },
      {
        "id": "ait-3",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Civil",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 45000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      }
    ]
  },
  {
    "id": "inst-9",
    "slug": "northgate-institute-of-technology",
    "name": "Northgate Institute of Technology",
    "shortName": "NITD",
    "category": "engineering_college",
    "ownership": "Autonomous",
    "establishedYear": 1999,
    "city": "Delhi",
    "state": "Delhi",
    "address": "Northgate Institute of Technology Campus, Delhi, Delhi",
    "phone": "+91 80 2345 6789",
    "email": "admissions@northgate-insti.edu.in",
    "website": "https://www.northgate-insti.edu.in",
    "rating": 4.5,
    "reviewCount": 305,
    "ratingBreakdown": {
      "academics": 4.7,
      "placements": 4.6,
      "faculty": 4.5,
      "campusLife": 4.3,
      "valueForMoney": 4.6
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 52,
    "aicteApproved": true,
    "nbaAccredited": true,
    "campusSize": "80 Acres",
    "affiliatedUniversity": "State Technical University of Delhi",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 30000,
      "max": 300000
    },
    "averagePackage": 11.5,
    "highestPackage": 44,
    "medianPackage": 10.3,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Northgate Institute of Technology located in Delhi, Delhi was established in 1999. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "nitd-1",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "CSE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 150,
        "annualFee": 300000,
        "eligibility": "Class 12 PCM min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "nitd-2",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "ECE",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 120,
        "annualFee": 280000,
        "eligibility": "Class 12 PCM min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "nitd-3",
        "name": "B.Tech",
        "degree": "B.Tech",
        "branch": "Electrical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 60,
        "annualFee": 260000,
        "eligibility": "Class 12 PCM min 60%",
        "examAccepted": [
          "JEE Main"
        ]
      },
      {
        "id": "nitd-4",
        "name": "M.Tech",
        "degree": "M.Tech",
        "branch": "CSE",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 30,
        "annualFee": 210000,
        "eligibility": "B.Tech min 55%",
        "examAccepted": [
          "GATE"
        ]
      },
      {
        "id": "nitd-5",
        "name": "Ph.D.",
        "degree": "Ph.D.",
        "branch": "CSE",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 8,
        "annualFee": 30000,
        "eligibility": "Master degree min 60%",
        "examAccepted": [
          "GATE",
          "UGC NET"
        ],
        "mode": "Full-time",
        "research_areas": [
          "Data science",
          "Networks"
        ],
        "fellowship_or_stipend": "Rs 35,000 per month",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-10",
    "slug": "meadow-technical-campus",
    "name": "Meadow Technical Campus",
    "shortName": "MTC",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2006,
    "city": "Pune",
    "state": "Maharashtra",
    "address": "Meadow Technical Campus Campus, Pune, Maharashtra",
    "phone": "+91 80 2345 6789",
    "email": "admissions@meadow-technica.edu.in",
    "website": "https://www.meadow-technica.edu.in",
    "rating": 4,
    "reviewCount": 88,
    "ratingBreakdown": {
      "academics": 4.2,
      "placements": 4.1,
      "faculty": 4,
      "campusLife": 3.8,
      "valueForMoney": 4.1
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "B++",
    "aicteApproved": true,
    "nbaAccredited": false,
    "campusSize": "85 Acres",
    "affiliatedUniversity": "State Technical University of Maharashtra",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 50000,
      "max": 120000
    },
    "averagePackage": 5.2,
    "highestPackage": 16,
    "medianPackage": 4.7,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Meadow Technical Campus located in Pune, Maharashtra was established in 2006. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "mtc-1",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "Mechanical",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 50000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "mtc-2",
        "name": "Diploma",
        "degree": "Diploma",
        "branch": "CSE",
        "level": "diploma",
        "duration": "3 years",
        "seats": 60,
        "annualFee": 55000,
        "eligibility": "Class 10 min 45%",
        "examAccepted": [
          "State polytechnic test"
        ]
      },
      {
        "id": "mtc-3",
        "name": "B.E.",
        "degree": "B.E.",
        "branch": "Mechanical",
        "level": "undergraduate",
        "duration": "4 years",
        "seats": 60,
        "annualFee": 120000,
        "eligibility": "Class 12 PCM min 50%",
        "examAccepted": [
          "MHT CET"
        ]
      }
    ]
  },
  {
    "id": "inst-11",
    "slug": "crestview-school-of-management",
    "name": "Crestview School of Management",
    "shortName": "CSM",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 1990,
    "city": "Mumbai",
    "state": "Maharashtra",
    "address": "Crestview School of Management Campus, Mumbai, Maharashtra",
    "phone": "+91 80 2345 6789",
    "email": "admissions@crestview-schoo.edu.in",
    "website": "https://www.crestview-schoo.edu.in",
    "rating": 4.6,
    "reviewCount": 410,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.6,
      "campusLife": 4.4,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A++",
    "nirfRank": 24,
    "aicteApproved": false,
    "nbaAccredited": true,
    "campusSize": "90 Acres",
    "affiliatedUniversity": "State Technical University of Maharashtra",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 50000,
      "max": 1100000
    },
    "averagePackage": 18.5,
    "highestPackage": 62,
    "medianPackage": 16.7,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Crestview School of Management located in Mumbai, Maharashtra was established in 1990. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "csm-1",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Marketing",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 90,
        "annualFee": 1100000,
        "eligibility": "Graduate with min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "csm-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Finance",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 90,
        "annualFee": 1100000,
        "eligibility": "Graduate with min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "csm-3",
        "name": "PGDM",
        "degree": "PGDM",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 1000000,
        "eligibility": "Graduate with min 50%",
        "examAccepted": [
          "XAT"
        ]
      },
      {
        "id": "csm-4",
        "name": "Doctor of Management",
        "degree": "Doctor of Management",
        "branch": "Management",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 6,
        "annualFee": 50000,
        "eligibility": "Master degree min 60%",
        "examAccepted": [
          "UGC NET",
          "GATE"
        ],
        "mode": "Full-time",
        "research_areas": [
          "Consumer behaviour",
          "Finance"
        ],
        "fellowship_or_stipend": "Rs 42,000 per month",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-12",
    "slug": "harbor-institute-of-business",
    "name": "Harbor Institute of Business",
    "shortName": "HIB",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 2002,
    "city": "Bengaluru",
    "state": "Karnataka",
    "address": "Harbor Institute of Business Campus, Bengaluru, Karnataka",
    "phone": "+91 80 2345 6789",
    "email": "admissions@harbor-institut.edu.in",
    "website": "https://www.harbor-institut.edu.in",
    "rating": 4.4,
    "reviewCount": 260,
    "ratingBreakdown": {
      "academics": 4.6,
      "placements": 4.5,
      "faculty": 4.4,
      "campusLife": 4.2,
      "valueForMoney": 4.5
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 41,
    "aicteApproved": false,
    "nbaAccredited": true,
    "campusSize": "95 Acres",
    "affiliatedUniversity": "State Technical University of Karnataka",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 320000,
      "max": 900000
    },
    "averagePackage": 12.4,
    "highestPackage": 38,
    "medianPackage": 11.2,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Harbor Institute of Business located in Bengaluru, Karnataka was established in 2002. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "hib-1",
        "name": "BBA",
        "degree": "BBA",
        "branch": "General",
        "level": "undergraduate",
        "duration": "3 years",
        "seats": 120,
        "annualFee": 320000,
        "eligibility": "Class 12 min 50%",
        "examAccepted": [
          "CUET",
          "IPMAT"
        ]
      },
      {
        "id": "hib-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "HR",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 800000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "hib-3",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Marketing",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 800000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "MAT"
        ]
      },
      {
        "id": "hib-4",
        "name": "PGDM",
        "degree": "PGDM",
        "branch": "Finance",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 900000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CMAT"
        ]
      }
    ]
  },
  {
    "id": "inst-13",
    "slug": "silverleaf-management-institute",
    "name": "Silverleaf Management Institute",
    "shortName": "SMI",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 2009,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Silverleaf Management Institute Campus, Dehradun, Uttarakhand",
    "phone": "+91 80 2345 6789",
    "email": "admissions@silverleaf-mana.edu.in",
    "website": "https://www.silverleaf-mana.edu.in",
    "rating": 4.1,
    "reviewCount": 110,
    "ratingBreakdown": {
      "academics": 4.3,
      "placements": 4.2,
      "faculty": 4.1,
      "campusLife": 3.9,
      "valueForMoney": 4.2
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A",
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "100 Acres",
    "affiliatedUniversity": "State Technical University of Uttarakhand",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 180000,
      "max": 450000
    },
    "averagePackage": 7.1,
    "highestPackage": 20,
    "medianPackage": 6.4,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Silverleaf Management Institute located in Dehradun, Uttarakhand was established in 2009. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "smi-1",
        "name": "BMS",
        "degree": "BMS",
        "branch": "General",
        "level": "undergraduate",
        "duration": "3 years",
        "seats": 90,
        "annualFee": 180000,
        "eligibility": "Class 12 min 50%",
        "examAccepted": [
          "CUET"
        ]
      },
      {
        "id": "smi-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "HR",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 450000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "MAT"
        ]
      },
      {
        "id": "smi-3",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Operations",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 450000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CMAT"
        ]
      }
    ]
  },
  {
    "id": "inst-14",
    "slug": "northgate-business-academy",
    "name": "Northgate Business Academy",
    "shortName": "NBA",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 1995,
    "city": "Delhi",
    "state": "Delhi",
    "address": "Northgate Business Academy Campus, Delhi, Delhi",
    "phone": "+91 80 2345 6789",
    "email": "admissions@northgate-busin.edu.in",
    "website": "https://www.northgate-busin.edu.in",
    "rating": 4.5,
    "reviewCount": 290,
    "ratingBreakdown": {
      "academics": 4.7,
      "placements": 4.6,
      "faculty": 4.5,
      "campusLife": 4.3,
      "valueForMoney": 4.6
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 33,
    "aicteApproved": false,
    "nbaAccredited": true,
    "campusSize": "105 Acres",
    "affiliatedUniversity": "State Technical University of Delhi",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 50000,
      "max": 1200000
    },
    "averagePackage": 15.2,
    "highestPackage": 48,
    "medianPackage": 13.7,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Northgate Business Academy located in Delhi, Delhi was established in 1995. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "nba-1",
        "name": "BBA",
        "degree": "BBA",
        "branch": "General",
        "level": "undergraduate",
        "duration": "3 years",
        "seats": 120,
        "annualFee": 420000,
        "eligibility": "Class 12 min 50%",
        "examAccepted": [
          "CUET",
          "IPMAT"
        ]
      },
      {
        "id": "nba-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Finance",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 90,
        "annualFee": 1200000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "nba-3",
        "name": "PGDM",
        "degree": "PGDM",
        "branch": "Marketing",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 1100000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "XAT"
        ]
      },
      {
        "id": "nba-4",
        "name": "Doctor of Management",
        "degree": "Doctor of Management",
        "branch": "Management",
        "level": "doctoral",
        "duration": "3 to 5 years",
        "seats": 6,
        "annualFee": 50000,
        "eligibility": "Master degree min 60%",
        "examAccepted": [
          "UGC NET",
          "GATE"
        ],
        "mode": "Full-time",
        "research_areas": [
          "Strategy",
          "Operations"
        ],
        "fellowship_or_stipend": "Rs 38,000 per month",
        "supervisor_required": true
      }
    ]
  },
  {
    "id": "inst-15",
    "slug": "deccan-management-institute",
    "name": "Deccan Management Institute",
    "shortName": "DMI",
    "category": "management_college",
    "ownership": "Autonomous",
    "establishedYear": 2003,
    "city": "Pune",
    "state": "Maharashtra",
    "address": "Deccan Management Institute Campus, Pune, Maharashtra",
    "phone": "+91 80 2345 6789",
    "email": "admissions@deccan-manageme.edu.in",
    "website": "https://www.deccan-manageme.edu.in",
    "rating": 4.2,
    "reviewCount": 140,
    "ratingBreakdown": {
      "academics": 4.4,
      "placements": 4.3,
      "faculty": 4.2,
      "campusLife": 4,
      "valueForMoney": 4.3
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A",
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "110 Acres",
    "affiliatedUniversity": "State Technical University of Maharashtra",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 260000,
      "max": 700000
    },
    "averagePackage": 9.4,
    "highestPackage": 26,
    "medianPackage": 8.5,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Deccan Management Institute located in Pune, Maharashtra was established in 2003. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "dmi-1",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 700000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "dmi-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Operations",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 650000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CMAT"
        ]
      },
      {
        "id": "dmi-3",
        "name": "BBA",
        "degree": "BBA",
        "branch": "General",
        "level": "undergraduate",
        "duration": "3 years",
        "seats": 90,
        "annualFee": 260000,
        "eligibility": "Class 12 min 50%",
        "examAccepted": [
          "CUET"
        ]
      }
    ]
  },
  {
    "id": "inst-16",
    "slug": "orchard-school-of-business",
    "name": "Orchard School of Business",
    "shortName": "OSB",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 2007,
    "city": "Hyderabad",
    "state": "Telangana",
    "address": "Orchard School of Business Campus, Hyderabad, Telangana",
    "phone": "+91 80 2345 6789",
    "email": "admissions@orchard-school-.edu.in",
    "website": "https://www.orchard-school-.edu.in",
    "rating": 4.3,
    "reviewCount": 200,
    "ratingBreakdown": {
      "academics": 4.5,
      "placements": 4.4,
      "faculty": 4.3,
      "campusLife": 4.1,
      "valueForMoney": 4.4
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "nirfRank": 57,
    "aicteApproved": false,
    "nbaAccredited": true,
    "campusSize": "115 Acres",
    "affiliatedUniversity": "State Technical University of Telangana",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 360000,
      "max": 950000
    },
    "averagePackage": 11,
    "highestPackage": 32,
    "medianPackage": 9.9,
    "placementPercentage": 88,
    "topRecruiters": [
      "Google",
      "Microsoft",
      "Amazon",
      "Deloitte",
      "TCS",
      "Infosys"
    ],
    "board": [],
    "about": "Orchard School of Business located in Hyderabad, Telangana was established in 2007. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Computer labs",
      "Central library",
      "Hostel",
      "Sports complex",
      "Wi-Fi campus",
      "Incubation centre"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": [
      {
        "id": "osb-1",
        "name": "BBA",
        "degree": "BBA",
        "branch": "General",
        "level": "undergraduate",
        "duration": "3 years",
        "seats": 120,
        "annualFee": 360000,
        "eligibility": "Class 12 min 50%",
        "examAccepted": [
          "CUET",
          "IPMAT"
        ]
      },
      {
        "id": "osb-2",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Marketing",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 90,
        "annualFee": 900000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "CAT"
        ]
      },
      {
        "id": "osb-3",
        "name": "MBA",
        "degree": "MBA",
        "branch": "Finance",
        "level": "postgraduate",
        "duration": "2 years",
        "seats": 60,
        "annualFee": 950000,
        "eligibility": "Graduate min 50%",
        "examAccepted": [
          "GMAT"
        ]
      }
    ]
  },
  {
    "id": "inst-17",
    "slug": "doon-valley-residential-school",
    "name": "Doon Valley Residential School",
    "shortName": "DVRS",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 1985,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Doon Valley Residential School Campus, Dehradun, Uttarakhand",
    "phone": "+91 80 2345 6789",
    "email": "admissions@doon-valley-res.edu.in",
    "website": "https://www.doon-valley-res.edu.in",
    "rating": 4.7,
    "reviewCount": 320,
    "ratingBreakdown": {
      "academics": 4.9,
      "placements": 4.8,
      "faculty": 4.7,
      "campusLife": 4.5,
      "valueForMoney": 4.8
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "120 Acres",
    "affiliatedUniversity": "State Technical University of Uttarakhand",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 480000,
      "max": 820000
    },
    "topRecruiters": [],
    "board": [
      "CBSE",
      "IB"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 5 to 12",
    "about": "Doon Valley Residential School located in Dehradun, Uttarakhand was established in 1985. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Sports",
      "Swimming pool",
      "Horse riding",
      "Labs"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-18",
    "slug": "nilgiri-hill-school",
    "name": "Nilgiri Hill School",
    "shortName": "NHS",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 1962,
    "city": "Ooty",
    "state": "Tamil Nadu",
    "address": "Nilgiri Hill School Campus, Ooty, Tamil Nadu",
    "phone": "+91 80 2345 6789",
    "email": "admissions@nilgiri-hill-sc.edu.in",
    "website": "https://www.nilgiri-hill-sc.edu.in",
    "rating": 4.5,
    "reviewCount": 210,
    "ratingBreakdown": {
      "academics": 4.7,
      "placements": 4.6,
      "faculty": 4.5,
      "campusLife": 4.3,
      "valueForMoney": 4.6
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": true,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "125 Acres",
    "affiliatedUniversity": "State Technical University of Tamil Nadu",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 390000,
      "max": 640000
    },
    "topRecruiters": [],
    "board": [
      "ICSE/ISC",
      "IGCSE"
    ],
    "gender": "Boys",
    "classesOffered": "Class 3 to 12",
    "about": "Nilgiri Hill School located in Ooty, Tamil Nadu was established in 1962. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Sports",
      "Music",
      "Labs"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-19",
    "slug": "sahyadri-boarding-school",
    "name": "Sahyadri Boarding School",
    "shortName": "SBS",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 1998,
    "city": "Pune",
    "state": "Maharashtra",
    "address": "Sahyadri Boarding School Campus, Pune, Maharashtra",
    "phone": "+91 80 2345 6789",
    "email": "admissions@sahyadri-boardi.edu.in",
    "website": "https://www.sahyadri-boardi.edu.in",
    "rating": 4.3,
    "reviewCount": 150,
    "ratingBreakdown": {
      "academics": 4.5,
      "placements": 4.4,
      "faculty": 4.3,
      "campusLife": 4.1,
      "valueForMoney": 4.4
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "130 Acres",
    "affiliatedUniversity": "State Technical University of Maharashtra",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 240000,
      "max": 410000
    },
    "topRecruiters": [],
    "board": [
      "CBSE",
      "State"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 5 to 12",
    "about": "Sahyadri Boarding School located in Pune, Maharashtra was established in 1998. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Sports",
      "Labs",
      "Medical room"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-20",
    "slug": "hill-crest-girls-academy",
    "name": "Hill Crest Girls Academy",
    "shortName": "HCGA",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 1979,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Hill Crest Girls Academy Campus, Dehradun, Uttarakhand",
    "phone": "+91 80 2345 6789",
    "email": "admissions@hill-crest-girl.edu.in",
    "website": "https://www.hill-crest-girl.edu.in",
    "rating": 4.6,
    "reviewCount": 180,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.6,
      "campusLife": 4.4,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "135 Acres",
    "affiliatedUniversity": "State Technical University of Uttarakhand",
    "hostelAvailable": true,
    "hostelFeePerYear": 130000,
    "feeRange": {
      "min": 360000,
      "max": 580000
    },
    "topRecruiters": [],
    "board": [
      "ICSE/ISC",
      "CBSE"
    ],
    "gender": "Girls",
    "classesOffered": "Class 5 to 12",
    "about": "Hill Crest Girls Academy located in Dehradun, Uttarakhand was established in 1979. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Music",
      "Labs",
      "Swimming pool"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-21",
    "slug": "aravalli-public-boarding-school",
    "name": "Aravalli Public Boarding School",
    "shortName": "APBS",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 2005,
    "city": "Jaipur",
    "state": "Rajasthan",
    "address": "Aravalli Public Boarding School Campus, Jaipur, Rajasthan",
    "phone": "+91 80 2345 6789",
    "email": "admissions@aravalli-public.edu.in",
    "website": "https://www.aravalli-public.edu.in",
    "rating": 4,
    "reviewCount": 84,
    "ratingBreakdown": {
      "academics": 4.2,
      "placements": 4.1,
      "faculty": 4,
      "campusLife": 3.8,
      "valueForMoney": 4.1
    },
    "verified": false,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "140 Acres",
    "affiliatedUniversity": "State Technical University of Rajasthan",
    "hostelAvailable": true,
    "hostelFeePerYear": 90000,
    "feeRange": {
      "min": 220000,
      "max": 340000
    },
    "topRecruiters": [],
    "board": [
      "CBSE"
    ],
    "gender": "Boys",
    "classesOffered": "Class 6 to 12",
    "about": "Aravalli Public Boarding School located in Jaipur, Rajasthan was established in 2005. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Sports",
      "Medical room"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-22",
    "slug": "cauvery-residential-academy",
    "name": "Cauvery Residential Academy",
    "shortName": "CRA",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 2011,
    "city": "Mysuru",
    "state": "Karnataka",
    "address": "Cauvery Residential Academy Campus, Mysuru, Karnataka",
    "phone": "+91 80 2345 6789",
    "email": "admissions@cauvery-residen.edu.in",
    "website": "https://www.cauvery-residen.edu.in",
    "rating": 4.4,
    "reviewCount": 126,
    "ratingBreakdown": {
      "academics": 4.6,
      "placements": 4.5,
      "faculty": 4.4,
      "campusLife": 4.2,
      "valueForMoney": 4.5
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": false,
    "recommended": false,
    "completenessScore": 95,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80"
    ],
    "aicteApproved": false,
    "nbaAccredited": false,
    "campusSize": "145 Acres",
    "affiliatedUniversity": "State Technical University of Karnataka",
    "hostelAvailable": true,
    "hostelFeePerYear": 110000,
    "feeRange": {
      "min": 520000,
      "max": 900000
    },
    "topRecruiters": [],
    "board": [
      "IB",
      "IGCSE"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 1 to 12",
    "about": "Cauvery Residential Academy located in Mysuru, Karnataka was established in 2011. It is renowned for its academic excellence, premier faculty, and career outcomes.",
    "highlights": [
      "Accredited and recognized academic excellence",
      "Dedicated placement and career advancement cell",
      "Modern laboratories, digital library, and sports complex",
      "Industry-aligned multidisciplinary curriculum"
    ],
    "facilities": [
      "Hostel",
      "Sports",
      "Music",
      "Labs",
      "Swimming pool"
    ],
    "studentFacultyRatio": "1:15",
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Registration",
        "description": "Submit application form on the portal."
      },
      {
        "step": 2,
        "title": "Entrance Examination / Assessment",
        "description": "Appear for accepted entrance or interaction."
      },
      {
        "step": 3,
        "title": "Seat Allotment & Document Verification",
        "description": "Report for counselling and fee payment."
      }
    ],
    "courses": []
  },
  {
    "id": "inst-board-abacus",
    "slug": "abacus-international-school",
    "name": "ABACUS International School",
    "shortName": "ABACUS",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 2008,
    "city": "Tiruppur",
    "state": "Tamil Nadu",
    "address": "Kangeyam Main Road, Tiruppur, Tamil Nadu 641604",
    "phone": "+91 421 242 8888",
    "email": "admissions@abacusinternational.edu.in",
    "website": "https://abacusinternational.edu.in",
    "rating": 4.8,
    "reviewCount": 94,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "28 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 180000,
      "max": 320000
    },
    "about": "ABACUS International School is a premier co-educational boarding school in Tiruppur offering top-tier CBSE education, world-class athletic infrastructure, and comprehensive boarding amenities.",
    "highlights": [
      "CBSE Affiliated",
      "Smart Tech Classrooms",
      "Olympic Size Pool",
      "24/7 Health Center",
      "Robotics & AI Labs"
    ],
    "facilities": [
      "Digital Classrooms",
      "Physics & Chem Labs",
      "Hostel Blocks",
      "Dining Hall",
      "Sports Arena",
      "Swimming Pool",
      "Library",
      "Medical Infirmary"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "board": [
      "CBSE"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 1 to 12",
    "courses": []
  },
  {
    "id": "inst-board-abhyas",
    "slug": "abhyas-the-global-school",
    "name": "Abhyas The Global School",
    "shortName": "Abhyas",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 2012,
    "city": "Bhimavaram",
    "state": "Andhra Pradesh",
    "address": "Bhimavaram Campus, West Godavari District, Andhra Pradesh 534201",
    "phone": "+91 8816 235 999",
    "email": "info@abhyasglobalschool.edu.in",
    "website": "https://abhyasglobalschool.edu.in",
    "rating": 4.7,
    "reviewCount": 82,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "32 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 160000,
      "max": 280000
    },
    "about": "Abhyas The Global School combines rigorous academic discipline with progressive holistic learning, modern residential accommodation, and expansive sports complexes in Andhra Pradesh.",
    "highlights": [
      "CBSE Curriculum",
      "Holistic Value Education",
      "State-of-the-Art Dorms",
      "Eco-Friendly Campus"
    ],
    "facilities": [
      "Science Labs",
      "Auditorium",
      "Residential Quarters",
      "Tennis Courts",
      "Organic Cafeteria",
      "Health Care Unit"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "board": [
      "CBSE"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 3 to 12",
    "courses": []
  },
  {
    "id": "inst-board-aadya",
    "slug": "aadya-residential-academy",
    "name": "Aadya Residential Academy",
    "shortName": "Aadya",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 2015,
    "city": "Bengaluru",
    "state": "Karnataka",
    "address": "Devanahalli Road, Bengaluru, Karnataka 562110",
    "phone": "+91 80 4567 1122",
    "email": "admissions@aadyaacademy.edu.in",
    "website": "https://aadyaacademy.edu.in",
    "rating": 4.9,
    "reviewCount": 118,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "40 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 250000,
      "max": 420000
    },
    "about": "Aadya Residential Academy is an international standard residential school situated in Bengaluru offering blended CBSE curriculum, competitive exam prep, equestrian training, and high-tech labs.",
    "highlights": [
      "CBSE Affiliated",
      "Integrated Foundation Batches",
      "Equestrian & Golf Academy",
      "International Student Exchange"
    ],
    "facilities": [
      "Language Lab",
      "Equestrian Ground",
      "Modern Hostels",
      "Indoor Gymnasium",
      "Fine Arts Studio",
      "Steam & Vedic Learning Center"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "board": [
      "CBSE"
    ],
    "gender": "Co-ed",
    "classesOffered": "Class 4 to 12",
    "courses": []
  },
  {
    "id": "inst-board-doon",
    "slug": "the-doon-school",
    "name": "The Doon School",
    "shortName": "Doon",
    "category": "boarding_school",
    "ownership": "Private",
    "establishedYear": 1935,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Mall Road, Dehradun, Uttarakhand 248001",
    "phone": "+91 135 252 6400",
    "email": "admissions@doonschool.com",
    "website": "https://doonschool.com",
    "rating": 4.9,
    "reviewCount": 260,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "70 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 1050000,
      "max": 1280000
    },
    "about": "The Doon School is India's most prestigious all-boys boarding school, world renowned for producing global leaders, rigorous academic scholarship, and character development.",
    "highlights": [
      "IB / ISC Board",
      "Heritage Legacy Campus",
      "Alumni Network of Global Leaders",
      "Pristine Himalayan Foothills"
    ],
    "facilities": [
      "Heritage Library",
      "Rose Bowl Amphitheatre",
      "Olympic Standard Pool",
      "Shooting Range",
      "Design & Tech Wing"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "board": [
      "IB"
    ],
    "gender": "Boys",
    "classesOffered": "Class 7 to 12",
    "courses": []
  },
  {
    "id": "inst-mgmt-metro",
    "slug": "metro-business-school",
    "name": "Metro Business School",
    "shortName": "MBS",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 2002,
    "city": "Mumbai",
    "state": "Maharashtra",
    "address": "Bandra Kurla Complex, Mumbai, Maharashtra 400051",
    "phone": "+91 22 6123 4567",
    "email": "admissions@metrobusiness.edu.in",
    "website": "https://metrobusiness.edu.in",
    "rating": 4.8,
    "reviewCount": 145,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 750000,
      "max": 1400000
    },
    "about": "Metro Business School Mumbai offers elite management programmes with fintech, analytics, and leadership concentrations in the heart of India's financial capital.",
    "highlights": [
      "AICTE Approved",
      "BKC Financial District Advantage",
      "100% Placement Record",
      "Global Dual-Degree Options"
    ],
    "facilities": [
      "Bloomberg Trading Terminal",
      "Executive Lecture Halls",
      "Incubation Hub",
      "Digital Library",
      "Auditorium"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-mgmt-metro-c1",
        "name": "MBA",
        "branch": "Finance & Marketing",
        "level": "postgraduate",
        "seats": 120,
        "eligibility": "Bachelor degree with 50%, CAT / MAT / CMAT",
        "annualFee": 825000,
        "duration": "2 Years",
        "degree": "MBA",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-metro-c2",
        "name": "PGDM",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "seats": 60,
        "eligibility": "Bachelor degree with 50%, CAT / XAT",
        "annualFee": 1330000,
        "duration": "2 Years",
        "degree": "PGDM",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-metro-c3",
        "name": "BBA",
        "branch": "General Management",
        "level": "undergraduate",
        "seats": 80,
        "eligibility": "10+2 with 50%",
        "annualFee": 600000,
        "duration": "3 Years",
        "degree": "BBA",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-mgmt-capital",
    "slug": "capital-institute-of-management",
    "name": "Capital Institute of Management",
    "shortName": "CIM",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 1999,
    "city": "Delhi",
    "state": "Delhi",
    "address": "Qutab Institutional Area, New Delhi 110016",
    "phone": "+91 11 2656 7890",
    "email": "contact@capitalmgmt.edu.in",
    "website": "https://capitalmgmt.edu.in",
    "rating": 4.7,
    "reviewCount": 130,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 680000,
      "max": 1250000
    },
    "about": "Capital Institute of Management is a premier B-School in New Delhi recognized for top-notch PGDM and MBA programmes with policy, consulting, and global business specializations.",
    "highlights": [
      "AACSB Member",
      "Top 25 NIRF Contender",
      "Industry Mentorship",
      "Foreign Exchange Programmes"
    ],
    "facilities": [
      "Executive Classrooms",
      "Case Study Rooms",
      "Hostel Accommodation",
      "Sports Complex",
      "Innovation Center"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-mgmt-capital-c1",
        "name": "MBA",
        "branch": "Finance & Marketing",
        "level": "postgraduate",
        "seats": 120,
        "eligibility": "Bachelor degree with 50%, CAT / MAT / CMAT",
        "annualFee": 748000,
        "duration": "2 Years",
        "degree": "MBA",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-capital-c2",
        "name": "PGDM",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "seats": 60,
        "eligibility": "Bachelor degree with 50%, CAT / XAT",
        "annualFee": 1187500,
        "duration": "2 Years",
        "degree": "PGDM",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-capital-c3",
        "name": "BBA",
        "branch": "General Management",
        "level": "undergraduate",
        "seats": 80,
        "eligibility": "10+2 with 50%",
        "annualFee": 544000,
        "duration": "3 Years",
        "degree": "BBA",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-mgmt-lakeview",
    "slug": "lakeview-b-school",
    "name": "Lakeview B-School",
    "shortName": "LBS",
    "category": "management_college",
    "ownership": "Autonomous",
    "establishedYear": 2005,
    "city": "Hyderabad",
    "state": "Telangana",
    "address": "Hitec City, Hyderabad, Telangana 500081",
    "phone": "+91 40 4455 6677",
    "email": "info@lakeviewbschool.edu.in",
    "website": "https://lakeviewbschool.edu.in",
    "rating": 4.6,
    "reviewCount": 98,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 550000,
      "max": 1100000
    },
    "about": "Lakeview B-School provides cutting-edge business analytics and technology management degrees situated adjacent to Hyderabad's premier tech corridor.",
    "highlights": [
      "Autonomous University",
      "Hitec City Placement Ecosystem",
      "Data Analytics Lab",
      "Scholarships for Merit"
    ],
    "facilities": [
      "Modern Computing Lab",
      "Amphitheatre",
      "Cafeteria",
      "Hostels",
      "Library"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-mgmt-lakeview-c1",
        "name": "MBA",
        "branch": "Finance & Marketing",
        "level": "postgraduate",
        "seats": 120,
        "eligibility": "Bachelor degree with 50%, CAT / MAT / CMAT",
        "annualFee": 605000,
        "duration": "2 Years",
        "degree": "MBA",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-lakeview-c2",
        "name": "PGDM",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "seats": 60,
        "eligibility": "Bachelor degree with 50%, CAT / XAT",
        "annualFee": 1045000,
        "duration": "2 Years",
        "degree": "PGDM",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-lakeview-c3",
        "name": "BBA",
        "branch": "General Management",
        "level": "undergraduate",
        "seats": 80,
        "eligibility": "10+2 with 50%",
        "annualFee": 440000,
        "duration": "3 Years",
        "degree": "BBA",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-mgmt-eastern",
    "slug": "eastern-school-of-management",
    "name": "Eastern School of Management",
    "shortName": "ESM",
    "category": "management_college",
    "ownership": "Private",
    "establishedYear": 2007,
    "city": "Kolkata",
    "state": "West Bengal",
    "address": "Salt Lake Sector V, Kolkata, West Bengal 700091",
    "phone": "+91 33 2357 8899",
    "email": "admissions@easternmgmt.edu.in",
    "website": "https://easternmgmt.edu.in",
    "rating": 4.5,
    "reviewCount": 76,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 480000,
      "max": 890000
    },
    "about": "Eastern School of Management Kolkata offers value-driven management education, practical corporate internships, and entrepreneurship incubation in Salt Lake Sector V.",
    "highlights": [
      "AICTE Approved",
      "Start-up Incubator",
      "Affordable ROI",
      "Strategic Corporate Tie-ups"
    ],
    "facilities": [
      "Smart Auditoriums",
      "Conference Halls",
      "Library",
      "Recreation Center"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-mgmt-eastern-c1",
        "name": "MBA",
        "branch": "Finance & Marketing",
        "level": "postgraduate",
        "seats": 120,
        "eligibility": "Bachelor degree with 50%, CAT / MAT / CMAT",
        "annualFee": 528000,
        "duration": "2 Years",
        "degree": "MBA",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-eastern-c2",
        "name": "PGDM",
        "branch": "Business Analytics",
        "level": "postgraduate",
        "seats": 60,
        "eligibility": "Bachelor degree with 50%, CAT / XAT",
        "annualFee": 845500,
        "duration": "2 Years",
        "degree": "PGDM",
        "examAccepted": []
      },
      {
        "id": "inst-mgmt-eastern-c3",
        "name": "BBA",
        "branch": "General Management",
        "level": "undergraduate",
        "seats": 80,
        "eligibility": "10+2 with 50%",
        "annualFee": 384000,
        "duration": "3 Years",
        "degree": "BBA",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-eng-southern",
    "slug": "southern-tech-institute",
    "name": "Southern Tech Institute",
    "shortName": "STI",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 1996,
    "city": "Chennai",
    "state": "Tamil Nadu",
    "address": "OMR IT Corridor, Chennai, Tamil Nadu 600119",
    "phone": "+91 44 2450 1234",
    "email": "admissions@southerntech.edu.in",
    "website": "https://southerntech.edu.in",
    "rating": 4.8,
    "reviewCount": 160,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 220000,
      "max": 380000
    },
    "about": "Southern Tech Institute Chennai is a tier-1 accredited engineering college renowned for Computer Science, Robotics, VLSI Design, and stellar international campus placements.",
    "highlights": [
      "NAAC A++",
      "NBA Accredited",
      "100+ Patents Filed",
      "Top 50 NIRF Rank"
    ],
    "facilities": [
      "NVIDIA AI Supercomputing Lab",
      "Cleanroom Facility",
      "Modern Hostels",
      "Athletic Track",
      "Robotics Center"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-eng-southern-c1",
        "name": "B.Tech",
        "branch": "Computer Science & Engineering",
        "level": "undergraduate",
        "seats": 180,
        "eligibility": "10+2 with 50% in PCM, JEE Main / State Entrance",
        "annualFee": 242000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-southern-c2",
        "name": "B.Tech",
        "branch": "Electronics & Communication",
        "level": "undergraduate",
        "seats": 120,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 231000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-southern-c3",
        "name": "B.Tech",
        "branch": "Mechanical Engineering",
        "level": "undergraduate",
        "seats": 60,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 220000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-southern-c4",
        "name": "M.Tech",
        "branch": "Computer Science & Engineering",
        "level": "postgraduate",
        "seats": 30,
        "eligibility": "B.Tech in relevant branch with 55%, GATE",
        "annualFee": 342000,
        "duration": "2 Years",
        "degree": "M.Tech",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-eng-western",
    "slug": "western-engineering-college",
    "name": "Western Engineering College",
    "shortName": "WEC",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 2001,
    "city": "Pune",
    "state": "Maharashtra",
    "address": "Hinjawadi Phase 1, Pune, Maharashtra 411057",
    "phone": "+91 20 6789 2233",
    "email": "admissions@westerneng.edu.in",
    "website": "https://westerneng.edu.in",
    "rating": 4.7,
    "reviewCount": 135,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 195000,
      "max": 350000
    },
    "about": "Western Engineering College Pune delivers world-class engineering education in Automobile, Mechanical, CSE and AI with deep Hinjawadi tech-park corporate integration.",
    "highlights": [
      "Autonomous Institute",
      "Automotive R&D Center",
      "High Placement Rate",
      "Industry-Grade Labs"
    ],
    "facilities": [
      "Automotive Workshop",
      "CAD/CAM Lab",
      "Hostels",
      "Library",
      "Sports Grounds"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-eng-western-c1",
        "name": "B.Tech",
        "branch": "Computer Science & Engineering",
        "level": "undergraduate",
        "seats": 180,
        "eligibility": "10+2 with 50% in PCM, JEE Main / State Entrance",
        "annualFee": 214500,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-western-c2",
        "name": "B.Tech",
        "branch": "Electronics & Communication",
        "level": "undergraduate",
        "seats": 120,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 204750,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-western-c3",
        "name": "B.Tech",
        "branch": "Mechanical Engineering",
        "level": "undergraduate",
        "seats": 60,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 195000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-western-c4",
        "name": "M.Tech",
        "branch": "Computer Science & Engineering",
        "level": "postgraduate",
        "seats": 30,
        "eligibility": "B.Tech in relevant branch with 55%, GATE",
        "annualFee": 315000,
        "duration": "2 Years",
        "degree": "M.Tech",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-eng-bengaluru",
    "slug": "bengaluru-institute-of-tech",
    "name": "Bengaluru Institute of Tech",
    "shortName": "BIT",
    "category": "engineering_college",
    "ownership": "Private",
    "establishedYear": 1992,
    "city": "Bengaluru",
    "state": "Karnataka",
    "address": "K.R. Road, V.V. Puram, Bengaluru, Karnataka 560004",
    "phone": "+91 80 2661 5865",
    "email": "principal@bit-bangalore.edu.in",
    "website": "https://bit-bangalore.edu.in",
    "rating": 4.7,
    "reviewCount": 180,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 210000,
      "max": 390000
    },
    "about": "Bengaluru Institute of Technology is one of Karnataka's premier technical institutions situated in the heart of Bengaluru, affiliated with VTU and recognized by AICTE.",
    "highlights": [
      "VTU Affiliated",
      "AICTE Approved",
      "Strong Placement Records",
      "Active Research Cells"
    ],
    "facilities": [
      "Central Computing Facility",
      "Mechanical Workshops",
      "Library",
      "Hostels",
      "Gymkhana"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-eng-bengaluru-c1",
        "name": "B.Tech",
        "branch": "Computer Science & Engineering",
        "level": "undergraduate",
        "seats": 180,
        "eligibility": "10+2 with 50% in PCM, JEE Main / State Entrance",
        "annualFee": 231000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-bengaluru-c2",
        "name": "B.Tech",
        "branch": "Electronics & Communication",
        "level": "undergraduate",
        "seats": 120,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 220500,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-bengaluru-c3",
        "name": "B.Tech",
        "branch": "Mechanical Engineering",
        "level": "undergraduate",
        "seats": 60,
        "eligibility": "10+2 with 50% in PCM",
        "annualFee": 210000,
        "duration": "4 Years",
        "degree": "B.Tech",
        "examAccepted": []
      },
      {
        "id": "inst-eng-bengaluru-c4",
        "name": "M.Tech",
        "branch": "Computer Science & Engineering",
        "level": "postgraduate",
        "seats": 30,
        "eligibility": "B.Tech in relevant branch with 55%, GATE",
        "annualFee": 351000,
        "duration": "2 Years",
        "degree": "M.Tech",
        "examAccepted": []
      }
    ]
  },
  {
    "id": "inst-eng-hillstate",
    "slug": "hill-state-polytechnic",
    "name": "Hill State Polytechnic",
    "shortName": "HSP",
    "category": "engineering_college",
    "ownership": "Government",
    "establishedYear": 1985,
    "city": "Dehradun",
    "state": "Uttarakhand",
    "address": "Rajpur Road, Dehradun, Uttarakhand 248009",
    "phone": "+91 135 273 4567",
    "email": "info@hillstatepoly.gov.in",
    "website": "https://hillstatepoly.gov.in",
    "rating": 4.5,
    "reviewCount": 65,
    "ratingBreakdown": {
      "academics": 4.8,
      "placements": 4.7,
      "faculty": 4.8,
      "campusLife": 4.6,
      "valueForMoney": 4.7
    },
    "verified": true,
    "admissionsOpen": true,
    "featured": true,
    "recommended": true,
    "completenessScore": 92,
    "approvalStatus": "approved",
    "logo": "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80",
    "coverImage": "https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80"
    ],
    "naacGrade": "A+",
    "aicteApproved": true,
    "campusSize": "30 acres",
    "hostelAvailable": true,
    "hostelFeePerYear": 80000,
    "feeRange": {
      "min": 45000,
      "max": 85000
    },
    "about": "Hill State Polytechnic Dehradun is an established government technical institute delivering premier diploma and technical programmes in Civil, Electrical, and Mechanical engineering.",
    "highlights": [
      "State Govt Accredited",
      "Affordable Tuition",
      "Hands-on Practical Training",
      "Apprenticeship Placement"
    ],
    "facilities": [
      "Heavy Machinery Workshop",
      "Surveying Lab",
      "Drawing Halls",
      "Library",
      "Sports Field"
    ],
    "admissionProcess": [
      {
        "step": 1,
        "title": "Online Application",
        "description": "Submit application form along with academic transcripts and identification records."
      },
      {
        "step": 2,
        "title": "Entrance Assessment / Interview",
        "description": "Participate in written evaluation or faculty interaction as per institutional guidelines."
      },
      {
        "step": 3,
        "title": "Document Verification & Fee Remittance",
        "description": "Verify certificates, confirm provisional seat allocation, and settle initial semester fees."
      }
    ],
    "courses": [
      {
        "id": "inst-eng-hillstate-c1",
        "name": "Diploma",
        "branch": "Civil Engineering",
        "level": "diploma",
        "seats": 60,
        "eligibility": "10th with Science & Math",
        "annualFee": 35000,
        "duration": "3 Years",
        "degree": "Diploma",
        "examAccepted": []
      },
      {
        "id": "inst-eng-hillstate-c2",
        "name": "Diploma",
        "branch": "Mechanical Engineering",
        "level": "diploma",
        "seats": 60,
        "eligibility": "10th with Science & Math",
        "annualFee": 35000,
        "duration": "3 Years",
        "degree": "Diploma",
        "examAccepted": []
      },
      {
        "id": "inst-eng-hillstate-c3",
        "name": "Diploma",
        "branch": "Electrical Engineering",
        "level": "diploma",
        "seats": 60,
        "eligibility": "10th with Science & Math",
        "annualFee": 35000,
        "duration": "3 Years",
        "degree": "Diploma",
        "examAccepted": []
      },
      {
        "id": "inst-eng-hillstate-c4",
        "name": "Diploma",
        "branch": "Computer Science",
        "level": "diploma",
        "seats": 60,
        "eligibility": "10th with Science & Math",
        "annualFee": 38000,
        "duration": "3 Years",
        "degree": "Diploma",
        "examAccepted": []
      }
    ]
  }
];
