import React, { useState } from 'react';
import {
  getKamyamuSamagriForAdmin,
  resetKamyamuSamagriForHomam,
  saveKamyamuSamagriForHomam
} from '../../data/kamyamuSamagriData';
import { useAdminI18n } from '../../utils/adminI18n';
import AdminBilingualField from './AdminBilingualField';

const SAMAGRI_GROUPS = [
  { key: 'main', labelEn: '1. Main Pooja & Homa Items', labelTe: '1. ప్రధాన పూజా & హోమ సామగ్రి' },
  { key: 'fresh', labelEn: '2. Fresh Items', labelTe: '2. తాజా వస్తువులు' },
  { key: 'home', labelEn: '3. Items to Arrange at Home', labelTe: '3. ఇంట్లో సమకూర్చేవి' }
];

export default function AdminKamyamuSamagri({ homam, onClose, onSaved }) {
  const { label, pick } = useAdminI18n();
  const [samagri, setSamagri] = useState(() => {
    const base = getKamyamuSamagriForAdmin(homam);
    return {
      titleEn: base.titleEn || `${homam.name} — Pooja Samagri`,
      titleTe: base.titleTe || `${homam.teluguName || homam.name} — పూజా సామగ్రి`,
      sourcePage: base.sourcePage || 'Custom',
      main: [...(base.main || [])],
      fresh: [...(base.fresh || [])],
      home: [...(base.home || [])]
    };
  });
  const [activeGroup, setActiveGroup] = useState('main');
  const [editingIdx, setEditingIdx] = useState(null); // null = not editing, -1 = adding new, >=0 = editing index
  const [draftItem, setDraftItem] = useState({ nameEn: '', nameTe: '', qty: '' });
  const [saving, setSaving] = useState(false);

  const currentList = samagri[activeGroup] || [];

  const startAdd = () => {
    setEditingIdx(-1);
    setDraftItem({ nameEn: '', nameTe: '', qty: '' });
  };

  const startEdit = (idx) => {
    const target = currentList[idx];
    setEditingIdx(idx);
    setDraftItem({
      nameEn: target.nameEn || '',
      nameTe: target.nameTe || '',
      qty: target.qty || ''
    });
  };

  const applyDraft = (e) => {
    e.preventDefault();
    if (!draftItem.nameEn.trim() && !draftItem.nameTe.trim()) return;
    const clean = {
      nameEn: draftItem.nameEn.trim() || draftItem.nameTe.trim(),
      nameTe: draftItem.nameTe.trim() || draftItem.nameEn.trim(),
      qty: draftItem.qty.trim() || '1'
    };
    const nextList = [...currentList];
    if (editingIdx === -1) {
      nextList.push(clean);
    } else if (editingIdx !== null && editingIdx >= 0) {
      nextList[editingIdx] = clean;
    }
    setSamagri((prev) => ({ ...prev, [activeGroup]: nextList }));
    setEditingIdx(null);
    setDraftItem({ nameEn: '', nameTe: '', qty: '' });
  };

  const deleteItem = (idx) => {
    const nextList = currentList.filter((_, i) => i !== idx);
    setSamagri((prev) => ({ ...prev, [activeGroup]: nextList }));
    if (editingIdx === idx) {
      setEditingIdx(null);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    await saveKamyamuSamagriForHomam(homam, samagri);
    setSaving(false);
    if (onSaved) onSaved();
  };

  const handleReset = async () => {
    if (!window.confirm(pick('Reset Pooja Samagri to default PDF list?', 'పూజా సామగ్రిని డిఫాల్ట్ జాబితాకు రీసెట్ చేయాలా?'))) {
      return;
    }
    const def = await resetKamyamuSamagriForHomam(homam);
    if (def) {
      setSamagri({
        titleEn: def.titleEn || `${homam.name} — Pooja Samagri`,
        titleTe: def.titleTe || `${homam.teluguName || homam.name} — పూజా సామగ్రి`,
        sourcePage: def.sourcePage || 'Default',
        main: [...(def.main || [])],
        fresh: [...(def.fresh || [])],
        home: [...(def.home || [])]
      });
    }
    setEditingIdx(null);
    if (onSaved) onSaved('reset');
  };

  return (
    <div className="admin-form-card" style={{ marginBottom: 22, border: '1.5px solid #C9972D' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0 }}>
            📋 {pick('Pooja Samagri Checklist', 'పూజా సామగ్రి జాబితా')} — {homam.name}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#4F6354' }}>
            {pick(
              'Add, edit, or remove Samagri items for this Homam. Changes appear immediately in the booking Samagri popup.',
              'ఈ హోమం కోసం సామగ్రి వస్తువులను జోడించండి, సవరించండి లేదా తొలగించండి.'
            )}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={handleReset}>
            {pick('Reset Default', 'డిఫాల్ట్ రీసెట్')}
          </button>
          <button type="button" className="admin-btn admin-btn-success admin-btn-sm" disabled={saving} onClick={handleSaveAll}>
            {saving ? label('saving') : pick('Save Samagri', 'సామగ్రి సేవ్ చేయండి')}
          </button>
          <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={onClose}>
            {pick('Close', 'మూసివేయండి')}
          </button>
        </div>
      </div>

      {/* Category Group Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {SAMAGRI_GROUPS.map((g) => {
          const active = activeGroup === g.key;
          const count = (samagri[g.key] || []).length;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => { setActiveGroup(g.key); setEditingIdx(null); }}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                border: active ? '1.5px solid #073B2A' : '1px solid #DCCB9B',
                background: active ? '#073B2A' : '#FFF8E9',
                color: active ? '#FFF8E9' : '#073B2A',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              {pick(g.labelEn, g.labelTe)} ({count})
            </button>
          );
        })}
      </div>

      <div style={{ marginBottom: 12 }}>
        <button type="button" className="admin-btn admin-btn-primary admin-btn-sm" onClick={startAdd}>
          + {pick('Add Samagri Item', 'సామగ్రి వస్తువు జోడించండి')}
        </button>
      </div>

      {/* Add / Edit Item Form */}
      {editingIdx !== null && (
        <form
          onSubmit={applyDraft}
          style={{
            padding: 14,
            marginBottom: 14,
            background: '#FFFDF8',
            border: '1px solid #DCCB9B',
            borderRadius: 10
          }}
        >
          <AdminBilingualField
            labelEn={pick('Item Name (English):', 'వస్తువు పేరు (ఆంగ్లం):')}
            labelTe={pick('Item Name (Telugu):', 'వస్తువు పేరు (తెలుగు):')}
            valueEn={draftItem.nameEn}
            valueTe={draftItem.nameTe}
            onChangeEn={(v) => setDraftItem((p) => ({ ...p, nameEn: v }))}
            onChangeTe={(v) => setDraftItem((p) => ({ ...p, nameTe: v }))}
            requiredEn
          />

          <div className="admin-form-group" style={{ maxWidth: 260 }}>
            <label>{pick('Quantity (e.g. 1 kg, 2 packets):', 'పరిమాణం (ఉదా: 1 కి, 2 ప్యా):')}</label>
            <input
              type="text"
              value={draftItem.qty}
              onChange={(e) => setDraftItem((p) => ({ ...p, qty: e.target.value }))}
              placeholder="e.g. 1 kg"
              required
              className="admin-input"
            />
          </div>

          <div className="admin-form-btns">
            <button type="submit" className="admin-btn admin-btn-success admin-btn-sm">
              {editingIdx === -1 ? pick('Add to List', 'జాబితాలో చేర్చండి') : pick('Update Item', 'అప్‌డేట్ చేయండి')}
            </button>
            <button type="button" className="admin-btn admin-btn-secondary admin-btn-sm" onClick={() => setEditingIdx(null)}>
              {label('cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Items Table */}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: 44 }}>#</th>
              <th>{pick('Item Name (English)', 'పేరు (ఆంగ్లం)')}</th>
              <th>{pick('Item Name (Telugu)', 'పేరు (తెలుగు)')}</th>
              <th style={{ width: 130 }}>{pick('Quantity', 'పరిమాణం')}</th>
              <th style={{ width: 150 }}>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {currentList.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', color: '#666' }}>
                  {pick('No items in this section yet.', 'ఈ విభాగంలో ఇంకా వస్తువులు లేవు.')}
                </td>
              </tr>
            ) : (
              currentList.map((row, idx) => (
                <tr key={`${activeGroup}-${idx}`}>
                  <td>{idx + 1}</td>
                  <td><strong>{row.nameEn}</strong></td>
                  <td>{row.nameTe}</td>
                  <td><span className="admin-tag">{row.qty}</span></td>
                  <td>
                    <button type="button" className="admin-btn admin-btn-sm" onClick={() => startEdit(idx)}>
                      {label('edit')}
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-sm admin-btn-danger"
                      style={{ marginLeft: 6 }}
                      onClick={() => deleteItem(idx)}
                    >
                      {label('delete')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
