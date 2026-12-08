# SHIFA CLINIC — Code Structure & Architecture

> Living map of every file, folder, data model, and design boundary in the codebase. Updated whenever files or responsibilities change.

---

## 1. Architectural Principles
1. **Minimal Dependencies:** React + Vite + TypeScript + plain modular CSS. No bloated UI frameworks or unnecessary state libraries.
2. **Clean Service Boundary:** All reads/writes go through async functions in `src/services/`. UI components never touch `localStorage` directly. Swapping to Supabase/Postgres later only requires updating `src/services/`.
3. **One Responsibility per File:** Each page/tab lives in its own focused file under `src/pages/` or `src/components/`.

---

## 2. Directory Layout

```text
Hospital_Management_Software/
├── REQUIREMENTS.md              # Product requirements, roadmap & changelog
├── CODE_STRUCTURE.md            # This file — architecture & file map
├── index.html                   # App entry HTML (title: Shifa Clinic)
├── package.json                 # Minimal dependencies (react, react-dom, vite, typescript)
├── tsconfig.json                # TypeScript config
├── vite.config.ts               # Vite bundler config
└── src/
    ├── main.tsx                 # React root mount
    ├── App.tsx                  # Top-level routing/view state & auth gate
    ├── types/
    │   └── clinic.ts            # Core TypeScript interfaces (User, Patient, Visit, etc.)
    ├── data/
    │   └── seedData.ts          # Initial users, sample patients, common drugs & diagnoses
    ├── services/
    │   ├── storage.ts           # Low-level localStorage read/write helper (Phase 1 DB)
    │   ├── authService.ts       # Login, logout, current session
    │   ├── patientService.ts    # Patient CRUD, OP number generation, search
    │   ├── visitService.ts          # Today's appointments, visit CRUD, previous visits lookup
    │   ├── catalogService.ts        # Shared saved Diagnoses & Common Drugs lists
    │   └── reportService.ts         # Patient MRI/Scan/PDF storage via IndexedDB (Phase 1)
    ├── utils/
    │   └── sharePrescription.ts     # Formats patient-only handout text + WhatsApp/Email URLs
    ├── components/
    │   ├── ShifaLogo.tsx            # Official Shifa Clinic SVG emblem (ribbons + red cross)
    │   ├── Header.tsx               # Top clinic bar with logo, nav pills, user info & Sign Out
    │   ├── VitalsTab.tsx            # BP, Pulse, Temp, SpO2, Weight, Height, auto-BMI, Allergies
    │   ├── ClinicalNotesTab.tsx     # Comorbidities, Complaints, Exam, Outside Labs, Diagnosis, Plan
    │   ├── PrescriptionTab.tsx      # 7-column Rx table (Brand/Generic/Dose/Freq/Dur/Qty/Remarks) + optional notes toggle
    │   ├── PrescriptionPrint.tsx    # Official Shifa Clinic Karicode letterhead printout (Brand + (Generic), optional clinical summary)
    │   ├── PreviousVisitsSection.tsx# Collapsible previous visits timeline shown beneath all visit tabs
    │   └── ReportsFolder.tsx        # MRI/Scan/Lab folder, upload form, Image/PDF viewer modal
    ├── pages/
    │   ├── LoginPage.tsx            # Username & password login screen
    │   ├── DashboardPage.tsx        # Today's & Upcoming Appointments + quick search
    │   ├── PatientsPage.tsx         # Full searchable Patients table + history/reports/booking
    │   ├── DoctorsPage.tsx          # Admin/Front Desk Doctors directory + add/remove doctor
    │   ├── BookAppointmentModal.tsx # Book appointment from Patients DB (date, time, doctor)
    │   ├── RegisterPatientModal.tsx # Patient registration form modal
    │   └── PatientVisitPage.tsx     # Patient header + Vitals / Clinical Notes / Prescription tabs
    └── styles/
        ├── app.css              # Core layout, variables, forms, tables, responsive rules
        └── print.css            # Dedicated @media print rules for patient prescription sheet
```

---

## 3. Core Data Models (`src/types/clinic.ts`)

- **`User`**: `{ id, username, password, displayName, role: 'doctor' | 'sister' }`
- **`Patient`**: `{ id, opNumber, name, age, sex, address, phone, createdAt }`
- **`Vitals`**: `{ bp, pulse, temperature, spo2, allergies }`
- **`ClinicalNotes`**: `{ complaints, diagnoses: string[], plan }`
- **`PrescriptionItem`**: `{ id, drugName, dosage, days, quantity, remarks }`
- **`Prescription`**: `{ items: PrescriptionItem[], reviewDate, reviewInvestigations }`
- **`Visit`**: `{ id, patientId, visitDate (YYYY-MM-DD), createdAt, doctorName, status, vitals, clinicalNotes, prescription }`

---

## 4. Cloud Migration Path (Phase 2)
When moving from local storage to a cloud backend (e.g., **Supabase**):
1. Create Postgres tables matching the interfaces in `src/types/clinic.ts` (`users/profiles`, `patients`, `visits`, `diagnoses_catalog`, `drugs_catalog`).
2. Replace the internal implementation of `src/services/*.ts` with Supabase client calls while keeping function signatures identical.
3. Remove `src/services/storage.ts` and `src/data/seedData.ts` (or move catalogs to SQL seed).
4. Zero changes required in `src/pages/` or `src/components/`.
