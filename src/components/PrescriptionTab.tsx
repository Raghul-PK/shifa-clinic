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
import type { Patient, Prescription, PrescriptionItem, Visit } from '../types/clinic';
import { buildEmailUrl, buildWhatsAppUrl } from '../utils/sharePrescription';
import { PrescriptionPrint } from './PrescriptionPrint';

interface PrescriptionTabProps {
  patient: Patient;
  visit: Visit;
  previousPrescription: Prescription | null;
  drugCatalog: string[];
  readOnly?: boolean;
  onAddDrugToCatalog: (drugName: string) => Promise<void>;
  onSave: (prescription: Prescription) => Promise<void>;
}

const DOSAGE_PRESETS = ['1-0-1', '1-0-0', '0-0-1', '1-1-1', '0-1-0', '1-1-1-1', 'SOS'];

function createEmptyRow(): PrescriptionItem {
  return {
    id: generateId('rx'),
    drugName: '',
    dosage: '1-0-1',
    days: '5',
    quantity: '10',
    remarks: 'After food',
  };
}

function estimateQuantity(dosage: string, days: string): string | null {
  const numDays = parseInt(days, 10);
  if (Number.isNaN(numDays) || numDays <= 0) return null;
  const parts = dosage.split('-').map((p) => parseFloat(p));
  if (parts.length >= 2 && parts.every((n) => !Number.isNaN(n))) {
    const perDay = parts.reduce((sum, n) => sum + n, 0);
    if (perDay > 0) {
      return String(Math.ceil(perDay * numDays));
    }
  }
  return null;
}

export function PrescriptionTab({
  patient,
  visit,
  previousPrescription,
  drugCatalog,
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
        if (field === 'dosage' || field === 'days') {
          const est = estimateQuantity(nextRow.dosage, nextRow.days);
          if (est !== null) nextRow.quantity = est;
        }
        return nextRow;
      }),
    }));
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
        await onAddDrugToCatalog(item.drugName);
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
    const url = buildWhatsAppUrl(patient, { ...visit, prescription: cleaned });
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function handleEmail() {
    const cleaned = readOnly ? getCleanedPrescription() : await persistPrescription();
    const url = buildEmailUrl(patient, { ...visit, prescription: cleaned });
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
                : 'Type 2+ letters in Drug Name for quick suggestions.'}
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

        {/* Prescription Table */}
        <div className="rx-table-wrap">
          <table className="rx-table">
            <thead>
              <tr>
                <th style={{ width: '32%' }}>Drug Name</th>
                <th style={{ width: '15%' }}>Dosage</th>
                <th style={{ width: '10%' }}>Days</th>
                <th style={{ width: '10%' }}>Quantity</th>
                <th style={{ width: readOnly ? '33%' : '27%' }}>Remarks</th>
                {!readOnly && <th style={{ width: '6%' }} aria-label="Remove" />}
              </tr>
            </thead>
            <tbody>
              {prescription.items.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? 5 : 6} className="empty-state">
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
                        .filter((d) => d.toLowerCase().includes(query))
                        .slice(0, 8)
                    : [];

                  return (
                    <tr key={row.id}>
                      <td className="drug-cell">
                        <div className="autocomplete-wrap">
                          <input
                            type="text"
                            disabled={readOnly}
                            placeholder="Type 2+ letters (e.g. Pa, Do, Am)..."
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
                              {matches.map((drug) => (
                                <button
                                  key={drug}
                                  type="button"
                                  className="dropdown-item"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    updateRow(row.id, 'drugName', drug);
                                    setActiveDrugRowId(null);
                                  }}
                                >
                                  {drug}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      <td>
                        <input
                          type="text"
                          list="dosage-presets"
                          disabled={readOnly}
                          placeholder="1-0-1"
                          className="tabular"
                          value={row.dosage}
                          onChange={(e) =>
                            updateRow(row.id, 'dosage', e.target.value)
                          }
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          min="1"
                          disabled={readOnly}
                          placeholder="5"
                          className="tabular"
                          value={row.days}
                          onChange={(e) =>
                            updateRow(row.id, 'days', e.target.value)
                          }
                        />
                      </td>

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

          <datalist id="dosage-presets">
            {DOSAGE_PRESETS.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>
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
              Patient handout includes <strong>only</strong> Prescription, Review Date &amp; Investigations.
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
        <PrescriptionPrint patient={patient} visit={previewVisit} />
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
              <PrescriptionPrint patient={patient} visit={previewVisit} />
            </div>
            <div className="modal-footer">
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
      )}
    </div>
  );
}
