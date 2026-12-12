import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  History,
  MapPin,
  Phone,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PreviousVisitsSection } from '../components/PreviousVisitsSection';
import { getTodayDateStr } from '../data/seedData';
import { listPatients } from '../services/patientService';
import {
  addPatientToTodayAppointments,
  getLastVisitDatesByPatient,
  getPatientIdsForDoctor,
  getPreviousVisits,
} from '../services/visitService';
import type { Patient, User, Visit } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';
import { BookAppointmentModal } from './BookAppointmentModal';
import { RegisterPatientModal } from './RegisterPatientModal';

interface PatientsPageProps {
  currentUser: User;
  onOpenVisit: (visitId: string) => void;
  onGoToAppointments: () => void;
}

export function PatientsPage({
  currentUser,
  onOpenVisit,
  onGoToAppointments,
}: PatientsPageProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [lastVisitMap, setLastVisitMap] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [bookingPatient, setBookingPatient] = useState<Patient | null>(null);
  const [historyPatient, setHistoryPatient] = useState<Patient | null>(null);
  const [historyVisits, setHistoryVisits] = useState<Visit[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  async function openPatientDrawer(patient: Patient) {
    setHistoryPatient(patient);
    setHistoryLoading(true);
    try {
      const visits = await getPreviousVisits(patient.id);
      setHistoryVisits(visits);
    } finally {
      setHistoryLoading(false);
    }
  }

  const isDoctor = currentUser.role === 'doctor';
  const isFrontDesk = currentUser.role === 'frontdesk';

  async function loadPatients() {
    setLoading(true);
    try {
      const [patList, visitDates, allowedIds] = await Promise.all([
        listPatients(),
        getLastVisitDatesByPatient(),
        isDoctor
          ? getPatientIdsForDoctor(currentUser.displayName)
          : Promise.resolve(null),
      ]);
      setPatients(
        allowedIds ? patList.filter((p) => allowedIds.has(p.id)) : patList
      );
      setLastVisitMap(visitDates);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPatients();
  }, [isDoctor, currentUser.displayName]);

  const filtered = patients.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.opNumber.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q)
    );
  });

  async function handleRegistered(patient: Patient, addToToday: boolean) {
    setShowRegisterModal(false);
    if (addToToday) {
      const doctorName =
        currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka';
      const visit = await addPatientToTodayAppointments(patient.id, doctorName);
      onOpenVisit(visit.id);
    } else {
      await loadPatients();
    }
  }

  async function handleBooked(visit: Visit) {
    setBookingPatient(null);
    await loadPatients();
    if (visit.visitDate === getTodayDateStr()) {
      onOpenVisit(visit.id);
    } else {
      onGoToAppointments();
    }
  }

  return (
    <main className="page-container">
      <div className="dashboard-top">
        <div>
          <h1 className="page-title">Patients</h1>
          <p className="muted">
            {isDoctor
              ? `Showing patients assigned to ${currentUser.displayName}.`
              : 'Search registered patients, view previous visits, or book an appointment.'}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowRegisterModal(true)}
        >
          <UserPlus size={17} />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Search Bar */}
      <section className="search-bar-card">
        <div className="input-icon-wrap">
          <Search size={17} className="field-icon" />
          <input
            type="text"
            placeholder="Filter patients by Name, OP Number, Phone, or Address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </section>

      {/* Patients Table */}
      <section className="card">
        <div className="card-header">
          <div className="section-title-row">
            <Users size={18} className="icon-teal" />
            <h2>Registered Patients</h2>
          </div>
          <span className="count-pill tabular">
            {filtered.length} of {patients.length}
          </span>
        </div>

        {loading ? (
          <div className="empty-state">Loading patients database...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <p>No patients match your search.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>OP No</th>
                  <th>Patient Name</th>
                  <th>Age / Sex</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Last Visit</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const lastDate = lastVisitMap[p.id];
                  return (
                    <tr key={p.id}>
                      <td>
                        <span className="op-pill tabular">{p.opNumber}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => void openPatientDrawer(p)}
                          title="View visit history"
                        >
                          {p.name}
                        </button>
                      </td>
                      <td className="tabular">
                        {p.age} yrs · {p.sex}
                      </td>
                      <td className="tabular">
                        <Phone size={13} className="inline-icon muted" />
                        {p.phone}
                      </td>
                      <td className="muted">
                        {p.address ? (
                          <>
                            <MapPin size={13} className="inline-icon" />
                            {p.address}
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="tabular">
                        {lastDate ? formatDisplayDate(lastDate) : 'No visits yet'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => void openPatientDrawer(p)}
                          >
                            <History size={14} />
                            <span>Visits</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() => setBookingPatient(p)}
                          >
                            <CalendarPlus size={14} />
                            <span>Book</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showRegisterModal && (
        <RegisterPatientModal
          onClose={() => setShowRegisterModal(false)}
          onRegistered={handleRegistered}
        />
      )}

      {bookingPatient && (
        <BookAppointmentModal
          currentUser={currentUser}
          preselectedPatient={bookingPatient}
          onClose={() => setBookingPatient(null)}
          onBooked={handleBooked}
        />
      )}

      {historyPatient && (
        <div
          className="modal-backdrop"
          onClick={() => setHistoryPatient(null)}
        >
          <div
            className="modal-card modal-wide"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <History size={19} className="icon-teal" />
                <div>
                  <h3>
                    {historyPatient.name}{' '}
                    <span className="op-pill inline-op tabular">
                      {historyPatient.opNumber}
                    </span>
                  </h3>
                  <p className="muted small-text">
                    {historyPatient.age} yrs · {historyPatient.sex} ·{' '}
                    {historyPatient.phone}
                    {historyPatient.address ? ` · ${historyPatient.address}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setHistoryPatient(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {historyLoading ? (
                <div className="empty-state">Loading visit history...</div>
              ) : (
                <PreviousVisitsSection
                  previousVisits={historyVisits}
                  showClinicalNotes={!isFrontDesk}
                />
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setHistoryPatient(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const p = historyPatient;
                  setHistoryPatient(null);
                  setBookingPatient(p);
                }}
              >
                <CalendarPlus size={16} />
                <span>Book Appointment</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
