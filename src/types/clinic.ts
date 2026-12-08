export type UserRole = 'doctor' | 'sister' | 'frontdesk';

export interface User {
  id: string;
  username: string;
  password: string;
  displayName: string;
  role: UserRole;
  specialization?: string;
  qualification?: string;
}

export type Sex = 'Male' | 'Female' | 'Other';

export interface Patient {
  id: string;
  opNumber: string;
  name: string;
  age: number;
  sex: Sex;
  address: string;
  phone: string;
  createdAt: string;
}

export interface Vitals {
  bp: string;
  pulse: string;
  temperature: string;
  spo2: string;
  weight?: string; // kg
  height?: string; // cm
  bmi?: string; // auto-calculated kg/m^2
  allergies: string;
}

export interface ClinicalNotes {
  comorbidities?: string;
  complaints: string;
  examinationFindings?: string;
  outsideInvestigations?: string;
  diagnoses: string[];
  plan: string;
}

export interface PrescriptionItem {
  id: string;
  drugName: string; // Brand Name
  genericName?: string; // Generic Name (shown in brackets below Brand Name on printout)
  doseValue?: string; // e.g. 500, 40, 10
  doseUnit?: string; // mg, ml, mcg, drops, etc.
  dosage: string; // Frequency (OD, BD, 1-0-1, SOS, etc.)
  days: string; // Duration number (e.g. 5, 1, 2)
  durationUnit?: string; // days, week, month
  quantity: string;
  remarks: string;
}

export interface DrugCatalogEntry {
  brandName: string;
  genericName: string;
  defaultDoseValue?: string;
  defaultDoseUnit?: string;
}

export interface Prescription {
  items: PrescriptionItem[];
  reviewDate: string; // YYYY-MM-DD
  reviewInvestigations: string;
}

export type VisitStatus = 'waiting' | 'vitals_done' | 'completed';

export interface Visit {
  id: string;
  patientId: string;
  visitDate: string; // YYYY-MM-DD
  appointmentTime?: string; // HH:mm (optional)
  isReview?: boolean;
  createdAt: string;
  doctorName: string;
  status: VisitStatus;
  vitals: Vitals;
  clinicalNotes: ClinicalNotes;
  prescription: Prescription;
}

export interface AppointmentItem {
  visit: Visit;
  patient: Patient;
}

export type TodayAppointment = AppointmentItem;

export interface ReviewDueItem {
  patient: Patient;
  sourceVisit: Visit;
  activeVisit?: Visit;
  reviewDate: string; // YYYY-MM-DD
  reviewInvestigations: string;
}

export type ReportCategory =
  | 'MRI'
  | 'CT / X-Ray'
  | 'Ultrasound'
  | 'Lab Report'
  | 'ECG'
  | 'Other';

export interface PatientReport {
  id: string;
  patientId: string;
  title: string;
  category: ReportCategory;
  reportDate: string; // YYYY-MM-DD
  fileName: string;
  mimeType: string;
  fileSize: number;
  notes: string;
  uploadedBy: string;
  uploadedAt: string;
}
