import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { createPatient } from '../services/patientService';
import type { Patient, Sex } from '../types/clinic';

interface RegisterPatientModalProps {
  onClose: () => void;
  onRegistered: (patient: Patient, addToToday: boolean) => Promise<void>;
}

export function RegisterPatientModal({
  onClose,
  onRegistered,
}: RegisterPatientModalProps) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<Sex>('Female');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [addToToday, setAddToToday] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const parsedAge = parseInt(age, 10);
    if (!name.trim()) {
      setError('Patient name is required.');
      return;
    }
    if (Number.isNaN(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      setError('Please enter a valid age.');
      return;
    }
    if (!phone.trim()) {
      setError('Phone number is required.');
      return;
    }

    setSubmitting(true);
    try {
      const patient = await createPatient({
        name,
        age: parsedAge,
        sex,
        phone,
        address,
      });
      await onRegistered(patient, addToToday);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <UserPlus size={19} className="icon-teal" />
            <h3>Register New Patient</h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body form-stack">
            <div className="form-field">
              <label htmlFor="reg-name">Full Name *</label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Karthikeyan R"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="reg-age">Age (Years) *</label>
                <input
                  id="reg-age"
                  type="number"
                  min="0"
                  max="130"
                  placeholder="e.g. 38"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="reg-sex">Sex *</label>
                <select
                  id="reg-sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value as Sex)}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="reg-phone">Phone Number *</label>
              <input
                id="reg-phone"
                type="tel"
                placeholder="10-digit mobile number (used for WhatsApp)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="reg-address">Address</label>
              <textarea
                id="reg-address"
                rows={2}
                placeholder="Street, area, city"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={addToToday}
                onChange={(e) => setAddToToday(e.target.checked)}
              />
              <span>Add to Today&apos;s Appointments &amp; open Vitals</span>
            </label>

            {error && <div className="error-banner">{error}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registering...' : 'Register Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
