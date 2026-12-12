import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Save } from 'lucide-react';
import type { Vitals } from '../types/clinic';

interface VitalsTabProps {
  initialVitals: Vitals;
  onSave: (vitals: Vitals) => Promise<void>;
  onNextTab?: () => void;
}

const vitalFields = [
  { key: 'bp', label: 'Blood Pressure (BP)', unit: 'mmHg', example: '120/80' },
  { key: 'pulse', label: 'Pulse Rate', unit: 'bpm', example: '76' },
  { key: 'temperature', label: 'Temperature', unit: '°F', example: '98.6' },
  { key: 'spo2', label: 'SpO₂ (Oxygen Saturation)', unit: '%', example: '99' },
  { key: 'weight', label: 'Weight', unit: 'kg', example: '65' },
  { key: 'height', label: 'Height', unit: 'cm', example: '165' },
] as const;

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

  function updateVital(field: Exclude<keyof Vitals, 'bmi'>, value: string) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'weight' || field === 'height') {
        next.bmi = computeBmi(next.weight, next.height);
      }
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
      if (goNext) onNextTab?.();
    } finally {
      setSaving(false);
    }
  }

  const bmiCategory = getBmiCategory(form.bmi);

  return (
    <div className="tab-panel">
      <div className="card">
        <div className="card-header">
          <h2 id="patient-vitals-title">Patient Vitals</h2>
          {savedNotice && (
            <span className="save-toast">
              <CheckCircle2 size={15} /> Vitals saved
            </span>
          )}
        </div>

        <table className="vitals-table" aria-labelledby="patient-vitals-title">
          <thead>
            <tr>
              <th scope="col">Measurement</th>
              <th scope="col">Value</th>
              <th scope="col">Unit</th>
            </tr>
          </thead>
          <tbody>
            {vitalFields.map(({ key, label, unit, example }) => {
              const isDimension = key === 'weight' || key === 'height';
              return (
                <tr key={key}>
                  <th scope="row">
                    <label htmlFor={`vital-${key}`}>{label}</label>
                  </th>
                  <td className="vital-entry">
                    <input
                      id={`vital-${key}`}
                      type={isDimension ? 'number' : 'text'}
                      inputMode={key === 'bp' ? 'text' : 'decimal'}
                      min={isDimension ? 0 : undefined}
                      step={isDimension ? '0.1' : undefined}
                      placeholder={`e.g. ${example}`}
                      value={form[key] ?? ''}
                      aria-describedby={`vital-unit-${key}`}
                      onChange={(event) => updateVital(key, event.target.value)}
                    />
                  </td>
                  <td id={`vital-unit-${key}`} className="vital-unit">{unit}</td>
                </tr>
              );
            })}
            <tr>
              <th scope="row" id="vital-bmi-label">BMI (Auto)</th>
              <td className="vital-computed-cell">
                <div className="vital-computed-value">
                  <output
                    htmlFor="vital-weight vital-height"
                    aria-labelledby="vital-bmi-label"
                    aria-describedby="vital-unit-bmi"
                  >
                    {form.bmi || '—'}
                  </output>
                  {bmiCategory && (
                    <span className={bmiCategory.className}>{bmiCategory.label}</span>
                  )}
                </div>
              </td>
              <td id="vital-unit-bmi" className="vital-unit">kg/m²</td>
            </tr>
            <tr>
              <th scope="row" className="vital-allergy-label">
                <label htmlFor="vital-allergies">Allergies</label>
              </th>
              <td className="vital-entry" colSpan={2}>
                <input
                  id="vital-allergies"
                  type="text"
                  placeholder="e.g. Penicillin or None known"
                  value={form.allergies}
                  onChange={(event) => updateVital('allergies', event.target.value)}
                />
              </td>
            </tr>
          </tbody>
        </table>

        <div className="form-actions">
          <button
            type="button"
            className={onNextTab ? 'btn btn-secondary' : 'btn btn-primary'}
            disabled={saving}
            onClick={() => handleSave(false)}
          >
            <Save size={16} />
            <span>{saving ? 'Saving...' : 'Save Vitals'}</span>
          </button>
          {onNextTab && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={saving}
              onClick={() => handleSave(true)}
            >
              <span>Save &amp; Go to Clinical Notes</span>
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
