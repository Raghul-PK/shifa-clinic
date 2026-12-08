import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  FileText,
  FolderOpen,
  MapPin,
  Phone,
  Pill,
} from 'lucide-react';
import { ClinicalNotesTab } from '../components/ClinicalNotesTab';
import { PrescriptionTab } from '../components/PrescriptionTab';
import { PreviousVisitsSection } from '../components/PreviousVisitsSection';
import { ReportsFolder } from '../components/ReportsFolder';
import { VitalsTab } from '../components/VitalsTab';
import { listDoctors } from '../services/authService';
import {
  addDiagnosisToCatalog,
  addDrugToCatalog,
  listDiagnoses,
  listDrugCatalog,
} from '../services/catalogService';
import { getPatientById } from '../services/patientService';
import { listPatientReports } from '../services/reportService';
import {
  getPreviousVisits,
  getVisitById,
  saveClinicalNotes,
  savePrescription,
  saveVitals,
} from '../services/visitService';
import type {
  ClinicalNotes,
  DrugCatalogEntry,
  Patient,
  Prescription,
  User,
  Visit,
  Vitals,
} from '../types/clinic';

type VisitTab = 'vitals' | 'notes' | 'prescription' | 'reports';

interface PatientVisitPageProps {
  visitId: string;
  currentUser: User;
  onBack: () => void;
}

export function PatientVisitPage({
  visitId,
  currentUser,
  onBack,
}: PatientVisitPageProps) {
  const [activeTab, setActiveTab] = useState<VisitTab>('vitals');
  const [visit, setVisit] = useState<Visit | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [previousVisits, setPreviousVisits] = useState<Visit[]>([]);
  const [diagnosesCatalog, setDiagnosesCatalog] = useState<string[]>([]);
  const [drugCatalog, setDrugCatalog] = useState<DrugCatalogEntry[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [reportsCount, setReportsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setActiveTab('vitals'); // Always open on Vitals tab when clicking a patient
      try {
        const v = await getVisitById(visitId);
        if (!v || !active) return;
        const [p, prev, diags, drugs, reps, docList] = await Promise.all([
          getPatientById(v.patientId),
          getPreviousVisits(v.patientId, v.id),
          listDiagnoses(),
          listDrugCatalog(),
          listPatientReports(v.patientId),
          listDoctors(),
        ]);
        if (!active) return;
        setVisit(v);
        setPatient(p);
        setPreviousVisits(prev);
        setDiagnosesCatalog(diags);
        setDrugCatalog(drugs);
        setReportsCount(reps.length);
        setDoctors(docList);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [visitId]);

  async function handleSaveVitals(vitals: Vitals) {
    if (!visit) return;
    const updated = await saveVitals(visit.id, vitals);
    setVisit(updated);
  }

  async function handleSaveNotes(notes: ClinicalNotes) {
    if (!visit) return;
    const doctorName =
      currentUser.role === 'doctor' ? currentUser.displayName : visit.doctorName;
    const updated = await saveClinicalNotes(visit.id, notes, doctorName);
    setVisit(updated);
  }

  async function handleSavePrescription(prescription: Prescription) {
    if (!visit) return;
    const doctorName =
      currentUser.role === 'doctor' ? currentUser.displayName : visit.doctorName;
    const updated = await savePrescription(visit.id, prescription, doctorName);
    setVisit(updated);
  }

  async function handleAddDiagnosis(diag: string) {
    const next = await addDiagnosisToCatalog(diag);
    setDiagnosesCatalog(next);
  }

  async function handleAddDrug(
    brandName: string,
    genericName?: string,
    defaultDoseValue?: string,
    defaultDoseUnit?: string
  ) {
    const next = await addDrugToCatalog(
      brandName,
      genericName,
      defaultDoseValue,
      defaultDoseUnit
    );
    setDrugCatalog(next);
  }

  if (loading) {
    return (
      <main className="page-container">
        <div className="card empty-state">Loading patient visit...</div>
      </main>
    );
  }

  if (!visit || !patient) {
    return (
      <main className="page-container">
        <div className="card empty-state">
          <p>Visit not found.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onBack}>
            Back to Today&apos;s Appointments
          </button>
        </div>
      </main>
    );
  }

  const hasVitals = Boolean(
    visit.vitals.bp ||
      visit.vitals.pulse ||
      visit.vitals.temperature ||
      visit.vitals.spo2
  );
  const hasNotes = Boolean(
    visit.clinicalNotes.complaints.trim() ||
      visit.clinicalNotes.diagnoses.length > 0 ||
      visit.clinicalNotes.plan.trim()
  );
  const hasRx = visit.prescription.items.length > 0;

  const hasAllergyWarning =
    Boolean(visit.vitals.allergies.trim()) &&
    visit.vitals.allergies.trim().toLowerCase() !== 'none' &&
    visit.vitals.allergies.trim().toLowerCase() !== 'none known';

  const latestPreviousRx =
    previousVisits.find((pv) => pv.prescription.items.length > 0)?.prescription ??
    null;

  const isClinicalReadOnly = currentUser.role === 'frontdesk';
  const assignedDoctor = doctors.find((d) => d.displayName === visit.doctorName);

  return (
    <main className="page-container">
      {/* Back link */}
      <div className="visit-nav-row no-print">
        <button type="button" className="back-link-btn" onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Today&apos;s Appointments</span>
        </button>
      </div>

      {/* Sticky Patient Summary Banner */}
      <section className="patient-banner no-print">
        <div className="patient-banner-left">
          <div className="patient-avatar-lg">
            {patient.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="patient-banner-title">
              <h1>{patient.name}</h1>
              <span className="op-pill tabular">{patient.opNumber}</span>
            </div>
            <div className="patient-banner-meta">
              <span>
                {patient.age} yrs · {patient.sex}
              </span>
              {patient.phone && (
                <span>
                  <Phone size={13} className="inline-icon" /> {patient.phone}
                </span>
              )}
              {patient.address && (
                <span>
                  <MapPin size={13} className="inline-icon" /> {patient.address}
                </span>
              )}
            </div>
          </div>
        </div>

        {hasAllergyWarning && (
          <div className="allergy-banner-pill" title="Recorded Allergies">
            <AlertTriangle size={15} />
            <span>
              <strong>Allergy:</strong> {visit.vitals.allergies}
            </span>
          </div>
        )}
      </section>

      {/* Visit Section Tabs */}
      <nav className="visit-tabs no-print" aria-label="Visit Sections">
        <button
          type="button"
          className={`visit-tab ${activeTab === 'vitals' ? 'active' : ''}`}
          onClick={() => setActiveTab('vitals')}
        >
          <Activity size={16} />
          <span>Vitals</span>
          {hasVitals && (
            <span className="tab-done-dot" title="Vitals recorded">
              <Check size={12} />
            </span>
          )}
        </button>

        <button
          type="button"
          className={`visit-tab ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => setActiveTab('notes')}
        >
          <FileText size={16} />
          <span>Clinical Notes</span>
          {hasNotes && (
            <span className="tab-done-dot" title="Clinical notes saved">
              <Check size={12} />
            </span>
          )}
        </button>

        <button
          type="button"
          className={`visit-tab ${activeTab === 'prescription' ? 'active' : ''}`}
          onClick={() => setActiveTab('prescription')}
        >
          <Pill size={16} />
          <span>Prescription</span>
          {hasRx && (
            <span className="tab-done-dot" title="Prescription saved">
              <Check size={12} />
            </span>
          )}
        </button>

        <button
          type="button"
          className={`visit-tab ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <FolderOpen size={16} />
          <span>Reports &amp; Scans</span>
          {reportsCount > 0 && (
            <span className="segment-count tabular">{reportsCount}</span>
          )}
        </button>
      </nav>

      {/* Active Tab Content */}
      {activeTab === 'vitals' && (
        <VitalsTab
          initialVitals={visit.vitals}
          onSave={handleSaveVitals}
          onNextTab={() => setActiveTab('notes')}
        />
      )}

      {activeTab === 'notes' && (
        <ClinicalNotesTab
          initialNotes={visit.clinicalNotes}
          savedDiagnosesCatalog={diagnosesCatalog}
          readOnly={isClinicalReadOnly}
          onAddDiagnosisToCatalog={handleAddDiagnosis}
          onSave={handleSaveNotes}
          onNextTab={() => setActiveTab('prescription')}
        />
      )}

      {activeTab === 'prescription' && (
        <PrescriptionTab
          patient={patient}
          visit={visit}
          previousPrescription={latestPreviousRx}
          drugCatalog={drugCatalog}
          doctorQualification={assignedDoctor?.qualification}
          doctorSpecialization={assignedDoctor?.specialization}
          readOnly={isClinicalReadOnly}
          onAddDrugToCatalog={handleAddDrug}
          onSave={handleSavePrescription}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsFolder
          patientId={patient.id}
          uploadedBy={currentUser.displayName}
          onCountChange={setReportsCount}
        />
      )}

      {/* Always visible beneath Vitals, Clinical Notes, and Prescription */}
      <PreviousVisitsSection previousVisits={previousVisits} />
    </main>
  );
}
