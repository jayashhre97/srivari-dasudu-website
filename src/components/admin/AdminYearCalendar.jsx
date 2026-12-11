import React, { useMemo, useState } from 'react';
import { formatHavanamDate, getTodayIsoDate } from '../../utils/havanamDates';
import { useAdminI18n } from '../../utils/adminI18n';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function AdminYearCalendar({
  havanamName,
  selectedDates = [],
  onChange,
  onSave,
  onClose
}) {
  const { pick } = useAdminI18n();
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const currentYear = Number(todayIso.slice(0, 4));
  const [year, setYear] = useState(currentYear);

  const selectedSet = useMemo(() => new Set(selectedDates), [selectedDates]);
  const upcomingDates = useMemo(
    () => selectedDates.filter((d) => d >= todayIso).sort(),
    [selectedDates, todayIso]
  );

  const toggleDate = (iso) => {
    const next = new Set(selectedSet);
    if (next.has(iso)) {
      next.delete(iso);
    } else {
      next.add(iso);
    }
    onChange([...next].sort());
  };

  const clearExpired = () => {
    onChange(selectedDates.filter((d) => d >= todayIso).sort());
  };

  const clearYear = () => {
    const prefix = `${year}-`;
    onChange(selectedDates.filter((d) => !d.startsWith(prefix)).sort());
  };

  return (
    <div className="admin-form-card" style={{ marginBottom: 20, border: '1.5px solid #C9972D' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0 }}>
            📅 {pick('Yearly Havanam Calendar', 'వార్షిక హవన క్యాలెండర్')} — {havanamName}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#4F6354' }}>
            {pick(
              'Click dates in any month to schedule this Havanam. Only upcoming dates will be shown to devotees.',
              'ఏ నెలలోనైనా తేదీలను క్లిక్ చేసి హవన తేదీలను ఎంచుకోండి. భక్తులకు రాబోయే తేదీలు మాత్రమే కనిపిస్తాయి.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="admin-btn admin-btn-sm admin-btn-secondary"
            onClick={() => setYear((y) => y - 1)}
          >
            ◀ {year - 1}
          </button>
          <strong style={{ fontSize: '1.05rem', minWidth: 54, textAlign: 'center', color: '#073B2A' }}>
            {year}
          </strong>
          <button
            type="button"
            className="admin-btn admin-btn-sm admin-btn-secondary"
            onClick={() => setYear((y) => y + 1)}
          >
            {year + 1} ▶
          </button>
        </div>
      </div>

      {/* Selected Upcoming Dates Preview */}
      <div style={{ marginBottom: 16, padding: '10px 12px', background: '#FFF8E9', border: '1px solid #DCCB9B', borderRadius: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: upcomingDates.length ? 8 : 0 }}>
          <strong style={{ fontSize: '0.88rem', color: '#073B2A' }}>
            {pick(`Upcoming Selected Dates (${upcomingDates.length})`, `రాబోయే ఎంచుకున్న తేదీలు (${upcomingDates.length})`)}
          </strong>
          <div style={{ display: 'flex', gap: 8 }}>
            {selectedDates.some((d) => d < todayIso) && (
              <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" onClick={clearExpired}>
                {pick('Remove Expired', 'పాత తేదీలు తొలగించండి')}
              </button>
            )}
            <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" onClick={clearYear}>
              {pick(`Clear ${year}`, `${year} క్లియర్`)}
            </button>
          </div>
        </div>
        {upcomingDates.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {upcomingDates.map((iso) => (
              <button
                key={iso}
                type="button"
                onClick={() => toggleDate(iso)}
                title={pick('Click to remove', 'తొలగించడానికి క్లిక్ చేయండి')}
                style={{
                  padding: '3px 9px',
                  borderRadius: 999,
                  border: '1px solid #C9972D',
                  background: '#073B2A',
                  color: '#FFF8E9',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {formatHavanamDate(iso)} ✕
              </button>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: '0.82rem', color: '#666' }}>
            {pick('No upcoming dates selected yet.', 'ఇంకా రాబోయే తేదీలు ఎంచుకోలేదు.')}
          </div>
        )}
      </div>

      {/* 12-Month Calendar Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
          gap: 12
        }}
      >
        {MONTHS.map((monthName, monthIndex) => {
          const firstDay = new Date(year, monthIndex, 1).getDay();
          const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
          const cells = [];
          for (let i = 0; i < firstDay; i += 1) cells.push(null);
          for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

          return (
            <div
              key={monthName}
              style={{
                border: '1px solid #DCCB9B',
                borderRadius: 10,
                padding: 10,
                background: '#FFFEFA'
              }}
            >
              <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.9rem', color: '#073B2A', marginBottom: 6 }}>
                {monthName} {year}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center', fontSize: '0.72rem', color: '#666', fontWeight: 600, marginBottom: 4 }}>
                {WEEKDAYS.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
                {cells.map((day, idx) => {
                  if (!day) return <div key={`e-${idx}`} />;
                  const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = selectedSet.has(iso);
                  const isPast = iso < todayIso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => toggleDate(iso)}
                      style={{
                        height: 26,
                        borderRadius: 6,
                        border: isSelected ? '1px solid #C9972D' : '1px solid transparent',
                        background: isSelected ? '#073B2A' : isPast ? '#f3f3f3' : '#fff',
                        color: isSelected ? '#FFF8E9' : isPast ? '#aaa' : '#183C2A',
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '0.75rem',
                        cursor: 'pointer'
                      }}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {onSave && (
        <div className="admin-form-btns" style={{ marginTop: 16 }}>
          <button type="button" className="admin-btn admin-btn-success" onClick={onSave}>
            {pick('Save Havanam Dates', 'హవన తేదీలను సేవ్ చేయండి')}
          </button>
          {onClose && (
            <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
              {pick('Close', 'మూసివేయండి')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
