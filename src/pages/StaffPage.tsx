import { useEffect, useState, type FormEvent } from 'react';
import { addStaff, listStaff, setStaffActive, type StaffMember } from '../services/staffService';

export function StaffPage() {
  const [staff, setStaff] = useState<Awaited<ReturnType<typeof listStaff>>>([]);
  const [role, setRole] = useState<StaffMember['role']>('doctor');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void listStaff().then((rows) => {
      if (active) setStaff(rows);
    }).catch(() => {
      if (active) setError('Unable to load staff.');
    });
    return () => { active = false; };
  }, []);

  async function changeStaff(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try {
      await action();
      setStaff(await listStaff());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff.');
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    void changeStaff(async () => {
      const displayName = String(values.get('name') ?? '').trim();
      if (!displayName) throw new Error('Enter a staff name.');
      await addStaff(String(values.get('email')), {
        displayName, role,
        specialization: String(values.get('specialization') ?? '').trim() || undefined,
        qualification: String(values.get('qualification') ?? '').trim() || undefined,
      }, String(values.get('contact') ?? ''));
      form.reset();
    });
  }

  return (
    <main className="page-container">
      <section className="card">
        <div className="card-header"><h1 className="page-title">Staff</h1></div>
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="staff-name">Name</label>
              <input id="staff-name" name="name" type="text" required maxLength={100} />
            </div>
            <div className="form-field">
              <label htmlFor="staff-role">Role</label>
              <select id="staff-role" value={role} onChange={(event) => setRole(event.target.value as StaffMember['role'])}>
                <option value="doctor">Doctor</option>
                <option value="frontdesk">Front Desk</option>
              </select>
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="staff-email">Google account email</label>
              <input id="staff-email" name="email" type="email" required maxLength={254} />
            </div>
            <div className="form-field">
              <label htmlFor="staff-contact">Contact number <span className="label-hint">Optional</span></label>
              <input id="staff-contact" name="contact" type="tel" maxLength={32} />
            </div>
          </div>
          {role === 'doctor' && (
            <div className="form-row-2">
              <div className="form-field"><label htmlFor="staff-specialization">Specialization <span className="label-hint">Optional</span></label>
                <input id="staff-specialization" name="specialization" type="text" maxLength={100} />
              </div>
              <div className="form-field"><label htmlFor="staff-qualification">Qualification <span className="label-hint">Optional</span></label>
                <input id="staff-qualification" name="qualification" type="text" maxLength={100} />
              </div>
            </div>
          )}
          {error && <p role="alert" className="error-banner">{error}</p>}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>Add Staff Member</button>
          </div>
        </form>
      </section>
      <section className="card">
        <div className="card-header"><h2>Staff Directory</h2></div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Contact number</th><th>Role</th><th>Access</th></tr></thead>
            <tbody>{staff.map((member) => (
              <tr key={member.email}>
                <td>{member.displayName}</td><td>{member.email}</td>
                <td>{member.contactNumber || '—'}</td>
                <td>{member.role === 'doctor' ? 'Doctor' : 'Front Desk'}</td>
                <td>{member.admin ? 'Administrator' : (
                  <button className="btn btn-secondary btn-sm" type="button" disabled={busy}
                    onClick={() => void changeStaff(() => setStaffActive(member.email, !member.active))}>
                    {member.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                )}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
