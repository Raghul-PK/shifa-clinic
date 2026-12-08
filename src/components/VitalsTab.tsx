import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  Save,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { Vitals } from '../types/clinic';

interface VitalsTabProps {
  initialVitals: Vitals;
  onSave: (vitals: Vitals) => Promise<void>;
  onNextTab: () => void;
}

export function VitalsTab({ initialVitals, onSave, onNextTab }: VitalsTabProps) {
  const [form, setForm] = useState<Vitals>(initialVitals);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(initialVitals);
  }, [initialVitals]);

  async function handleSave(goNext = false) {
    setSaving(true);
    try {
      await onSave(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      if (goNext) onNextTab();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="tab-panel">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>Patient Vitals</h2>
            <p className="muted">Record today&apos;s vital signs and known drug/food allergies.</p>
          </div>
          {savedNotice && (
            <span className="save-toast">
              <CheckCircle2 size={15} /> Vitals saved
            </span>
          )}
        </div>

        <div className="vitals-grid">
          <div className="vital-card">
            <label htmlFor="vital-bp" className="vital-label">
              <Activity size={16} className="icon-teal" />
              <span>Blood Pressure (BP)</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-bp"
                type="text"
                placeholder="e.g. 120/80"
                value={form.bp}
                onChange={(e) => setForm({ ...form, bp: e.target.value })}
              />
              <span className="unit-tag">mmHg</span>
            </div>
          </div>

          <div className="vital-card">
            <label htmlFor="vital-pulse" className="vital-label">
              <HeartPulse size={16} className="icon-teal" />
              <span>Pulse Rate</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-pulse"
                type="text"
                placeholder="e.g. 76"
                value={form.pulse}
                onChange={(e) => setForm({ ...form, pulse: e.target.value })}
              />
              <span className="unit-tag">bpm</span>
            </div>
          </div>

          <div className="vital-card">
            <label htmlFor="vital-temp" className="vital-label">
              <Thermometer size={16} className="icon-teal" />
              <span>Temperature</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-temp"
                type="text"
                placeholder="e.g. 98.6"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
              />
              <span className="unit-tag">°F</span>
            </div>
          </div>

          <div className="vital-card">
            <label htmlFor="vital-spo2" className="vital-label">
              <Wind size={16} className="icon-teal" />
              <span>SpO2 (Oxygen Saturation)</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-spo2"
                type="text"
                placeholder="e.g. 99"
                value={form.spo2}
                onChange={(e) => setForm({ ...form, spo2: e.target.value })}
              />
              <span className="unit-tag">%</span>
            </div>
          </div>
        </div>

        <div className="allergy-box">
          <label htmlFor="vital-allergies" className="vital-label allergy-label">
            <AlertTriangle size={16} />
            <span>Allergies</span>
          </label>
          <input
            id="vital-allergies"
            type="text"
            className="input-full"
            placeholder="e.g. Penicillin, Sulfa drugs, Peanuts, or None known"
            value={form.allergies}
            onChange={(e) => setForm({ ...form, allergies: e.target.value })}
          />
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={saving}
            onClick={() => handleSave(false)}
          >
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Vitals'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={() => handleSave(true)}
          >
            <span>Save &amp; Go to Clinical Notes</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
