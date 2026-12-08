import { Calendar, ClipboardList, History } from 'lucide-react';
import type { Visit } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';

interface PreviousVisitsSectionProps {
  previousVisits: Visit[];
}

export function PreviousVisitsSection({
  previousVisits,
}: PreviousVisitsSectionProps) {
  return (
    <section className="card history-section no-print">
      <div className="card-header">
        <div className="section-title-row">
          <History size={18} className="icon-teal" />
          <div>
            <h2>Previous Visits ({previousVisits.length})</h2>
            <p className="muted">
              Past vitals, clinical notes, and prescriptions for this patient.
            </p>
          </div>
        </div>
      </div>

      {previousVisits.length === 0 ? (
        <div className="empty-state">
          <ClipboardList size={28} className="muted" />
          <p>No previous visits recorded for this patient yet.</p>
        </div>
      ) : (
        <div className="history-list">
          {previousVisits.map((pv) => (
            <article key={pv.id} className="history-card">
              <div className="history-meta">
                <span className="history-date">
                  <Calendar size={14} />
                  <strong>{formatDisplayDate(pv.visitDate)}</strong>
                </span>
                <span className="history-doctor">{pv.doctorName}</span>
              </div>

              {(pv.vitals.bp ||
                pv.vitals.pulse ||
                pv.vitals.temperature ||
                pv.vitals.spo2) && (
                <div className="history-vitals-strip">
                  {pv.vitals.bp && <span>BP: {pv.vitals.bp}</span>}
                  {pv.vitals.pulse && <span>Pulse: {pv.vitals.pulse} bpm</span>}
                  {pv.vitals.temperature && (
                    <span>Temp: {pv.vitals.temperature}°F</span>
                  )}
                  {pv.vitals.spo2 && <span>SpO2: {pv.vitals.spo2}%</span>}
                </div>
              )}

              <div className="history-body">
                <div>
                  <span className="history-label">Complaints</span>
                  <p>{pv.clinicalNotes.complaints || '—'}</p>
                </div>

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

                {pv.prescription.items.length > 0 && (
                  <div>
                    <span className="history-label">Prescribed Medicines</span>
                    <ul className="history-rx-list">
                      {pv.prescription.items.map((item) => (
                        <li key={item.id}>
                          <strong>{item.drugName}</strong>
                          {item.dosage ? ` — ${item.dosage}` : ''}
                          {item.days ? ` × ${item.days} days` : ''}
                          {item.remarks ? ` (${item.remarks})` : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
