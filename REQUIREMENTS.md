# SHIFA CLINIC — Requirements Specification

> Living document tracking functional requirements, user roles, and design decisions for the Shifa Clinic Management Software.

---

## 1. Overview & Goals
- **Clinic Name:** SHIFA CLINIC
- **Purpose:** Shared clinic management web application used by multiple doctors and nursing staff.
- **Engineering Principles:**
  - Keep code minimal, modular, and well-organized for easy future edits and debugging.
  - Isolate data persistence and authentication behind a clean `src/services/` layer so we can start with a local DB (`localStorage` for now) and swap in a cloud DB + Auth (e.g., Supabase Postgres + Auth) later without rewriting UI components.
  - Responsive web-first design (works on clinic desktops, tablets, and mobile browsers).

---

## 2. User Accounts & Authentication
- Users sign in with a **username and password** and can sign out.
- Initial clinic accounts (local demo auth for Phase 1; cloud auth in Phase 2):
  - **Dr. Akka** (`akka`) — Doctor (sees only patients, appointments, and reviews assigned to Dr. Akka; full clinical editing)
  - **Dr. Anna** (`anna`) — Doctor (sees only patients, appointments, and reviews assigned to Dr. Anna; full clinical editing)
  - **Dr. Annaka** (`annaka`) — Doctor (sees only patients, appointments, and reviews assigned to Dr. Annaka; full clinical editing)
  - **Front Desk / Admin** (`frontdesk`) — Unified admin & front desk account: sees full clinic list across all doctors, manages Doctors, registers patients, books appointments, reassigns doctors, and edits **Vitals**; **Clinical Notes** and **Prescription** are **read-only** (can still preview/print/share prescriptions).
- Patient records and visits are **shared across doctors** in the clinic.

---

## 3. Core Functional Modules

### 3.1 Home Page (Appointments) & Patients DB
- Shown immediately after login, with top navigation switching between **Appointments** and **Patients DB**.
- **Appointments View:**
  - Displays **Today's Appointments** and **Upcoming Appointments** (booked for future dates) with **OP Number**, **Patient Name**, assigned doctor, optional time slot, and visit status (`Waiting`, `Vitals Done`, `Completed`).
  - Automatically lists patients with a **Review Date** (from their previous prescription) in a distinct **Review** section directly beneath the booked appointments, showing investigations to bring; clicking a review row opens **Vitals** while keeping them in the Review section until explicitly moved via **Move to Appointments**.
  - Clicking a patient opens their visit directly on the **Vitals** tab.
  - **Book Appointment** button lets staff pick any existing patient from the Patients DB (or jump to Register New Patient), pick a date, optional time, and consulting doctor.
- **Patients DB View:**
  - Full searchable directory of all registered clinic patients (OP Number, Name, Age/Sex, Phone, Address, Last Visit Date) with one-click **Book Appointment** and **Register New Patient** actions.

### 3.2 Patient Registration
- Captures:
  - **Name** (required)
  - **Age** (required)
  - **Sex** (`Male` / `Female` / `Other`, required)
  - **Address**
  - **Phone Number** (required; used for WhatsApp sharing)
- Auto-generates a unique **OP Number** (e.g., `OP-1001`, `OP-1002`, ...).
- Option to immediately queue the patient into **Today's Appointments**.

### 3.3 Vitals Page (Tab 1 of Patient Visit)
- Opened by default when clicking a patient from Today's Appointments.
- Fields:
  - **BP** (`mmHg`), **Pulse** (`bpm`), **Temperature** (`°F`), **SpO2** (`%`)
  - **Weight** (`kg`), **Height** (`cm`), and **Auto-calculated BMI** (`kg/m²` with clinical category badge: Underweight / Normal / Overweight / Obese)
  - **Allergies** (prominently surfaced in the patient banner if present)

### 3.4 Clinical Notes Page (Tab 2 of Patient Visit)
- Ordered sections:
  1. **Comorbidities** (before Chief Complaints)
  2. **Chief Complaints & History**
  3. **Examination Findings** (below Chief Complaints)
  4. **Investigations (Done Outside)** — separate field to document lab/scan investigations done outside
  5. **Diagnosis** — click to pick saved diagnoses or type a new diagnosis and save it to the shared list (multi-select)
  6. **Treatment Plan**
- **Previous Visits History:** Collapsible timeline displayed beneath all visit tabs (Vitals, Clinical Notes, Prescription, Reports & Scans) and also viewable from the Patients directory.

### 3.5 Prescription Page (Tab 3 of Patient Visit)
- **Repeat Previous Prescription:** One-click button to copy medications from the patient's most recent previous visit into the current prescription.
- **Prescription Table Columns (7 columns):**
  1. **Brand Name** — Autocomplete triggers after typing **2+ letters** from the shared drug catalog (auto-fills Generic Name & default Dose when matched).
  2. **Generic Name** — Printed in brackets underneath the Brand Name on the final printout (`Brand Name` / `(Generic Name)`).
  3. **Dose** — Value + Unit (`mg`, `ml`, `mcg`, `drops`).
  4. **Frequency** — `OD`, `BD`, `TID`, `Q4H`, `Q6H`, `Q8H`, `1-0-0`, `1-0-1`, `0-1-0`, `1-1-1`, `1-1-0`, `SOS`, `1-1-1-1`, `½-0-0`, `½-½-0`, `½-0-½`, `1D/wk`, `2D/wk`, `3D/wk`, `Alt.day`, `1D/month`.
  5. **Duration** — Number + Unit (`week`, `days`, `month`).
  6. **Quantity** — Auto-estimated from Frequency × Duration, editable.
  7. **Remarks** (e.g., `After food`, `Before food`).
- **Follow-up Section (below table):**
  - **Review Date:** Interactive calendar date picker (auto-surfaces patient under Scheduled Reviews on the Appointments page).
  - **Investigations to do at review:** Text area for lab tests / scans to bring at next visit.
- **Official Shifa Clinic Printout & Sharing Rules:**
  - Uses the official **Shifa Clinic (`KARICODE, KOLLAM - 5`)** letterhead format and logo (two wavy steel-blue ribbons framing a terracotta-red medical cross) with doctor name, qualification, and role.
  - **Default Privacy Scope:** ONLY the **Prescription** (Brand Name with `(Generic Name)` underneath), **Review Date**, and **Investigations at Review** are printed/shared.
  - **Optional Clinical Notes Toggle:** Off by default; if the patient requests full details, the doctor can check **"Include Clinical Notes & Vitals in Printout / Handout"** to include the clinical summary in Preview, Print, WhatsApp, and Email.

### 3.6 Reports & Scans Folder + Viewer
- Available as a **Reports & Scans** tab inside each patient visit AND directly from the **Patients DB** row (**Reports** button).
- Organizes uploaded files into folders: **MRI**, **CT / X-Ray**, **Ultrasound**, **Lab Report**, **ECG**, and **Other** (with report date and optional clinical findings notes).
- Built-in viewer modal:
  - **Images (JPG/PNG/WebP):** dark viewing canvas with Zoom In/Out, Rotate 90°, Reset, Open in New Tab, and Download.
  - **PDFs:** inline PDF viewer with Open in New Tab and Download.
- Phase 1 stores files locally in **IndexedDB** (`src/services/reportService.ts`) to support large scans/PDFs beyond `localStorage` limits; Phase 2 swaps this service to cloud object storage (e.g., Supabase Storage).

---

## 4. Phased Roadmap & Design Decisions

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1 (Current)** | Full frontend UI + local `localStorage` DB + mock login (`akka`, `kiran`, `sister`) + seed data + Print/WhatsApp/Email sharing | In Progress |
| **Phase 2 (Next)** | Replace `src/services/` local storage adapters with Cloud DB & Auth (e.g., Supabase Postgres + Auth), Row-Level Security, and cloud deployment (Vercel/Netlify) | Planned |
| **Phase 3 (Optional)** | PWA installability polish / companion mobile app consuming the same cloud backend | Future |

### Change Log
- **2026-12-08:** Initial requirements documented from Shifa Clinic specifications. Decided to build the complete web app with a local swappable service layer first, deferring cloud DB and auth integration to Phase 2.
- **2026-12-08:** Scoped strictly to clinic staff (doctors & sister) for a single clinic (SHIFA CLINIC) — no patient portal or hospital selection. Adopted a clean clinical teal visual design inspired by Apollo and modern EMR apps.
- **2026-12-08:** Added Weight/Height/auto-BMI to Vitals; added Comorbidities, Examination Findings, and outside Investigations to Clinical Notes; upgraded Prescription table to 7 columns (Brand, Generic, Dose + unit, Frequency presets, Duration + unit, Qty, Remarks); added official Shifa Clinic Karicode logo & letterhead printout with `(Generic Name)` under Brand Name and optional "Include Clinical Notes" toggle.
