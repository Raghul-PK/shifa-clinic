import { useEffect, useState } from 'react';
import { CalendarPlus, Search, UserPlus, X } from 'lucide-react';
import { getTodayDateStr } from '../data/seedData';
import { listDoctors } from '../services/authService';
import { listPatients } from '../services/patientService';
import { bookAppointment } from '../services/visitService';
import type { Patient, User, Visit } from '../types/clinic';

interface BookAppointmentModalProps {
  currentUser: User;
  preselectedPatient?: Patient | null;
  onClose: () => void;
  onBooked: (visit: Visit) => Promise<void>;
  onSwitchToRegister?: () => void;
}

export function BookAppointmentModal({
  currentUser,
  preselectedPatient = null,
  onClose,
  onBooked,
  onSwitchToRegister,
}: BookAppointmentModalProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(
    preselectedPatient
  );
  const [visitDate, setVisitDate] = useState(getTodayDateStr());
  const [appointmentTime, setAppointmentTime] = useState('');
  const [doctorName, setDoctorName] = useState(
    currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      const [patList, docList] = await Promise.all([
        listPatients(),
        listDoctors(),
      ]);
      if (!active) return;
      setPatients(patList);
      setDoctors(docList);
      if (currentUser.role !== 'doctor' && docList.length > 0) {
        setDoctorName(docList[0].displayName);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [currentUser.role]);

  const filteredPatients = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.opNumber.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q)
    );
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!selectedPatient) {
      setError('Please select a patient.');
      return;
    }
    if (!visitDate) {
      setError('Please choose an appointment date.');
      return;
    }
    setSubmitting(true);
    try {
      const visit = await bookAppointment({
        patientId: selectedPatient.id,
        visitDate,
        appointmentTime: appointmentTime || undefined,
        doctorName,
      });
      await onBooked(visit);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <CalendarPlus size={19} className="icon-teal" />
            <h3>Book Appointment</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body form-stack">
            {/* Patient Picker from Patients DB */}
            <div className="form-field">
              <label>
                <span>Select Patient *</span>
                {onSwitchToRegister && (
                  <button
                    type="button"
                    className="link-btn small-text"
                    onClick={onSwitchToRegister}
                  >
                    <UserPlus size={13} className="inline-icon" /> New Patient
                  </button>
                )}
              </label>

              {selectedPatient ? (
                <div className="selected-patient-box">
                  <div>
                    <strong>{selectedPatient.name}</strong>
                    <span className="op-pill inline-op">
                      {selectedPatient.opNumber}
                    </span>
                    <div className="muted small-text">
                      {selectedPatient.age} yrs · {selectedPatient.sex} ·{' '}
                      {selectedPatient.phone}
                    </div>
                  </div>
                  {!preselectedPatient && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedPatient(null)}
                    >
                      Change
                    </button>
                  )}
                </div>
              ) : (
                <div className="patient-picker-panel">
                  <div className="input-icon-wrap">
                    <Search size={15} className="field-icon" />
                    <input
                      type="text"
                      placeholder="Search by Name, OP Number, or Phone..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="patient-picker-list">
                    {filteredPatients.length > 0 ? (
                      filteredPatients.slice(0, 6).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="picker-row"
                          onClick={() => setSelectedPatient(p)}
                        >
                          <div>
                            <strong>{p.name}</strong>
                            <span className="op-pill inline-op">
                              {p.opNumber}
                            </span>
                          </div>
                          <span className="muted small-text">
                            {p.age}y/{p.sex.charAt(0)} · {p.phone}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="dropdown-empty">
                        No matching patient found.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Date & Time */}
            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="book-date">Appointment Date *</label>
                <input
                  id="book-date"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="book-time">Time (Optional)</label>
                <input
                  id="book-time"
                  type="time"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                />
              </div>
            </div>

            {/* Consulting Doctor */}
            <div className="form-field">
              <label htmlFor="book-doctor">Consulting Doctor</label>
              <select
                id="book-doctor"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.displayName}>
                    {doc.displayName}
                  </option>
                ))}
              </select>
            </div>

            {error && <div className="error-banner">{error}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
