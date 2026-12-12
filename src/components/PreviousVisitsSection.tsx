import { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  History,
} from 'lucide-react';
import type { Visit } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';

interface PreviousVisitsSectionProps {
  previousVisits: Visit[];
  showClinicalNotes: boolean;
}

export function PreviousVisitsSection({
  previousVisits,
  showClinicalNotes,
}: PreviousVisitsSectionProps) {
  // Expand only the most recent previous visit by default; older ones stay compact
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    previousVisits.length > 0 ? new Set([previousVisits[0].id]) : new Set()
  );

  useEffect(() => {
    setExpandedIds(
      previousVisits.length > 0 ? new Set([previousVisits[0].id]) : new Set()
    );
  }, [previousVisits]);

  function toggleVisit(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const allExpanded =
    previousVisits.length > 0 && expandedIds.size === previousVisits.length;

  function toggleAll() {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(previousVisits.map((v) => v.id)));
    }
  }

  return (
    <section className="card history-section no-print">
      <div className="card-header">
        <div className="section-title-row">
          <History size={18} className="icon-teal" />
          <div>
            <h2>Previous Visits ({previousVisits.length})</h2>
            <p className="muted">
              {showClinicalNotes
                ? 'Click any past visit to expand or collapse vitals, notes, and prescriptions.'
                : 'Click any past visit to expand or collapse vitals and prescriptions.'}
            </p>
          </div>
        </div>

        {previousVisits.length > 1 && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleAll}
          >
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </button>
        )}
      </div>

      {previousVisits.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={28} className="muted" />
          <p>No previous visits recorded for this patient yet.</p>
        </div>
      ) : (
        <div className="history-list">
          {previousVisits.map((pv) => {
            const isOpen = expandedIds.has(pv.id);
            const medCount = pv.prescription.items.length;
            const diagSummary = showClinicalNotes
              ? pv.clinicalNotes.diagnoses.join(', ') ||
                pv.clinicalNotes.complaints.trim().slice(0, 60)
              : '';

            return (
              <article
                key={pv.id}
                className={`history-card ${isOpen ? 'expanded' : 'collapsed'}`}
              >
                <button
                  type="button"
                  className="history-toggle-btn"
                  aria-expanded={isOpen}
                  onClick={() => toggleVisit(pv.id)}
                >
                  <div className="history-toggle-left">
                    {isOpen ? (
                      <ChevronDown size={16} className="icon-teal" />
                    ) : (
                      <ChevronRight size={16} className="muted" />
                    )}
                    <span className="history-date">
                      <Calendar size={14} />
                      <strong>{formatDisplayDate(pv.visitDate)}</strong>
                    </span>
                    <span className="history-doctor">{pv.doctorName}</span>
                    {!isOpen && diagSummary && (
                      <span className="history-preview-text">
                        · {diagSummary}
                      </span>
                    )}
                  </div>

                  <div className="history-toggle-right">
                    {medCount > 0 && (
                      <span className="count-pill tabular">
                        {medCount} {medCount === 1 ? 'med' : 'meds'}
                      </span>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="history-expanded-content">
                    {(pv.vitals.bp ||
                      pv.vitals.pulse ||
                      pv.vitals.temperature ||
                      pv.vitals.spo2 ||
                      pv.vitals.weight ||
                      pv.vitals.height ||
                      pv.vitals.bmi) && (
                      <div className="history-vitals-strip">
                        {pv.vitals.bp && <span>BP: {pv.vitals.bp}</span>}
                        {pv.vitals.pulse && (
                          <span>Pulse: {pv.vitals.pulse} bpm</span>
                        )}
                        {pv.vitals.temperature && (
                          <span>Temp: {pv.vitals.temperature}°F</span>
                        )}
                        {pv.vitals.spo2 && <span>SpO2: {pv.vitals.spo2}%</span>}
                        {pv.vitals.weight && (
                          <span>Wt: {pv.vitals.weight} kg</span>
                        )}
                        {pv.vitals.height && (
                          <span>Ht: {pv.vitals.height} cm</span>
                        )}
                        {pv.vitals.bmi && <span>BMI: {pv.vitals.bmi}</span>}
                      </div>
                    )}

                    <div className="history-body">
                      {showClinicalNotes && (
                        <>
                          {pv.clinicalNotes.comorbidities && (
                            <div>
                              <span className="history-label">Comorbidities</span>
                              <p>{pv.clinicalNotes.comorbidities}</p>
                            </div>
                          )}

                          <div>
                            <span className="history-label">Complaints</span>
                            <p>{pv.clinicalNotes.complaints || '—'}</p>
                          </div>

                          {pv.clinicalNotes.examinationFindings && (
                            <div>
                              <span className="history-label">
                                Examination Findings
                              </span>
                              <p>{pv.clinicalNotes.examinationFindings}</p>
                            </div>
                          )}

                          {pv.clinicalNotes.outsideInvestigations && (
                            <div>
                              <span className="history-label">
                                Investigations (Done Outside)
                              </span>
                              <p>{pv.clinicalNotes.outsideInvestigations}</p>
                            </div>
                          )}

                          <div>
                            <span className="history-label">Diagnosis</span>
                            {pv.clinicalNotes.diagnoses.length > 0 ? (
                              <div className="chip-list compact">
                                {pv.clinicalNotes.diagnoses.map((d) => (
                                  <span key={d} className="chip chip-soft">
                                    {d}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p>—</p>
                            )}
                          </div>

                          <div>
                            <span className="history-label">Plan</span>
                            <p>{pv.clinicalNotes.plan || '—'}</p>
                          </div>
                        </>
                      )}

                      {medCount > 0 && (
                        <div>
                          <span className="history-label">
                            Prescribed Medicines
                          </span>
                          <ul className="history-rx-list">
                            {pv.prescription.items.map((item) => {
                              const doseText = item.doseValue
                                ? `${item.doseValue} ${item.doseUnit || 'mg'}`
                                : '';
                              const durationText = item.days
                                ? `${item.days} ${item.durationUnit || 'days'}`
                                : '';
                              return (
                                <li key={item.id}>
                                  <strong>{item.drugName}</strong>
                                  {item.genericName ? ` (${item.genericName})` : ''}
                                  {doseText ? ` · ${doseText}` : ''}
                                  {item.dosage ? ` — ${item.dosage}` : ''}
                                  {durationText ? ` × ${durationText}` : ''}
                                  {item.remarks ? ` (${item.remarks})` : ''}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
