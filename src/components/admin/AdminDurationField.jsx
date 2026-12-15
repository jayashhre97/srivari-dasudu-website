import React, { useEffect, useState } from 'react';
import { useAdminI18n } from '../../utils/adminI18n';

const HOUR_PRESETS = [
  { value: 0.5, unit: 'hours', labelEn: '0.5 Hours (30 Mins)', labelTe: '0.5 గంట (30 నిమిషాలు)' },
  { value: 1, unit: 'hours', labelEn: '1 Hour', labelTe: '1 గంట' },
  { value: 1.5, unit: 'hours', labelEn: '1.5 Hours (1 hr 30 min)', labelTe: '1.5 గంటలు' },
  { value: 2, unit: 'hours', labelEn: '2 Hours', labelTe: '2 గంటలు' },
  { value: 2.5, unit: 'hours', labelEn: '2.5 Hours (2 hr 30 min)', labelTe: '2.5 గంటలు' },
  { value: 3, unit: 'hours', labelEn: '3 Hours', labelTe: '3 గంటలు' },
  { value: 3.5, unit: 'hours', labelEn: '3.5 Hours', labelTe: '3.5 గంటలు' },
  { value: 4, unit: 'hours', labelEn: '4 Hours', labelTe: '4 గంటలు' },
  { value: 5, unit: 'hours', labelEn: '5 Hours', labelTe: '5 గంటలు' },
  { value: 6, unit: 'hours', labelEn: '6 Hours', labelTe: '6 గంటలు' },
  { value: 8, unit: 'hours', labelEn: '8 Hours', labelTe: '8 గంటలు' }
];

const DAY_PRESETS = [
  { value: 1, unit: 'days', labelEn: '1 Day', labelTe: '1 రోజు' },
  { value: 2, unit: 'days', labelEn: '2 Days', labelTe: '2 రోజులు' },
  { value: 3, unit: 'days', labelEn: '3 Days', labelTe: '3 రోజులు' },
  { value: 4, unit: 'days', labelEn: '4 Days', labelTe: '4 రోజులు' },
  { value: 5, unit: 'days', labelEn: '5 Days', labelTe: '5 రోజులు' },
  { value: 7, unit: 'days', labelEn: '7 Days', labelTe: '7 రోజులు' },
  { value: 11, unit: 'days', labelEn: '11 Days', labelTe: '11 రోజులు' },
  { value: 15, unit: 'days', labelEn: '15 Days', labelTe: '15 రోజులు' }
];

export function parseDurationInfo(val) {
  const raw = String(val || '').trim();
  if (!raw) return { unit: 'hours', value: '', isCustomText: false };
  const s = raw.toLowerCase();
  // Detect custom/range/descriptive strings that aren't a simple "<num> hour(s)/day(s)/min(s)"
  const simpleHourDay = /^\d+(?:\.\d+)?\s*(?:hr|hrs|hour|hours|day|days|గంట|గంటలు|రోజు|రోజులు)$/i.test(raw);
  const simpleHalfHr = /^30\s*mins?\s*\(0\.5\s*hours?\)$/i.test(raw);
  if (s.includes('day') || s.includes('రోజు')) {
    const match = s.match(/\d+(?:\.\d+)?/);
    const num = match ? Math.max(1, Math.round(parseFloat(match[0]))) : 1;
    return { unit: 'days', value: num, isCustomText: !simpleHourDay };
  }
  if (s.includes('min') && !s.includes('hour')) {
    const mins = parseFloat(s.replace(/[^\d.]/g, ''));
    if (Number.isFinite(mins) && mins > 0) {
      return { unit: 'hours', value: Math.round((mins / 60) * 2) / 2, isCustomText: false };
    }
  }
  const match = s.match(/\d+(?:\.\d+)?/);
  if (!match) return { unit: 'hours', value: '', isCustomText: true };
  const num = parseFloat(match[0]);
  return {
    unit: 'hours',
    value: Number.isFinite(num) && num > 0 ? num : '',
    isCustomText: !(simpleHourDay || simpleHalfHr)
  };
}

export function formatDurationPair(rawVal, unit = 'hours') {
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num <= 0) {
    return { duration: '', durationTe: '' };
  }
  if (unit === 'days') {
    const days = Math.max(1, Math.round(num));
    if (days === 1) {
      return { duration: '1 Day', durationTe: '1 రోజు' };
    }
    return { duration: `${days} Days`, durationTe: `${days} రోజులు` };
  }
  const rounded = Math.round(num * 2) / 2;
  if (rounded === 0.5) {
    return { duration: '30 Mins (0.5 Hours)', durationTe: '30 నిమిషాలు (0.5 గంట)' };
  }
  if (rounded === 1) {
    return { duration: '1 Hour', durationTe: '1 గంట' };
  }
  return { duration: `${rounded} Hours`, durationTe: `${rounded} గంటలు` };
}

export default function AdminDurationField({
  valueEn = '',
  valueTe = '',
  onChange,
  label
}) {
  const { isEn, pick } = useAdminI18n();
  const parsed = parseDurationInfo(valueEn);
  const [unit, setUnit] = useState(parsed.unit);
  const [manualMode, setManualMode] = useState(parsed.isCustomText);

  useEffect(() => {
    if (valueEn) {
      const nextParsed = parseDurationInfo(valueEn);
      setUnit(nextParsed.unit);
      if (nextParsed.isCustomText) {
        setManualMode(true);
      }
    }
  }, [valueEn]);

  const currentNum = parsed.value === '' ? 0 : Number(parsed.value);
  const stepSize = unit === 'days' ? 1 : 0.5;

  const emitDuration = (nextVal, nextUnit = unit) => {
    if (!onChange) return;
    if (nextVal === '' || Number(nextVal) <= 0) {
      onChange({ duration: '', durationTe: '' });
      return;
    }
    onChange(formatDurationPair(nextVal, nextUnit));
  };

  const handleUnitSwitch = (nextUnit) => {
    setUnit(nextUnit);
    const fallbackVal = nextUnit === 'days' ? Math.max(1, Math.round(currentNum || 1)) : (currentNum || 1);
    emitDuration(fallbackVal, nextUnit);
  };

  const stepBy = (delta) => {
    const base = currentNum > 0 ? currentNum : 1;
    if (unit === 'days') {
      const next = Math.max(1, Math.min(365, Math.round(base + delta)));
      emitDuration(next, 'days');
    } else {
      const next = Math.max(0.5, Math.min(24, Math.round((base + delta) * 2) / 2));
      emitDuration(next, 'hours');
    }
  };

  const allPresets = [...HOUR_PRESETS, ...DAY_PRESETS];
  const matchedPreset = manualMode
    ? 'manual'
    : (allPresets.some((p) => p.unit === parsed.unit && p.value === currentNum)
        ? `${parsed.unit}:${currentNum}`
        : '');

  return (
    <div className="admin-form-group">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <label style={{ margin: 0 }}>{label || pick('Duration (Hours or Days):', 'సమయం (గంటలు లేదా రోజులు):')}</label>
        <button
          type="button"
          className="admin-btn admin-btn-sm admin-btn-secondary"
          onClick={() => setManualMode((prev) => !prev)}
          style={{ fontSize: '0.76rem', padding: '3px 10px' }}
        >
          {manualMode
            ? pick('Use Presets / Stepper', 'ప్రీసెట్స్ వాడండి')
            : pick('✏️ Enter Manually', '✏️ స్వయంగా టైప్ చేయండి')}
        </button>
      </div>

      {manualMode ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          <input
            type="text"
            value={valueEn}
            onChange={(e) => {
              const nextEn = e.target.value;
              if (onChange) {
                onChange({ duration: nextEn, durationTe: valueTe || nextEn });
              }
            }}
            placeholder={pick('English (e.g. 2–3 Hours, Full Day, 11 Days)', 'ఇంగ్లీష్ (ఉదా: 2–3 Hours, Full Day)')}
            className="admin-input"
            style={{ margin: 0 }}
          />
          <input
            type="text"
            value={valueTe}
            onChange={(e) => {
              const nextTe = e.target.value;
              if (onChange) {
                onChange({ duration: valueEn, durationTe: nextTe });
              }
            }}
            placeholder={pick('Telugu (optional, e.g. 2–3 గంటలు)', 'తెలుగు (ఐచ్ఛికం, ఉదా: 2–3 గంటలు)')}
            className="admin-input"
            style={{ margin: 0 }}
          />
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={matchedPreset}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === 'manual') {
                setManualMode(true);
                return;
              }
              if (!raw) {
                emitDuration('', unit);
                return;
              }
              const [pUnit, pVal] = raw.split(':');
              setUnit(pUnit);
              emitDuration(Number(pVal), pUnit);
            }}
            className="admin-input"
            style={{ flex: '1 1 200px', margin: 0 }}
          >
            <option value="">{pick('-- Select Hours / Days --', '-- గంటలు / రోజులు ఎంచుకోండి --')}</option>
            <optgroup label={pick('Hours (30-min steps)', 'గంటలు')}>
              {HOUR_PRESETS.map((p) => (
                <option key={`h-${p.value}`} value={`hours:${p.value}`}>
                  {isEn ? p.labelEn : p.labelTe}
                </option>
              ))}
            </optgroup>
            <optgroup label={pick('Days', 'రోజులు')}>
              {DAY_PRESETS.map((p) => (
                <option key={`d-${p.value}`} value={`days:${p.value}`}>
                  {isEn ? p.labelEn : p.labelTe}
                </option>
              ))}
            </optgroup>
            <option value="manual">{pick('✏️ Custom / Enter Manually...', '✏️ స్వయంగా టైప్ చేయండి...')}</option>
          </select>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-secondary"
              onClick={() => stepBy(-stepSize)}
              title={unit === 'days' ? pick('Decrease by 1 day', '1 రోజు తగ్గించండి') : pick('Decrease by 30 mins (0.5 hr)', '30 నిమిషాలు తగ్గించండి')}
            >
              − {stepSize}
            </button>
            <input
              type="number"
              min={unit === 'days' ? '1' : '0.5'}
              max={unit === 'days' ? '365' : '24'}
              step={stepSize}
              value={parsed.value === '' ? '' : parsed.value}
              onChange={(e) => emitDuration(e.target.value, unit)}
              placeholder={unit === 'days' ? '1' : '1.5'}
              className="admin-input"
              style={{ width: 72, margin: 0, textAlign: 'center', fontWeight: 700 }}
            />
            <button
              type="button"
              className="admin-btn admin-btn-sm admin-btn-secondary"
              onClick={() => stepBy(stepSize)}
              title={unit === 'days' ? pick('Increase by 1 day', '1 రోజు పెంచండి') : pick('Increase by 30 mins (0.5 hr)', '30 నిమిషాలు పెంచండి')}
            >
              + {stepSize}
            </button>
            <select
              value={unit}
              onChange={(e) => handleUnitSwitch(e.target.value)}
              className="admin-input"
              style={{
                width: 'auto',
                margin: 0,
                padding: '6px 10px',
                background: '#FFF8E9',
                borderColor: '#DCCB9B',
                fontSize: '0.84rem',
                fontWeight: 700,
                color: '#073B2A'
              }}
            >
              <option value="hours">{pick('Hours', 'గంటలు')}</option>
              <option value="days">{pick('Days', 'రోజులు')}</option>
            </select>
          </div>
        </div>
      )}
      {valueEn && (
        <div style={{ fontSize: '0.78rem', color: '#4F6354', marginTop: 4 }}>
          {pick('Saved display:', 'సేవ్ అయిన సమయం:')} <strong>{valueEn}</strong>
          {valueTe && valueTe !== valueEn ? ` (${valueTe})` : ''}
        </div>
      )}
    </div>
  );
}
