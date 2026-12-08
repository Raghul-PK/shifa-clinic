import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  Ruler,
  Save,
  Scale,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { Vitals } from '../types/clinic';

interface VitalsTabProps {
  initialVitals: Vitals;
  onSave: (vitals: Vitals) => Promise<void>;
  onNextTab: () => void;
}

function computeBmi(weightKg?: string, heightCm?: string): string {
  const w = parseFloat(weightKg ?? '');
  const h = parseFloat(heightCm ?? '');
  if (Number.isNaN(w) || Number.isNaN(h) || w <= 0 || h <= 0) {
    return '';
  }
  const heightMeters = h / 100;
  const bmi = w / (heightMeters * heightMeters);
  return bmi.toFixed(1);
}

function getBmiCategory(bmiStr?: string): { label: string; className: string } | null {
  const val = parseFloat(bmiStr ?? '');
  if (Number.isNaN(val) || val <= 0) return null;
  if (val < 18.5) return { label: 'Underweight', className: 'badge badge-amber' };
  if (val < 25) return { label: 'Normal', className: 'badge badge-green' };
  if (val < 30) return { label: 'Overweight', className: 'badge badge-amber' };
  return { label: 'Obese', className: 'badge badge-red' };
}

export function VitalsTab({ initialVitals, onSave, onNextTab }: VitalsTabProps) {
  const [form, setForm] = useState<Vitals>(initialVitals);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(initialVitals);
  }, [initialVitals]);

  function handleWeightOrHeightChange(field: 'weight' | 'height', value: string) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      next.bmi = computeBmi(next.weight, next.height);
      return next;
    });
  }

  async function handleSave(goNext = false) {
    setSaving(true);
    try {
      const computedBmi = computeBmi(form.weight, form.height);
      await onSave({
        ...form,
        bmi: computedBmi || form.bmi || '',
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      if (goNext) onNextTab();
    } finally {
      setSaving(false);
    }
  }

  const bmiCategory = getBmiCategory(form.bmi);

  return (
    <div className="tab-panel">
      <div className="card">
        <div className="card-header">
          <div>
            <h2>Patient Vitals</h2>
            <p className="muted">
              Record today&apos;s vital signs, anthropometry (auto-BMI), and allergies.
            </p>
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

        {/* Weight, Height & Auto-Calculated BMI */}
        <div className="vitals-bmi-grid">
          <div className="vital-card">
            <label htmlFor="vital-weight" className="vital-label">
              <Scale size={16} className="icon-teal" />
              <span>Weight</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-weight"
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 65"
                value={form.weight ?? ''}
                onChange={(e) => handleWeightOrHeightChange('weight', e.target.value)}
              />
              <span className="unit-tag">kg</span>
            </div>
          </div>

          <div className="vital-card">
            <label htmlFor="vital-height" className="vital-label">
              <Ruler size={16} className="icon-teal" />
              <span>Height</span>
            </label>
            <div className="input-with-unit">
              <input
                id="vital-height"
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g. 165"
                value={form.height ?? ''}
                onChange={(e) => handleWeightOrHeightChange('height', e.target.value)}
              />
              <span className="unit-tag">cm</span>
            </div>
          </div>

          <div className="vital-card bmi-card">
            <div className="vital-label bmi-header-row">
              <span>BMI (Auto)</span>
              {bmiCategory && (
                <span className={bmiCategory.className}>{bmiCategory.label}</span>
              )}
            </div>
            <div className="input-with-unit">
              <input
                id="vital-bmi"
                type="text"
                readOnly
                placeholder="Auto"
                value={form.bmi ?? ''}
                aria-label="Body Mass Index"
              />
              <span className="unit-tag">kg/m²</span>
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
