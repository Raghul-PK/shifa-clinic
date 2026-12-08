import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { getTodayDateStr } from '../data/seedData';
import { listDoctors } from '../services/authService';
import { searchPatients } from '../services/patientService';
import {
  addPatientToTodayAppointments,
  bookAppointment,
  getDueReviews,
  getPatientIdsForDoctor,
  getTodayAppointments,
  getUpcomingAppointments,
  updateAppointmentDoctor,
  updateAppointmentTime,
} from '../services/visitService';
import type {
  AppointmentItem,
  Patient,
  ReviewDueItem,
  User,
  Visit,
} from '../types/clinic';
import {
  buildReminderWhatsAppUrl,
  formatDisplayDate,
  formatDisplayTime,
} from '../utils/sharePrescription';
import { BookAppointmentModal } from './BookAppointmentModal';
import { RegisterPatientModal } from './RegisterPatientModal';

interface DashboardPageProps {
  currentUser: User;
  onOpenVisit: (visitId: string) => void;
}

type AppointmentListTab = 'today' | 'upcoming';

function statusBadge(status: AppointmentItem['visit']['status']) {
  switch (status) {
    case 'completed':
      return { label: 'Completed', className: 'badge badge-green' };
    case 'vitals_done':
      return { label: 'Vitals Done', className: 'badge badge-teal' };
    default:
      return { label: 'Waiting', className: 'badge badge-amber' };
  }
}

export function DashboardPage({
  currentUser,
  onOpenVisit,
}: DashboardPageProps) {
  const isDoctor = currentUser.role === 'doctor';
  const canManageDoctors = !isDoctor;

  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<AppointmentItem[]>([]);
  const [todayReviews, setTodayReviews] = useState<ReviewDueItem[]>([]);
  const [upcomingReviews, setUpcomingReviews] = useState<ReviewDueItem[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [selectedDoctorFilter, setSelectedDoctorFilter] = useState<string>('all');
  const [listTab, setListTab] = useState<AppointmentListTab>('today');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [editingTimeVisitId, setEditingTimeVisitId] = useState<string | null>(null);
  const [editingTimeValue, setEditingTimeValue] = useState('');
  const [loading, setLoading] = useState(true);

  const effectiveDoctorFilter = isDoctor
    ? currentUser.displayName
    : selectedDoctorFilter === 'all'
      ? undefined
      : selectedDoctorFilter;

  async function loadAppointments() {
    setLoading(true);
    try {
      const [todayList, upcomingList, revToday, revUpcoming, docList] =
        await Promise.all([
          getTodayAppointments(effectiveDoctorFilter),
          getUpcomingAppointments(effectiveDoctorFilter),
          getDueReviews('today', effectiveDoctorFilter),
          getDueReviews('upcoming', effectiveDoctorFilter),
          listDoctors(),
        ]);
      setAppointments(todayList);
      setUpcomingAppointments(upcomingList);
      setTodayReviews(revToday);
      setUpcomingReviews(revUpcoming);
      setDoctors(docList);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAppointments();
  }, [effectiveDoctorFilter]);

  useEffect(() => {
    let active = true;
    async function runSearch() {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      const [matches, allowedIds] = await Promise.all([
        searchPatients(searchQuery),
        isDoctor ? getPatientIdsForDoctor(currentUser.displayName) : Promise.resolve(null),
      ]);
      const scoped = allowedIds
        ? matches.filter((p) => allowedIds.has(p.id))
        : matches;
      if (active) setSearchResults(scoped.slice(0, 6));
    }
    void runSearch();
    return () => {
      active = false;
    };
  }, [searchQuery, isDoctor, currentUser.displayName]);

  async function handleQueueExistingPatient(patient: Patient) {
    const doctorName =
      currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka';
    const visit = await addPatientToTodayAppointments(patient.id, doctorName);
    setSearchQuery('');
    setSearchResults([]);
    await loadAppointments();
    onOpenVisit(visit.id);
  }

  async function handlePatientRegistered(patient: Patient, addToToday: boolean) {
    setShowRegisterModal(false);
    if (addToToday) {
      const doctorName =
        currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka';
      const visit = await addPatientToTodayAppointments(patient.id, doctorName);
      await loadAppointments();
      onOpenVisit(visit.id);
    } else {
      await loadAppointments();
    }
  }

  async function handleAppointmentBooked(visit: Visit) {
    setShowBookModal(false);
    await loadAppointments();
    if (visit.visitDate > getTodayDateStr()) {
      setListTab('upcoming');
    } else {
      setListTab('today');
    }
  }

  async function handleCheckInReview(item: ReviewDueItem) {
    if (item.activeVisit) {
      onOpenVisit(item.activeVisit.id);
      return;
    }
    const doctorName =
      item.sourceVisit.doctorName ||
      (currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka');
    const visit = await bookAppointment({
      patientId: item.patient.id,
      visitDate: item.reviewDate,
      doctorName,
      isReview: true,
    });
    await loadAppointments();
    onOpenVisit(visit.id);
  }

  async function handleMoveReviewToAppointments(item: ReviewDueItem) {
    const doctorName =
      item.activeVisit?.doctorName ||
      item.sourceVisit.doctorName ||
      (currentUser.role === 'doctor' ? currentUser.displayName : 'Dr. Akka');
    await bookAppointment({
      patientId: item.patient.id,
      visitDate: item.reviewDate,
      doctorName,
      isReview: false,
    });
    await loadAppointments();
  }

  function handleRemindWhatsApp(params: {
    patient: Patient;
    date: string;
    time?: string;
    doctorName?: string;
    investigations?: string;
    isReview: boolean;
  }) {
    const url = buildReminderWhatsAppUrl(params);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function startEditTime(visit: Visit) {
    setEditingTimeVisitId(visit.id);
    setEditingTimeValue(visit.appointmentTime ?? '');
  }

  async function commitEditTime() {
    if (!editingTimeVisitId) return;
    await updateAppointmentTime(editingTimeVisitId, editingTimeValue);
    setEditingTimeVisitId(null);
    await loadAppointments();
  }

  function cancelEditTime() {
    setEditingTimeVisitId(null);
  }

  async function handleReassignDoctor(visitId: string, newDoctor: string) {
    await updateAppointmentDoctor(visitId, newDoctor);
    await loadAppointments();
  }

  async function handleReassignReviewDoctor(
    item: ReviewDueItem,
    newDoctor: string
  ) {
    if (item.activeVisit) {
      await updateAppointmentDoctor(item.activeVisit.id, newDoctor);
    } else {
      await bookAppointment({
        patientId: item.patient.id,
        visitDate: item.reviewDate,
        doctorName: newDoctor,
        isReview: true,
      });
    }
    await loadAppointments();
  }

  const totalCount = appointments.length;
  const waitingCount = appointments.filter((a) => a.visit.status === 'waiting').length;
  const vitalsDoneCount = appointments.filter(
    (a) => a.visit.status === 'vitals_done'
  ).length;
  const completedCount = appointments.filter(
    (a) => a.visit.status === 'completed'
  ).length;

  const displayedList = listTab === 'today' ? appointments : upcomingAppointments;
  const displayedReviews = listTab === 'today' ? todayReviews : upcomingReviews;

  return (
    <main className="page-container">
      {/* Top Action Bar */}
      <div className="dashboard-top">
        <div>
          <h1 className="page-title">Welcome, {currentUser.displayName}</h1>
          <p className="muted">
            Click a patient below to open their Vitals, Clinical Notes, and Prescription.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowRegisterModal(true)}
          >
            <UserPlus size={17} />
            <span>Register New Patient</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowBookModal(true)}
          >
            <CalendarPlus size={17} />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* Compact Clinical Stats Strip */}
      <section className="stats-strip">
        <div className="stat-tile">
          <div className="stat-icon stat-icon-teal">
            <Users size={18} />
          </div>
          <div>
            <span className="stat-value tabular">{totalCount}</span>
            <span className="stat-label">Today&apos;s Total</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon stat-icon-amber">
            <Clock size={18} />
          </div>
          <div>
            <span className="stat-value tabular">{waitingCount}</span>
            <span className="stat-label">Waiting</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon stat-icon-blue">
            <CalendarCheck size={18} />
          </div>
          <div>
            <span className="stat-value tabular">{vitalsDoneCount}</span>
            <span className="stat-label">Vitals Recorded</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-icon stat-icon-green">
            <CalendarCheck size={18} />
          </div>
          <div>
            <span className="stat-value tabular">{completedCount}</span>
            <span className="stat-label">Completed</span>
          </div>
        </div>
      </section>

      {/* Search Existing Patients to Add to Today's Queue */}
      <section className="search-bar-card">
        <div className="autocomplete-wrap">
          <div className="input-icon-wrap">
            <Search size={17} className="field-icon" />
            <input
              type="text"
              placeholder="Quick search patients by Name, OP Number, or Phone to open today's visit..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {searchQuery.trim() && (
            <div className="dropdown-menu search-results-dropdown">
              {searchResults.length > 0 ? (
                searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="dropdown-item search-patient-item"
                    onClick={() => void handleQueueExistingPatient(p)}
                  >
                    <div>
                      <strong>{p.name}</strong>
                      <span className="op-pill inline-op">{p.opNumber}</span>
                      <div className="muted small-text">
                        {p.age} yrs · {p.sex} · {p.phone}
                      </div>
                    </div>
                    <span className="queue-action-tag">
                      <Plus size={14} /> Open Today
                    </span>
                  </button>
                ))
              ) : (
                <div className="dropdown-empty">
                  No patient found matching &ldquo;{searchQuery}&rdquo;.{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setSearchQuery('');
                      setShowRegisterModal(true);
                    }}
                  >
                    Register new patient
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Today's & Upcoming Appointments List */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2>
              {listTab === 'today' ? "Today's Appointments" : 'Upcoming Appointments'}
            </h2>
            <p className="muted">
              {isDoctor
                ? `Showing ${listTab === 'today' ? "today's" : 'upcoming'} patients assigned to ${currentUser.displayName}.`
                : listTab === 'today'
                  ? 'Full clinic queue — assign doctors, update times, or open patient visits.'
                  : 'All upcoming appointments across doctors.'}
            </p>
          </div>

          <div className="header-actions">
            {canManageDoctors && (
              <select
                aria-label="Filter by doctor"
                className="doctor-filter-select"
                value={selectedDoctorFilter}
                onChange={(e) => setSelectedDoctorFilter(e.target.value)}
              >
                <option value="all">All Doctors</option>
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.displayName}>
                    {doc.displayName}
                  </option>
                ))}
              </select>
            )}

            <div className="segment-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={listTab === 'today'}
              className={`segment-tab ${listTab === 'today' ? 'active' : ''}`}
              onClick={() => setListTab('today')}
            >
              Today{' '}
              <span className="segment-count tabular">
                {appointments.length + todayReviews.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={listTab === 'upcoming'}
              className={`segment-tab ${listTab === 'upcoming' ? 'active' : ''}`}
              onClick={() => setListTab('upcoming')}
            >
              Upcoming{' '}
              <span className="segment-count tabular">
                {upcomingAppointments.length + upcomingReviews.length}
              </span>
            </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading appointments...</div>
        ) : displayedList.length === 0 && displayedReviews.length === 0 ? (
          <div className="empty-state">
            <p>
              {listTab === 'today'
                ? 'No appointments scheduled for today yet.'
                : 'No upcoming appointments booked yet.'}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowBookModal(true)}
            >
              <CalendarPlus size={15} />
              <span>Book Appointment</span>
            </button>
          </div>
        ) : (
          <>
            {displayedList.length > 0 && (
              <div className="appointment-list">
                {displayedList.map(({ visit, patient }) => {
                  const badge = statusBadge(visit.status);
                  return (
                    <div
                      key={visit.id}
                      className={`appointment-row ${visit.status === 'completed' ? 'appointment-row-completed' : ''}`}
                    >
                      <div className="appointment-main">
                        <span className="op-pill tabular">{patient.opNumber}</span>
                        <div className="appointment-patient-info">
                          <button
                            type="button"
                            className="patient-name-btn"
                            onClick={() => onOpenVisit(visit.id)}
                          >
                            {patient.name}
                          </button>
                          <span className="patient-sub-meta">
                            {patient.age} yrs · {patient.sex}
                            {patient.phone && (
                              <>
                                {' '}
                                · <Phone size={12} className="inline-icon" /> {patient.phone}
                              </>
                            )}
                            {visit.doctorName && <> · {visit.doctorName}</>}
                          </span>
                        </div>
                      </div>

                      <div className="appointment-right">
                        {canManageDoctors && doctors.length > 0 && (
                          <select
                            aria-label={`Assigned doctor for ${patient.name}`}
                            className="doctor-select"
                            value={visit.doctorName}
                            onChange={(e) =>
                              void handleReassignDoctor(visit.id, e.target.value)
                            }
                          >
                            {doctors.map((doc) => (
                              <option key={doc.id} value={doc.displayName}>
                                {doc.displayName}
                              </option>
                            ))}
                          </select>
                        )}

                        {listTab === 'upcoming' && (
                          <span className="date-pill tabular">
                            <Calendar size={12} /> {formatDisplayDate(visit.visitDate)}
                          </span>
                        )}

                        {editingTimeVisitId === visit.id ? (
                          <div className="inline-time-editor">
                            <input
                              type="time"
                              value={editingTimeValue}
                              autoFocus
                              onChange={(e) => setEditingTimeValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void commitEditTime();
                                } else if (e.key === 'Escape') {
                                  setEditingTimeVisitId(null);
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="icon-btn icon-teal"
                              onClick={() => void commitEditTime()}
                              title="Save time"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={cancelEditTime}
                              title="Cancel"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className={`time-pill-btn tabular ${visit.appointmentTime ? '' : 'empty'}`}
                            onClick={() => startEditTime(visit)}
                            title="Click to set or update appointment time"
                          >
                            <Clock size={12} />
                            <span>
                              {visit.appointmentTime
                                ? formatDisplayTime(visit.appointmentTime)
                                : 'Set Time'}
                            </span>
                          </button>
                        )}

                        {listTab === 'upcoming' && (
                          <button
                            type="button"
                            className="btn btn-whatsapp btn-sm"
                            onClick={() =>
                              handleRemindWhatsApp({
                                patient,
                                date: visit.visitDate,
                                time: visit.appointmentTime
                                  ? formatDisplayTime(visit.appointmentTime)
                                  : undefined,
                                doctorName: visit.doctorName,
                                isReview: false,
                              })
                            }
                            title="Send appointment reminder on WhatsApp"
                          >
                            <MessageCircle size={14} />
                            <span>Remind</span>
                          </button>
                        )}

                        <span className={badge.className}>{badge.label}</span>

                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() => onOpenVisit(visit.id)}
                        >
                          <span>Open</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Scheduled Reviews (auto-populated from prescription Review Dates) */}
            {displayedReviews.length > 0 && (
              <div className="review-sublist">
                <div className="review-divider">
                  <span>
                    {listTab === 'today'
                      ? 'Scheduled Reviews Due Today'
                      : 'Upcoming Scheduled Reviews'}
                  </span>
                  <span className="badge badge-review tabular">
                    {displayedReviews.length} Review
                  </span>
                </div>

                <div className="appointment-list">
                  {displayedReviews.map((item) => (
                    <div
                      key={`${item.patient.id}-${item.reviewDate}`}
                      className="appointment-row appointment-row-review"
                    >
                      <div className="appointment-main">
                        <span className="op-pill tabular">
                          {item.patient.opNumber}
                        </span>
                        <div className="appointment-patient-info">
                          <button
                            type="button"
                            className="patient-name-btn"
                            onClick={() => void handleCheckInReview(item)}
                          >
                            {item.patient.name}
                          </button>
                          <span className="patient-sub-meta">
                            {item.patient.age} yrs · {item.patient.sex}
                            {item.patient.phone && (
                              <>
                                {' '}
                                · <Phone size={12} className="inline-icon" />{' '}
                                {item.patient.phone}
                              </>
                            )}
                            {item.sourceVisit.doctorName && (
                              <> · {item.sourceVisit.doctorName}</>
                            )}
                          </span>
                          {item.reviewInvestigations && (
                            <span className="review-inv-hint">
                              Investigations: {item.reviewInvestigations}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="appointment-right">
                        {canManageDoctors && doctors.length > 0 && (
                          <select
                            aria-label={`Assigned doctor for ${item.patient.name}`}
                            className="doctor-select"
                            value={
                              item.activeVisit?.doctorName ||
                              item.sourceVisit.doctorName
                            }
                            onChange={(e) =>
                              void handleReassignReviewDoctor(item, e.target.value)
                            }
                          >
                            {doctors.map((doc) => (
                              <option key={doc.id} value={doc.displayName}>
                                {doc.displayName}
                              </option>
                            ))}
                          </select>
                        )}

                        {listTab === 'upcoming' && (
                          <span className="date-pill tabular">
                            <Calendar size={12} />{' '}
                            {formatDisplayDate(item.reviewDate)}
                          </span>
                        )}
                        <span className="badge badge-review">
                          {item.activeVisit?.status === 'completed'
                            ? 'Review · Completed'
                            : item.activeVisit?.status === 'vitals_done'
                              ? 'Review · Vitals Done'
                              : 'Review'}
                        </span>
                        <button
                          type="button"
                          className="btn btn-whatsapp btn-sm"
                          onClick={() =>
                            handleRemindWhatsApp({
                              patient: item.patient,
                              date: item.reviewDate,
                              doctorName: item.sourceVisit.doctorName,
                              investigations: item.reviewInvestigations,
                              isReview: true,
                            })
                          }
                          title="Send review & investigations reminder on WhatsApp"
                        >
                          <MessageCircle size={14} />
                          <span>Remind</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleMoveReviewToAppointments(item)}
                          title="Move patient from Review into the regular Appointments queue"
                        >
                          <ArrowUpRight size={14} />
                          <span>Move to Appointments</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() => void handleCheckInReview(item)}
                        >
                          <span>Open</span>
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {showRegisterModal && (
        <RegisterPatientModal
          onClose={() => setShowRegisterModal(false)}
          onRegistered={handlePatientRegistered}
        />
      )}

      {showBookModal && (
        <BookAppointmentModal
          currentUser={currentUser}
          onClose={() => setShowBookModal(false)}
          onBooked={handleAppointmentBooked}
          onSwitchToRegister={() => {
            setShowBookModal(false);
            setShowRegisterModal(true);
          }}
        />
      )}
    </main>
  );
}
