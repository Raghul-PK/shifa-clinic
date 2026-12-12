import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  Lock,
  Mail,
  MessageCircle,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { generateId } from '../services/storage';
import type {
  DrugCatalogEntry,
  Patient,
  Prescription,
  PrescriptionItem,
  Visit,
} from '../types/clinic';
import { buildEmailUrl, buildWhatsAppUrl } from '../utils/sharePrescription';
import { PrescriptionPrint } from './PrescriptionPrint';

interface PrescriptionTabProps {
  patient: Patient;
  visit: Visit;
  previousPrescription: Prescription | null;
  drugCatalog: DrugCatalogEntry[];
  doctorQualification?: string;
  doctorSpecialization?: string;
  readOnly?: boolean;
  onAddDrugToCatalog: (
    brandName: string,
    genericName?: string,
    defaultDoseValue?: string,
    defaultDoseUnit?: string
  ) => Promise<void>;
  onSave: (prescription: Prescription) => Promise<void>;
}

const DOSE_UNITS = ['mg', 'ml', 'mcg', 'drops'];

const FREQUENCY_OPTIONS = [
  'OD',
  'BD',
  'TID',
  'Q4H',
  'Q6H',
  'Q8H',
  '1-0-0',
  '1-0-1',
  '0-1-0',
  '1-1-1',
  '1-1-0',
  'SOS',
  '1-1-1-1',
  '½-0-0',
  '½-½-0',
  '½-0-½',
  '1D/wk',
  '2D/wk',
  '3D/wk',
  'Alt.day',
  '1D/month',
];

const DURATION_UNITS = ['week', 'days', 'month'];

function createEmptyRow(): PrescriptionItem {
  return {
    id: generateId('rx'),
    drugName: '',
    genericName: '',
    doseValue: '',
    doseUnit: 'mg',
    dosage: '1-0-1',
    days: '5',
    durationUnit: 'days',
    quantity: '10',
    remarks: 'After food',
  };
}

function parseFreqPerDay(freq: string): number | null {
  const f = freq.trim();
  if (f === 'OD') return 1;
  if (f === 'BD') return 2;
  if (f === 'TID') return 3;
  if (f === 'Q8H') return 3;
  if (f === 'Q6H') return 4;
  if (f === 'Q4H') return 6;
  if (f === 'Alt.day' || f === 'Alt. day') return 0.5;
  if (f === '1D/wk') return 1 / 7;
  if (f === '2D/wk') return 2 / 7;
  if (f === '3D/wk') return 3 / 7;
  if (f === '1D/month') return 1 / 30;
  if (f.toUpperCase() === 'SOS') return null;

  const normalized = f.replace(/½/g, '0.5');
  const parts = normalized.split('-').map((p) => parseFloat(p));
  if (parts.length >= 2 && parts.every((n) => !Number.isNaN(n))) {
    const sum = parts.reduce((acc, n) => acc + n, 0);
    return sum > 0 ? sum : null;
  }
  return null;
}

function estimateQuantity(
  frequency: string,
  durationNum: string,
  durationUnit = 'days'
): string | null {
  const num = parseFloat(durationNum);
  if (Number.isNaN(num) || num <= 0) return null;
  const perDay = parseFreqPerDay(frequency);
  if (perDay === null) return null;

  let totalDays = num;
  if (durationUnit === 'week') totalDays = num * 7;
  if (durationUnit === 'month') totalDays = num * 30;

  return String(Math.max(1, Math.ceil(perDay * totalDays)));
}

export function PrescriptionTab({
  patient,
  visit,
  previousPrescription,
  drugCatalog,
  doctorQualification,
  doctorSpecialization,
  readOnly = false,
  onAddDrugToCatalog,
  onSave,
}: PrescriptionTabProps) {
  const [prescription, setPrescription] = useState<Prescription>(() => ({
    ...visit.prescription,
    items:
      visit.prescription.items.length > 0
        ? visit.prescription.items
        : readOnly
          ? []
          : [createEmptyRow()],
  }));
  const [activeDrugRowId, setActiveDrugRowId] = useState<string | null>(null);
  const [includeNotesInHandout, setIncludeNotesInHandout] = useState(false);
  const includeClinicalNotes = !readOnly && includeNotesInHandout;
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setPrescription({
      ...visit.prescription,
      items:
        visit.prescription.items.length > 0
          ? visit.prescription.items
          : readOnly
            ? []
            : [createEmptyRow()],
    });
  }, [visit.id, visit.prescription, readOnly]);

  function updateRow(
    id: string,
    field: keyof PrescriptionItem,
    value: string
  ) {
    setPrescription((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== id) return row;
        const nextRow = { ...row, [field]: value };
        if (field === 'dosage' || field === 'days' || field === 'durationUnit') {
          const est = estimateQuantity(
            nextRow.dosage,
            nextRow.days,
            nextRow.durationUnit || 'days'
          );
          if (est !== null) nextRow.quantity = est;
        }
        return nextRow;
      }),
    }));
  }

  function applyDrugSuggestion(rowId: string, entry: DrugCatalogEntry) {
    setPrescription((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.id !== rowId) return row;
        return {
          ...row,
          drugName: entry.brandName,
          genericName: entry.genericName || row.genericName || '',
          doseValue: entry.defaultDoseValue || row.doseValue || '',
          doseUnit: entry.defaultDoseUnit || row.doseUnit || 'mg',
        };
      }),
    }));
    setActiveDrugRowId(null);
  }

  function addRow() {
    setPrescription((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyRow()],
    }));
  }

  function removeRow(id: string) {
    setPrescription((prev) => {
      const remaining = prev.items.filter((row) => row.id !== id);
      return {
        ...prev,
        items: remaining.length > 0 ? remaining : [createEmptyRow()],
      };
    });
  }

  function handleRepeatPrevious() {
    if (!previousPrescription || previousPrescription.items.length === 0) return;
    const copied = previousPrescription.items.map((item) => ({
      ...item,
      id: generateId('rx'),
    }));
    setPrescription((prev) => ({
      ...prev,
      items: copied,
    }));
  }

  function getCleanedPrescription(): Prescription {
    return {
      ...prescription,
      items: prescription.items.filter((i) => i.drugName.trim().length > 0),
    };
  }

  async function persistPrescription(): Promise<Prescription> {
    setSaving(true);
    try {
      const cleaned = getCleanedPrescription();
      for (const item of cleaned.items) {
        await onAddDrugToCatalog(
          item.drugName,
          item.genericName,
          item.doseValue,
          item.doseUnit
        );
      }
      await onSave(cleaned);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      return cleaned;
    } finally {
      setSaving(false);
    }
  }

  async function handlePrint() {
    if (!readOnly) await persistPrescription();
    setTimeout(() => window.print(), 80);
  }

  async function handleWhatsApp() {
    const cleaned = readOnly ? getCleanedPrescription() : await persistPrescription();
    const url = buildWhatsAppUrl(
      patient,
      { ...visit, prescription: cleaned },
      { includeClinicalNotes }
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleEmail() {
    const cleaned = readOnly ? getCleanedPrescription() : await persistPrescription();
    const url = buildEmailUrl(
      patient,
      { ...visit, prescription: cleaned },
      { includeClinicalNotes }
    );
    window.location.href = url;
  }

  const previewVisit: Visit = {
    ...visit,
    prescription: getCleanedPrescription(),
  };

  return (
    <div className="tab-panel">
      <div className="card no-print">
        <div className="card-header">
          <div>
            <h2>Prescription (℞)</h2>
            <p className="muted">
              {readOnly
                ? 'View-only mode for Front Desk. You can still preview, print, or share the handout.'
                : 'Type 2+ letters in Brand Name for suggestions (auto-fills Generic Name & Dose).'}
            </p>
          </div>
          <div className="header-actions">
            {readOnly ? (
              <span className="readonly-pill">
                <Lock size={13} /> Read Only
              </span>
            ) : (
              <>
                {savedNotice && (
                  <span className="save-toast">
                    <CheckCircle2 size={15} /> Prescription saved
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  disabled={!previousPrescription || previousPrescription.items.length === 0}
                  onClick={handleRepeatPrevious}
                  title={
                    previousPrescription && previousPrescription.items.length > 0
                      ? 'Copy medicines from patient’s last visit'
                      : 'No previous prescription available for this patient'
                  }
                >
                  <RotateCcw size={15} />
                  <span>Repeat Previous Prescription</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Prescription Table (7 columns per clinic spec) */}
        <div className="rx-table-wrap">
          <table className="rx-table rx-table-detailed">
            <thead>
              <tr>
                <th style={{ width: '19%' }}>Brand Name</th>
                <th style={{ width: '16%' }}>Generic Name</th>
                <th style={{ width: '15%' }}>Dose</th>
                <th style={{ width: '13%' }}>Frequency</th>
                <th style={{ width: '14%' }}>Duration</th>
                <th style={{ width: '7%' }}>Qty</th>
                <th style={{ width: readOnly ? '16%' : '12%' }}>Remarks</th>
                {!readOnly && <th style={{ width: '4%' }} aria-label="Remove" />}
              </tr>
            </thead>
            <tbody>
              {prescription.items.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? 7 : 8} className="empty-state">
                    No medicines prescribed yet.
                  </td>
                </tr>
              ) : (
                prescription.items.map((row) => {
                  const query = row.drugName.trim().toLowerCase();
                  const showSuggestions =
                    !readOnly && activeDrugRowId === row.id && query.length >= 2;
                  const matches = showSuggestions
                    ? drugCatalog
                        .filter(
                          (d) =>
                            d.brandName.toLowerCase().includes(query) ||
                            d.genericName.toLowerCase().includes(query)
                        )
                        .slice(0, 8)
                    : [];

                  return (
                    <tr key={row.id}>
                      {/* Brand Name */}
                      <td className="drug-cell">
                        <div className="autocomplete-wrap">
                          <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Brand (2+ letters)..."
                            value={row.drugName}
                            onFocus={() => setActiveDrugRowId(row.id)}
                            onBlur={() =>
                              setTimeout(() => {
                                setActiveDrugRowId((curr) =>
                                  curr === row.id ? null : curr
                                );
                              }, 150)
                            }
                            onChange={(e) =>
                              updateRow(row.id, 'drugName', e.target.value)
                            }
                          />
                          {showSuggestions && matches.length > 0 && (
                            <div className="dropdown-menu drug-dropdown">
                              {matches.map((entry) => (
                                <button
                                  key={entry.brandName}
                                  type="button"
                                  className="dropdown-item drug-suggestion-item"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    applyDrugSuggestion(row.id, entry);
                                  }}
                                >
                                  <strong>{entry.brandName}</strong>
                                  {entry.genericName && (
                                    <span className="muted small-text">
                                      ({entry.genericName})
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Generic Name */}
                      <td>
                        <input
                          type="text"
                          disabled={readOnly}
                          placeholder="Generic name"
                          value={row.genericName ?? ''}
                          onChange={(e) =>
                            updateRow(row.id, 'genericName', e.target.value)
                          }
                        />
                      </td>

                      {/* Dose (Value + Unit) */}
                      <td>
                        <div className="split-input">
                          <input
                            type="text"
                            disabled={readOnly}
                            placeholder="500"
                            className="tabular split-val"
                            value={row.doseValue ?? ''}
                            onChange={(e) =>
                              updateRow(row.id, 'doseValue', e.target.value)
                            }
                          />
                          <select
                            aria-label="Dose unit"
                            disabled={readOnly}
                            className="split-unit"
                            value={
                              DOSE_UNITS.includes(row.doseUnit || '')
                                ? row.doseUnit
                                : 'mg'
                            }
                            onChange={(e) =>
                              updateRow(row.id, 'doseUnit', e.target.value)
                            }
                          >
                            {DOSE_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* Frequency */}
                      <td>
                        <select
                          aria-label="Frequency"
                          disabled={readOnly}
                          className="tabular"
                          value={
                            FREQUENCY_OPTIONS.includes(row.dosage)
                              ? row.dosage
                              : 'OD'
                          }
                          onChange={(e) =>
                            updateRow(row.id, 'dosage', e.target.value)
                          }
                        >
                          {FREQUENCY_OPTIONS.map((freq) => (
                            <option key={freq} value={freq}>
                              {freq}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Duration (Number + Unit) */}
                      <td>
                        <div className="split-input">
                          <input
                            type="number"
                            min="1"
                            disabled={readOnly}
                            placeholder="5"
                            className="tabular split-val"
                            value={row.days}
                            onChange={(e) =>
                              updateRow(row.id, 'days', e.target.value)
                            }
                          />
                          <select
                            aria-label="Duration unit"
                            disabled={readOnly}
                            className="split-unit"
                            value={row.durationUnit || 'days'}
                            onChange={(e) =>
                              updateRow(row.id, 'durationUnit', e.target.value)
                            }
                          >
                            {DURATION_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* Quantity */}
                      <td>
                        <input
                          type="text"
                          disabled={readOnly}
                          placeholder="10"
                          className="tabular"
                          value={row.quantity}
                          onChange={(e) =>
                            updateRow(row.id, 'quantity', e.target.value)
                          }
                        />
                      </td>

                      {/* Remarks */}
                      <td>
                        <input
                          type="text"
                          disabled={readOnly}
                          placeholder="After food"
                          value={row.remarks}
                          onChange={(e) =>
                            updateRow(row.id, 'remarks', e.target.value)
                          }
                        />
                      </td>

                      {!readOnly && (
                        <td className="action-cell">
                          <button
                            type="button"
                            className="icon-btn danger"
                            onClick={() => removeRow(row.id)}
                            title="Remove drug"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!readOnly && (
          <div className="add-row-bar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={addRow}>
              <Plus size={15} />
              <span>Add Medicine</span>
            </button>
          </div>
        )}

        {/* Review Date & Investigations */}
        <div className="followup-grid">
          <div className="form-field">
            <label htmlFor="rx-review-date">
              <span>
                <Calendar size={15} className="icon-teal inline-icon" /> Review Date
              </span>
            </label>
            <input
              id="rx-review-date"
              type="date"
              disabled={readOnly}
              value={prescription.reviewDate}
              onChange={(e) =>
                setPrescription((prev) => ({
                  ...prev,
                  reviewDate: e.target.value,
                }))
              }
            />
          </div>

          <div className="form-field">
            <label htmlFor="rx-investigations">
              Investigations to do at Review
            </label>
            <textarea
              id="rx-investigations"
              rows={2}
              disabled={readOnly}
              placeholder={
                readOnly
                  ? 'None'
                  : 'e.g. FBS, PPBS, HbA1c, CBC, Lipid Profile...'
              }
              value={prescription.reviewInvestigations}
              onChange={(e) =>
                setPrescription((prev) => ({
                  ...prev,
                  reviewInvestigations: e.target.value,
                }))
              }
            />
          </div>
        </div>

        {!readOnly && (
          <div className="print-options-bar">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={includeClinicalNotes}
                onChange={(e) => setIncludeNotesInHandout(e.target.checked)}
              />
              <span>
                <strong>Include Clinical Notes &amp; Vitals in Printout / Handout</strong>{' '}
                <span className="muted small-text">
                  (Optional — off by default; enable only when patient requests full details)
                </span>
              </span>
            </label>
          </div>
        )}

        {/* Save & Patient Handout Actions */}
        <div className="share-bar">
          <div className="share-bar-left">
            {!readOnly && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => void persistPrescription()}
              >
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save Prescription'}</span>
              </button>
            )}
            <span className="share-privacy-note">
              {includeClinicalNotes
                ? 'Handout will include Clinical Notes, Vitals, Prescription & Review.'
                : 'Handout includes only Prescription, Review Date & Investigations.'}
            </span>
          </div>

          <div className="share-bar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye size={15} />
              <span>Preview</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handlePrint()}
            >
              <Printer size={15} />
              <span>Print</span>
            </button>
            <button
              type="button"
              className="btn btn-whatsapp btn-sm"
              onClick={() => void handleWhatsApp()}
            >
              <MessageCircle size={15} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleEmail()}
            >
              <Mail size={15} />
              <span>Email</span>
            </button>
          </div>
        </div>
      </div>

      {/* Print-only prescription sheet */}
      <div className="print-only">
        <PrescriptionPrint
          patient={patient}
          visit={previewVisit}
          doctorQualification={doctorQualification}
          doctorSpecialization={doctorSpecialization}
          includeClinicalNotes={includeClinicalNotes}
        />
      </div>

      {/* Handout Preview Modal */}
      {previewOpen && (
        <div className="modal-backdrop no-print" onClick={() => setPreviewOpen(false)}>
          <div
            className="modal-card modal-wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Patient Handout Preview</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPreviewOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body preview-scroll">
              <PrescriptionPrint
                patient={patient}
                visit={previewVisit}
                doctorQualification={doctorQualification}
                doctorSpecialization={doctorSpecialization}
                includeClinicalNotes={includeClinicalNotes}
              />
            </div>
            <div className="modal-footer preview-modal-footer">
              {!readOnly && (
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={includeClinicalNotes}
                    onChange={(e) => setIncludeNotesInHandout(e.target.checked)}
                  />
                  <span>Include Clinical Notes &amp; Vitals</span>
                </label>
              )}
              <div className="header-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setPreviewOpen(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setPreviewOpen(false);
                    void handlePrint();
                  }}
                >
                  <Printer size={16} />
                  <span>Print Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
