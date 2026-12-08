import { useEffect, useState } from 'react';
import { Plus, Stethoscope, Trash2, UserPlus, X } from 'lucide-react';
import { getTodayDateStr } from '../data/seedData';
import {
  createDoctor,
  deleteDoctor,
  listDoctors,
} from '../services/authService';
import { listAllVisits } from '../services/visitService';
import type { User, Visit } from '../types/clinic';

export function DoctorsPage() {
  const [doctors, setDoctors] = useState<User[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Doctor modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [docList, visitList] = await Promise.all([
        listDoctors(),
        listAllVisits(),
      ]);
      setDoctors(docList);
      setVisits(visitList);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const today = getTodayDateStr();

  function getDoctorStats(doctorName: string) {
    const docVisits = visits.filter((v) => v.doctorName === doctorName);
    const todayCount = docVisits.filter((v) => v.visitDate === today).length;
    const uniquePatients = new Set(docVisits.map((v) => v.patientId)).size;
    return { todayCount, uniquePatients };
  }

  async function handleAddDoctor(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!displayName.trim() || !username.trim() || !password) {
      setError('Doctor name, username, and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await createDoctor({
        displayName,
        username,
        password,
        specialization,
      });
      setDisplayName('');
      setSpecialization('');
      setUsername('');
      setPassword('');
      setShowAddModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add doctor.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveDoctor(doc: User) {
    const ok = window.confirm(
      `Remove ${doc.displayName} (@${doc.username}) from SHIFA CLINIC doctors?`
    );
    if (!ok) return;
    await deleteDoctor(doc.id);
    await load();
  }

  return (
    <main className="page-container">
      <div className="dashboard-top">
        <div>
          <h1 className="page-title">Doctors</h1>
          <p className="muted">
            Manage consulting doctors at SHIFA CLINIC and view their active patient load.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddModal(true)}
        >
          <UserPlus size={17} />
          <span>Add Doctor</span>
        </button>
      </div>

      <section className="card">
        <div className="card-header">
          <div className="section-title-row">
            <Stethoscope size={18} className="icon-teal" />
            <h2>Clinic Doctors</h2>
          </div>
          <span className="count-pill tabular">{doctors.length} doctors</span>
        </div>

        {loading ? (
          <div className="empty-state">Loading doctors...</div>
        ) : doctors.length === 0 ? (
          <div className="empty-state">
            <p>No doctors configured yet.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setShowAddModal(true)}
            >
              <Plus size={15} />
              <span>Add First Doctor</span>
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Doctor Name</th>
                  <th>Specialization</th>
                  <th>Login Username</th>
                  <th>Today&apos;s Visits</th>
                  <th>Total Patients</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => {
                  const stats = getDoctorStats(doc.displayName);
                  return (
                    <tr key={doc.id}>
                      <td>
                        <strong>{doc.displayName}</strong>
                      </td>
                      <td className="muted">
                        {doc.specialization || 'General Practice'}
                      </td>
                      <td>
                        <span className="op-pill tabular">@{doc.username}</span>
                      </td>
                      <td className="tabular">
                        <strong>{stats.todayCount}</strong>
                      </td>
                      <td className="tabular">{stats.uniquePatients}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => void handleRemoveDoctor(doc)}
                          title={`Remove ${doc.displayName}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-row">
                <Stethoscope size={19} className="icon-teal" />
                <h3>Add New Doctor</h3>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowAddModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddDoctor}>
              <div className="modal-body form-stack">
                <div className="form-field">
                  <label htmlFor="doc-name">Doctor Name *</label>
                  <input
                    id="doc-name"
                    type="text"
                    placeholder="e.g. Dr. Meera"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="doc-spec">Specialization</label>
                  <input
                    id="doc-spec"
                    type="text"
                    placeholder="e.g. General Medicine, Pediatrics"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                  />
                </div>

                <div className="form-row-2">
                  <div className="form-field">
                    <label htmlFor="doc-user">Login Username *</label>
                    <input
                      id="doc-user"
                      type="text"
                      placeholder="e.g. meera"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="doc-pass">Password *</label>
                    <input
                      id="doc-pass"
                      type="password"
                      placeholder="Set login password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {error && <div className="error-banner">{error}</div>}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Adding...' : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
