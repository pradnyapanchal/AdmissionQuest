# AdmissionQuest Database Architecture & PostgreSQL Schema

## 1. Executive Summary & Design Methodology

The AdmissionQuest database architecture is strictly implemented in **PostgreSQL** using the **Django ORM** (`psycopg2-binary` engine). It is directly engineered from real-world institutional disclosure schemas (specifically the multifaceted Engineering and Management datasets of premier institutes such as the Indian Institute of Technology Bombay).

### Schema Design Principles

1. **Relational Normalization where Queries & Filters Matter**:
   - High-cardinality entities (Courses, Fees, Cutoffs, Placements, Faculty, Scholarships, Gallery Images, Reviews, and FAQs) are normalized into individual relational tables with foreign keys linking back to `colleges_college`.
   - This ensures fast B-Tree indexing, distinct filtering (e.g. by state, city, stream, fee brackets, and cutoff scores), and database-level cascading deletes (`ON DELETE CASCADE`).

2. **JSONField for Variable / Polymorphic Arrays**:
   - Features like `facilities` list, `streams_offered`, `levels_offered`, `top_recruiters`, and raw JSON tables are preserved as native PostgreSQL `jsonb` fields. This provides flexibility for varying scraped rows without losing schema fidelity.

3. **Homepage Sections Separation**:
   - Homepage curation (`FeaturedCollege`, `TransparentRanking`, `TopColleges`, `Trending`, `Testimonial`, `NewsBlog`) is cleanly separated into the `sections` app. This enables super administrators to reorder, toggle visibility, and update badges from the React Super Admin panel without modifying core institutional records.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    COLLEGE ||--o| CONTACT : "has"
    COLLEGE ||--o| LOCATION : "located at"
    COLLEGE ||--o{ COURSE : "offers"
    COLLEGE ||--o{ FEE : "charges"
    COLLEGE ||--o{ PLACEMENT : "records"
    COLLEGE ||--o{ CUTOFF : "publishes"
    COLLEGE ||--o{ FACULTY : "employs"
    COLLEGE ||--o{ SCHOLARSHIP : "grants"
    COLLEGE ||--o{ GALLERY_IMAGE : "displays"
    COLLEGE ||--o{ SOCIAL_LINK : "connects"
    COLLEGE ||--o{ PDF_DOCUMENT : "provides"
    COLLEGE ||--o{ FAQ : "answers"
    COLLEGE ||--o{ REVIEW : "receives"
    COLLEGE ||--o{ FEATURED_COLLEGE : "featured in"
    COLLEGE ||--o{ TRANSPARENT_RANKING : "ranked in"
    COLLEGE ||--o{ TOP_COLLEGES : "categorized in"
    COLLEGE ||--o{ TRENDING : "trending in"
    COLLEGE ||--o{ TESTIMONIAL : "quoted in"

    COLLEGE {
        bigint id PK
        varchar name "Indexed"
        varchar short_name
        varchar slug "Unique, Indexed"
        varchar stream "Indexed"
        varchar institution_type
        varchar city "Indexed"
        varchar state "Indexed"
        varchar ownership
        varchar established
        varchar campus_size
        varchar student_count
        varchar faculty_count
        varchar gender
        float rating
        integer reviews_count
        varchar nirf_listing
        varchar careers360_rating
        varchar naac_grade
        text about
        boolean hostel
        boolean boys_hostel
        boolean girls_hostel
        jsonb hostel_details
        jsonb highlights
        jsonb facilities
        varchar logo_url
        varchar cover_url
        timestamp created_at
        timestamp updated_at
    }

    CONTACT {
        bigint id PK
        bigint college_id FK
        text address
        varchar pincode
        jsonb phones
        jsonb emails
        varchar website
    }

    LOCATION {
        bigint id PK
        bigint college_id FK
        float latitude
        float longitude
        varchar map_url
    }

    COURSE {
        bigint id PK
        bigint college_id FK
        varchar name
        varchar level
        varchar stream
        varchar duration
        varchar study_mode
        varchar seats
        varchar fees
        bigint fee_min_value
        bigint fee_max_value
        text eligibility
        jsonb exams
    }

    FEE {
        bigint id PK
        bigint college_id FK
        varchar course_name
        varchar level
        varchar stream
        varchar fee_type
        varchar fee_label
        varchar amount_text
        bigint amount_rupees
        varchar period
        varchar source
    }

    PLACEMENT {
        bigint id PK
        bigint college_id FK
        varchar year
        varchar average_package
        varchar highest_package
        varchar median_package
        integer total_offers
        integer companies_count
        jsonb top_recruiters
        jsonb raw_data
    }

    CUTOFF {
        bigint id PK
        bigint college_id FK
        varchar course_name
        varchar exam_name
        varchar category
        varchar round
        varchar opening_rank
        varchar closing_rank
        varchar year
    }

    FACULTY {
        bigint id PK
        bigint college_id FK
        varchar name
        varchar role
        varchar department
        varchar qualification
        varchar experience
        varchar photo_url
    }

    SCHOLARSHIP {
        bigint id PK
        bigint college_id FK
        varchar name
        varchar amount_text
        text eligibility
        text selection_procedure
        varchar source
    }

    GALLERY_IMAGE {
        bigint id PK
        bigint college_id FK
        varchar url
        varchar caption
        varchar kind
    }

    SOCIAL_LINK {
        bigint id PK
        bigint college_id FK
        varchar platform
        varchar url
    }

    PDF_DOCUMENT {
        bigint id PK
        bigint college_id FK
        varchar title
        varchar url
        varchar category
    }

    FAQ {
        bigint id PK
        bigint college_id FK
        text question
        text answer
    }

    REVIEW {
        bigint id PK
        bigint college_id FK
        varchar author
        float rating
        text comment
        varchar date
    }

    FEATURED_COLLEGE {
        bigint id PK
        bigint college_id FK
        varchar badge
        varchar highlight_text
        integer order
        boolean is_active
    }

    TRANSPARENT_RANKING {
        bigint id PK
        bigint college_id FK
        varchar rank_display
        varchar metric_label
        varchar metric_value
        varchar badge
        integer order
        boolean is_active
    }

    TOP_COLLEGES {
        bigint id PK
        bigint college_id FK
        varchar stream
        varchar badge
        integer order
        boolean is_active
    }

    TRENDING {
        bigint id PK
        bigint college_id FK
        varchar badge
        varchar views_or_applicants
        integer order
        boolean is_active
    }

    TESTIMONIAL {
        bigint id PK
        bigint college_id FK
        varchar student_name
        varchar course_or_role
        varchar stream
        text quote
        float rating
        varchar avatar
        integer order
        boolean is_active
    }

    NEWS_BLOG {
        bigint id PK
        varchar title
        varchar slug
        varchar category
        text snippet
        text content
        varchar image_url
        varchar read_time
        timestamp published_at
        integer order
        boolean is_active
    }
```

---

## 3. Rationale for Each Model

| Model | Table Name | Purpose & Rationale |
|---|---|---|
| **College** | `colleges_college` | Central entity representing the academic institution. Holds primary metadata, accreditations, campus sizes, ratings, and indexed lookup fields (`name`, `city`, `state`, `stream`, `slug`). |
| **Contact** | `colleges_contact` | One-to-one relationship holding phone arrays, email arrays, postal address, pincode, and official website. Placed prominently at the top of the profile page. |
| **Location** | `colleges_location` | One-to-one relationship storing latitude, longitude, and embedded map URLs for GIS/mapping. |
| **Course** | `colleges_course` | Individual degree programs (e.g. B.Tech Computer Science, MBA). Stores level (UG/PG), study mode, seat count, eligibility text, and entrance exams accepted. |
| **Fee** | `colleges_fee` | Granular fee items (Tuition fee, hostel charges, mess advance, other deposits) parsed from official college fee tables. |
| **Placement** | `colleges_placement` | Historical and latest placement statistics (average package, highest package, recruiters, total offers). |
| **Cutoff** | `colleges_cutoff` | Exam closing ranks (JEE Advanced, GATE, CAT, etc.) categorized by reservation group and round. |
| **Faculty** | `colleges_faculty` | Academic professors, deans, and department leads with qualifications and designations. |
| **Scholarship** | `colleges_scholarship` | Financial aid, fee waiver schemes, eligibility income caps, and donor endowments. |
| **GalleryImage** | `colleges_galleryimage` | Institutional campus photography, lab facilities, libraries, and student life. |
| **SocialLink** | `colleges_sociallink` | Direct links to verified LinkedIn, YouTube, X, and Facebook institutional channels. |
| **PDFDocument** | `colleges_pdfdocument` | Official admission brochures, seat matrices, and curriculum documents. |
| **FAQ** | `colleges_faq` | Frequently asked questions regarding admissions, documents, and campus life. |
| **Review** | `colleges_review` | Verified student and alumni reviews, ratings, and subjective feedback. |
| **CounsellingLead** | `colleges_counsellinglead` | Inquiries submitted by prospective students requesting counseling calls. |
| **FeaturedCollege** | `sections_featuredcollege` | Database-driven homepage featured showcase with customizable priority order and badges. |
| **TransparentRanking** | `sections_transparentranking` | Objective ranking metrics comparison section on the homepage. |
| **TopColleges** | `sections_topcolleges` | Curated top colleges filtered by stream (Engineering vs. Management). |
| **Trending** | `sections_trending` | Campuses experiencing high student search interest and application volume. |
| **Testimonial** | `sections_testimonial` | Student testimonials highlighting genuine portal discoveries. |
| **NewsBlog** | `sections_newsblog` | Admissions news, counseling analysis, and deadline announcements. |

---

## 4. Indexing & Query Optimization

PostgreSQL indexes have been explicitly applied on the fields most frequently queried by student filters and URL routing:
```python
class Meta:
    indexes = [
        models.Index(fields=['name']),
        models.Index(fields=['city']),
        models.Index(fields=['state']),
        models.Index(fields=['stream']),
        models.Index(fields=['slug']),
    ]
```

- `slug` has both `unique=True` and a B-Tree index for instantaneous `O(1)` profile retrieval.
- `city`, `state`, and `stream` indexes provide sub-millisecond filtering on the listing page even with thousands of colleges.
- `created_at` and `updated_at` are tracked on every model to enable timestamp audit trails.

---

## 5. Idempotent Ingestion (`import_colleges.py`)

The management command uses Django's `update_or_create` pattern:
1. Matches the college by its unique `slug`. If found, updates existing fields; if not found, creates a new record.
2. Ingests nested child models (`Course`, `Fee`, `Cutoff`, `Placement`, `Contact`, `Faculty`, `Scholarship`) cleanly without duplicate key violations.
3. Safe to run repeatedly on new data batches without duplicating records.
