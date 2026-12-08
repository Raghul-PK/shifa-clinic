import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Plus,
  Save,
  X,
} from 'lucide-react';
import type { ClinicalNotes } from '../types/clinic';

interface ClinicalNotesTabProps {
  initialNotes: ClinicalNotes;
  savedDiagnosesCatalog: string[];
  readOnly?: boolean;
  onAddDiagnosisToCatalog: (diagnosis: string) => Promise<void>;
  onSave: (notes: ClinicalNotes) => Promise<void>;
  onNextTab: () => void;
}

export function ClinicalNotesTab({
  initialNotes,
  savedDiagnosesCatalog,
  readOnly = false,
  onAddDiagnosisToCatalog,
  onSave,
  onNextTab,
}: ClinicalNotesTabProps) {
  const [notes, setNotes] = useState<ClinicalNotes>(initialNotes);
  const [diagInput, setDiagInput] = useState('');
  const [diagDropdownOpen, setDiagDropdownOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const diagContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        diagContainerRef.current &&
        !diagContainerRef.current.contains(e.target as Node)
      ) {
        setDiagDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredDiagnoses = savedDiagnosesCatalog.filter(
    (d) =>
      d.toLowerCase().includes(diagInput.trim().toLowerCase()) &&
      !notes.diagnoses.some((sel) => sel.toLowerCase() === d.toLowerCase())
  );

  const canCreateNewDiagnosis =
    diagInput.trim().length > 0 &&
    !savedDiagnosesCatalog.some(
      (d) => d.toLowerCase() === diagInput.trim().toLowerCase()
    );

  function addDiagnosis(diagnosis: string) {
    const clean = diagnosis.trim();
    if (!clean) return;
    if (!notes.diagnoses.some((d) => d.toLowerCase() === clean.toLowerCase())) {
      setNotes((prev) => ({ ...prev, diagnoses: [...prev.diagnoses, clean] }));
    }
    setDiagInput('');
    setDiagDropdownOpen(false);
  }

  async function handleAddNewDiagnosis() {
    const clean = diagInput.trim();
    if (!clean) return;
    await onAddDiagnosisToCatalog(clean);
    addDiagnosis(clean);
  }

  function removeDiagnosis(diagnosis: string) {
    setNotes((prev) => ({
      ...prev,
      diagnoses: prev.diagnoses.filter((d) => d !== diagnosis),
    }));
  }

  async function handleSave(goNext = false) {
    setSaving(true);
    try {
      await onSave(notes);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      if (goNext) onNextTab();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="tab-panel">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>Clinical Notes</h2>
            <p className="muted">
              {readOnly
                ? 'View-only mode for Front Desk. Only doctors can edit clinical notes.'
                : 'Record complaints, select or add diagnoses, and outline the treatment plan.'}
            </p>
          </div>
          {readOnly ? (
            <span className="readonly-pill">
              <Lock size={13} /> Read Only
            </span>
          ) : (
            savedNotice && (
              <span className="save-toast">
                <CheckCircle2 size={15} /> Notes saved
              </span>
            )
          )}
        </div>

        <div className="form-stack">
          {/* Comorbidities (before Chief Complaints) */}
          <div className="form-field">
            <label htmlFor="notes-comorbidities">Comorbidities</label>
            <textarea
              id="notes-comorbidities"
              rows={2}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'No comorbidities recorded.'
                  : 'e.g. Type 2 DM, Hypertension, Hypothyroidism, Bronchial Asthma, CAD...'
              }
              value={notes.comorbidities ?? ''}
              onChange={(e) =>
                setNotes({ ...notes, comorbidities: e.target.value })
              }
            />
          </div>

          {/* Chief Complaints */}
          <div className="form-field">
            <label htmlFor="notes-complaints">Chief Complaints &amp; History</label>
            <textarea
              id="notes-complaints"
              rows={3}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'No complaints recorded yet.'
                  : 'Type patient complaints, duration, symptoms...'
              }
              value={notes.complaints}
              onChange={(e) => setNotes({ ...notes, complaints: e.target.value })}
            />
          </div>

          {/* Examination Findings (below Chief Complaints) */}
          <div className="form-field">
            <label htmlFor="notes-exam">Examination Findings</label>
            <textarea
              id="notes-exam"
              rows={3}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'No examination findings recorded.'
                  : 'General & systemic examination findings (CVS, RS, P/A, CNS, local exam)...'
              }
              value={notes.examinationFindings ?? ''}
              onChange={(e) =>
                setNotes({ ...notes, examinationFindings: e.target.value })
              }
            />
          </div>

          {/* Investigations (Done Outside) */}
          <div className="form-field">
            <label htmlFor="notes-outside-inv">
              Investigations
              <span className="label-hint">
                Document investigations done outside
              </span>
            </label>
            <textarea
              id="notes-outside-inv"
              rows={2}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'No outside investigations documented.'
                  : 'e.g. CBC, HbA1c, Lipid Profile, ECG, X-Ray, USG results brought by patient...'
              }
              value={notes.outsideInvestigations ?? ''}
              onChange={(e) =>
                setNotes({ ...notes, outsideInvestigations: e.target.value })
              }
            />
          </div>

          {/* Diagnosis Picker & Saver */}
          <div className="form-field" ref={diagContainerRef}>
            <label htmlFor="notes-diagnosis">
              Diagnosis
              {!readOnly && (
                <span className="label-hint">
                  Click to pick a saved diagnosis or type a new one to save
                </span>
              )}
            </label>

            {notes.diagnoses.length > 0 ? (
              <div className="chip-list">
                {notes.diagnoses.map((diag) => (
                  <span key={diag} className="chip chip-teal">
                    {diag}
                    {!readOnly && (
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => removeDiagnosis(diag)}
                        aria-label={`Remove ${diag}`}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              readOnly && <p className="muted">No diagnosis recorded yet.</p>
            )}

            {!readOnly && (
              <div className="autocomplete-wrap">
                <div className="diagnosis-input-row">
                  <input
                    id="notes-diagnosis"
                    type="text"
                    placeholder="Click to browse saved diagnoses or type a new one..."
                    value={diagInput}
                    onFocus={() => setDiagDropdownOpen(true)}
                    onChange={(e) => {
                      setDiagInput(e.target.value);
                      setDiagDropdownOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (canCreateNewDiagnosis) {
                          void handleAddNewDiagnosis();
                        } else if (filteredDiagnoses.length > 0) {
                          addDiagnosis(filteredDiagnoses[0]);
                        }
                      }
                    }}
                  />
                  {diagInput.trim() && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => void handleAddNewDiagnosis()}
                    >
                      <Plus size={15} />
                      <span>Add &amp; Save</span>
                    </button>
                  )}
                </div>

                {diagDropdownOpen && (
                  <div className="dropdown-menu">
                    {canCreateNewDiagnosis && (
                      <button
                        type="button"
                        className="dropdown-item dropdown-item-new"
                        onClick={() => void handleAddNewDiagnosis()}
                      >
                        <Plus size={14} />
                        <span>
                          Save &amp; add <strong>&ldquo;{diagInput.trim()}&rdquo;</strong>
                        </span>
                      </button>
                    )}

                    {filteredDiagnoses.length > 0 ? (
                      filteredDiagnoses.map((diag) => (
                        <button
                          key={diag}
                          type="button"
                          className="dropdown-item"
                          onClick={() => addDiagnosis(diag)}
                        >
                          {diag}
                        </button>
                      ))
                    ) : (
                      !canCreateNewDiagnosis && (
                        <div className="dropdown-empty">No matching saved diagnoses</div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Plan */}
          <div className="form-field">
            <label htmlFor="notes-plan">Treatment Plan</label>
            <textarea
              id="notes-plan"
              rows={3}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'No treatment plan recorded yet.'
                  : 'Diet, lifestyle advice, clinical plan, follow-up notes...'
              }
              value={notes.plan}
              onChange={(e) => setNotes({ ...notes, plan: e.target.value })}
            />
          </div>
        </div>

        {!readOnly && (
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => handleSave(false)}
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Notes'}</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving}
              onClick={() => handleSave(true)}
            >
              <span>Save &amp; Go to Prescription</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
