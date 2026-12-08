import type { Patient, Visit } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';

interface PrescriptionPrintProps {
  patient: Patient;
  visit: Visit;
}

/**
 * Patient-facing handout view.
 * Used both inside the Preview Modal and for @media print output.
 * Intentionally contains ONLY Prescription, Review Date, and Investigations at Review.
 */
export function PrescriptionPrint({ patient, visit }: PrescriptionPrintProps) {
  const { items, reviewDate, reviewInvestigations } = visit.prescription;

  return (
    <div className="rx-sheet">
      <div className="rx-sheet-header">
        <div>
          <h1 className="rx-clinic-title">SHIFA CLINIC</h1>
          <p className="rx-clinic-sub">Outpatient Prescription</p>
        </div>
        <div className="rx-header-meta">
          <div>
            <strong>Date:</strong> {formatDisplayDate(visit.visitDate)}
          </div>
          <div>
            <strong>OP No:</strong> {patient.opNumber}
          </div>
        </div>
      </div>

      <div className="rx-patient-strip">
        <div>
          <span className="rx-meta-label">Patient Name</span>
          <strong>{patient.name}</strong>
        </div>
        <div>
          <span className="rx-meta-label">Age / Sex</span>
          <strong>
            {patient.age} yrs / {patient.sex}
          </strong>
        </div>
        <div>
          <span className="rx-meta-label">Phone</span>
          <strong>{patient.phone || '—'}</strong>
        </div>
        <div>
          <span className="rx-meta-label">Consulting Doctor</span>
          <strong>{visit.doctorName}</strong>
        </div>
      </div>

      <div className="rx-symbol">℞</div>

      <table className="rx-print-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Drug Name</th>
            <th>Dosage</th>
            <th>Days</th>
            <th>Qty</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={6} className="rx-empty-cell">
                No medicines added.
              </td>
            </tr>
          ) : (
            items.map((item, idx) => (
              <tr key={item.id}>
                <td>{idx + 1}</td>
                <td className="rx-drug-cell">{item.drugName}</td>
                <td>{item.dosage || '—'}</td>
                <td>{item.days || '—'}</td>
                <td>{item.quantity || '—'}</td>
                <td>{item.remarks || '—'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="rx-followup-box">
        <div className="rx-followup-item">
          <span className="rx-meta-label">Review Date</span>
          <strong>{reviewDate ? formatDisplayDate(reviewDate) : 'As advised'}</strong>
        </div>
        <div className="rx-followup-item">
          <span className="rx-meta-label">Investigations to do at Review</span>
          <strong>{reviewInvestigations.trim() || 'None'}</strong>
        </div>
      </div>

      <div className="rx-sheet-footer">
        <div className="rx-sign-block">
          <div className="rx-sign-line" />
          <span>{visit.doctorName}</span>
          <small>SHIFA CLINIC</small>
        </div>
      </div>
    </div>
  );
}
