# 🌉 SkillBridge — Career Returnee & Returnship Platform

> **Bridging the career gap through verified skills, hands-on evidence, and supportive returnship pathways.**

SkillBridge is an end-to-end platform tailored for professionals returning to tech after career breaks (caregiving, parenting, health, sabbatical). Instead of relying on traditional resume filters that penalize employment gaps, SkillBridge evaluates candidates based on **verifiable hands-on assessments**, a **Skill Freshness Passport**, and a **candidate-controlled Evidence Profile**.

---

## 🏛️ Architecture & Production Deployment Stack

```
┌─────────────────────────────────┐
│     Frontend (React + Vite)     │  → Deployed on Vercel
│     TypeScript + TailwindCSS    │
└────────────────┬────────────────┘
                 │ REST API / CORS
                 ▼
┌─────────────────────────────────┐
│   Backend API (Node + Express)  │  → Deployed on Render
│   TypeScript + Google Gemini AI │
└────────────────┬────────────────┘
                 │ PostgreSQL & Storage
                 ▼
┌─────────────────────────────────┐
│    Supabase (Database & Auth)   │  → Hosted on Supabase Cloud
│    Row-Level Security + Storage │
└─────────────────────────────────┘
```

- **Frontend**: React 18, Vite, TypeScript, TailwindCSS, Lucide Icons (Vercel)
- **Backend**: Node.js, Express, TypeScript, Google Gemini API (Render)
- **Database & Storage**: Supabase PostgreSQL with schema & RLS policies, Storage buckets for resumes and evidence

---

## 🚀 Key Features

1. **Zero-Barrier Role Exploration**:
   - 1-click switcher between **Candidate View** and **Employer View** without login friction.
2. **Candidate Profile & Resume Intelligence**:
   - PDF resume upload and automated skill/role extraction via Google Gemini AI.
   - Structured career history, target role, and career break context.
3. **Employer Job Management**:
   - Job creation and AI-assisted requirement extraction.
4. **Itemized Skill Gap Analysis**:
   - Real-time comparison of candidate competencies against target job requirements.
   - 4 Exact Statuses: `Demonstrated`, `Needs Refresh`, `Developing`, `Not Yet Demonstrated`.
   - **Strictly zero overall score** to prevent arbitrary disqualification of returners.
5. **Working Interactive Assessments**:
   - Hands-on coding benchmarks for **Java (Stream API)**, **SQL (Relational Aggregations)**, and **REST APIs (Controller Specs)**.
   - Real-time evaluation awarding **Verified Skill Badges**.
6. **Evidence Profile & Skill Freshness Passport**:
   - Real-time verification of recent code vitality, active projects, and certifications.
   - Granular candidate-controlled sharing settings (`/shared/:token`).
7. **Certified PDF Evidence Report**:
   - Downloadable, employer-ready PDF verification document with verification seal.
8. **Employer Hiring Workflow**:
   - Candidate discovery with multi-criteria filters (skills, experience, verified only).
   - Candidate shortlisting and private interviewer notes.
   - Interview invitations (video call, format, date/time) with candidate accept/decline.
9. **Fellowship & Returnship Programs**:
   - Browse and apply to structured returnship cohorts with protected upskilling hours, stipends, and conversion metrics.
10. **1:1 Mentorship Directory**:
    - Book coaching sessions with certified returner alumni and engineering leaders.
11. **Career Gap Documentation**:
    - Reframes career breaks into recognized strengths: crisis management, adaptability, and continuous upskilling.
12. **30-60-90 Day Returner Ramp-Up Planner**:
    - Progressive milestone roadmap with psychological safety check-ins and pairing checkpoints.

---

## 📁 Repository Structure

```
skillbridge/
├── client/                     # Frontend Application (React + Vite + TypeScript)
│   ├── src/
│   │   ├── components/         # Layout, Navbar, ProtectedRoute, UI components
│   │   ├── contexts/           # AuthContext (with zero-login demo fallback)
│   │   ├── pages/              # 16+ pages covering Candidate & Employer workflows
│   │   └── lib/                # API client and Supabase client
│   ├── vercel.json             # Vercel production rewrites and security headers
│   └── package.json
├── server/                     # Backend API (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── config/             # Supabase & Gemini configurations
│   │   ├── middleware/         # Auth & role middleware with demo mode
│   │   ├── routes/             # candidates, employers, skillgap, assessments,
│   │   │                       # evidence, hiring, programs, notifications
│   │   └── index.ts            # Express server entry point & CORS configuration
│   └── package.json
├── supabase/
│   └── schema.sql              # Complete PostgreSQL database schema with RLS
├── render.yaml                 # Render Infrastructure-as-Code deploy blueprint
├── .env.example                # Unified production environment variable template
└── .gitignore                  # Git ignore rules keeping secrets safe
```

---

## ⚙️ Environment Variables

### Backend (`server/.env` or Render Dashboard)
```env
PORT=10000
NODE_ENV=production
CLIENT_URL=https://skillbridge.vercel.app
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
GEMINI_API_KEY=your-gemini-api-key
```

### Frontend (`client/.env` or Vercel Dashboard)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_API_URL=https://skillbridge-server.onrender.com/api
```

---

## 🛠️ Local Development

```bash
# 1. Install & build backend
cd server
npm install
npm run dev

# 2. In another terminal, install & start frontend
cd client
npm install
npm run dev
```

Visit `http://localhost:5173` to test the application locally.
