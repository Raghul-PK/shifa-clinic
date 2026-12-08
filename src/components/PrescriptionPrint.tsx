import type { Patient, Visit } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';
import { ShifaLogo } from './ShifaLogo';

interface PrescriptionPrintProps {
  patient: Patient;
  visit: Visit;
  doctorQualification?: string;
  doctorSpecialization?: string;
  includeClinicalNotes?: boolean;
}

/**
 * Patient-facing prescription printout matching the official Shifa Clinic letterhead.
 * Includes ONLY Prescription, Review Date, and Investigations at Review by default.
 * Clinical Notes & Vitals are appended ONLY when includeClinicalNotes is explicitly enabled.
 */
export function PrescriptionPrint({
  patient,
  visit,
  doctorQualification,
  doctorSpecialization,
  includeClinicalNotes = false,
}: PrescriptionPrintProps) {
  const { items, reviewDate, reviewInvestigations } = visit.prescription;
  const v = visit.vitals;
  const n = visit.clinicalNotes;

  const vitalParts = [
    v.bp ? `BP: ${v.bp} mmHg` : '',
    v.pulse ? `Pulse: ${v.pulse} bpm` : '',
    v.temperature ? `Temp: ${v.temperature}°F` : '',
    v.spo2 ? `SpO2: ${v.spo2}%` : '',
    v.weight ? `Wt: ${v.weight} kg` : '',
    v.height ? `Ht: ${v.height} cm` : '',
    v.bmi ? `BMI: ${v.bmi}` : '',
  ].filter(Boolean);

  return (
    <div className="rx-sheet">
      {/* Official Shifa Clinic Letterhead Banner (matches physical prescription pad) */}
      <div className="rx-letterhead-box">
        <div className="rx-lh-left">
          <ShifaLogo height={56} className="rx-logo-svg" />
          <div className="rx-lh-clinic-info">
            <h1 className="rx-lh-clinic-name">Shifa Clinic</h1>
            <p className="rx-lh-clinic-addr">KARICODE, KOLLAM - 5</p>
          </div>
        </div>

        <div className="rx-lh-divider" />

        <div className="rx-lh-right">
          <div className="rx-lh-doctor-line">
            <strong className="rx-lh-doctor-name">
              {visit.doctorName.toUpperCase()}
            </strong>
            {doctorQualification && (
              <span className="rx-lh-doctor-qual"> {doctorQualification}</span>
            )}
          </div>
          <div className="rx-lh-doctor-role">
            {doctorSpecialization || 'Physician'}
          </div>
        </div>
      </div>

      {/* Patient Name & Date Line (matching physical pad layout) */}
      <div className="rx-pad-meta-row">
        <div className="rx-pad-name">
          <span className="rx-pad-label">Name :</span>{' '}
          <strong>{patient.name}</strong>
          <span className="rx-pad-sub">
            {' '}
            ({patient.opNumber} · {patient.age} yrs / {patient.sex})
          </span>
        </div>
        <div className="rx-pad-date">
          <span className="rx-pad-label">Date :</span>{' '}
          <strong>{formatDisplayDate(visit.visitDate)}</strong>
        </div>
      </div>

      {/* Optional Clinical Summary (only included if explicitly toggled on) */}
      {includeClinicalNotes && (
        <div className="rx-clinical-summary">
          <div className="rx-clinical-heading">Clinical Summary</div>
          {vitalParts.length > 0 && (
            <div className="rx-clinical-row">
              <strong>Vitals:</strong> {vitalParts.join(' · ')}
            </div>
          )}
          {n.comorbidities?.trim() && (
            <div className="rx-clinical-row">
              <strong>Comorbidities:</strong> {n.comorbidities.trim()}
            </div>
          )}
          {n.complaints.trim() && (
            <div className="rx-clinical-row">
              <strong>Chief Complaints:</strong> {n.complaints.trim()}
            </div>
          )}
          {n.examinationFindings?.trim() && (
            <div className="rx-clinical-row">
              <strong>Examination Findings:</strong>{' '}
              {n.examinationFindings.trim()}
            </div>
          )}
          {n.outsideInvestigations?.trim() && (
            <div className="rx-clinical-row">
              <strong>Investigations (Outside):</strong>{' '}
              {n.outsideInvestigations.trim()}
            </div>
          )}
          {n.diagnoses.length > 0 && (
            <div className="rx-clinical-row">
              <strong>Diagnosis:</strong> {n.diagnoses.join(', ')}
            </div>
          )}
          {n.plan.trim() && (
            <div className="rx-clinical-row">
              <strong>Plan:</strong> {n.plan.trim()}
            </div>
          )}
        </div>
      )}

      <div className="rx-symbol">℞</div>

      <table className="rx-print-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Medicine</th>
            <th>Dose</th>
            <th>Frequency</th>
            <th>Duration</th>
            <th>Qty</th>
            <th>Remarks</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td colSpan={7} className="rx-empty-cell">
                No medicines added.
              </td>
            </tr>
          ) : (
            items.map((item, idx) => {
              const doseText = item.doseValue
                ? `${item.doseValue} ${item.doseUnit || 'mg'}`
                : '—';
              const durationText = item.days
                ? `${item.days} ${item.durationUnit || 'days'}`
                : '—';
              return (
                <tr key={item.id}>
                  <td>{idx + 1}</td>
                  <td className="rx-drug-cell">
                    <div>{item.drugName}</div>
                    {item.genericName?.trim() && (
                      <div className="rx-generic-sub">
                        ({item.genericName.trim()})
                      </div>
                    )}
                  </td>
                  <td>{doseText}</td>
                  <td>{item.dosage || '—'}</td>
                  <td>{durationText}</td>
                  <td>{item.quantity || '—'}</td>
                  <td>{item.remarks || '—'}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      <div className="rx-followup-box">
        <div className="rx-followup-item">
          <span className="rx-meta-label">Review Date</span>
          <strong>
            {reviewDate ? formatDisplayDate(reviewDate) : 'As advised'}
          </strong>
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
          <small>Shifa Clinic, Karicode</small>
        </div>
      </div>

      <div className="rx-clinic-bottom-bar">
        <span>Near Ziyarathumoodu Jumma Masjid, Karicode, Kollam - 5</span>
        <span>
          <strong>For appointments:</strong> Ph: 9292334800
        </span>
      </div>
    </div>
  );
}
