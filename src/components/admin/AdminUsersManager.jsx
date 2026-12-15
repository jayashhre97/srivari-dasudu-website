import React, { useEffect, useState } from 'react';
import {
  MASTER_ADMIN_EMAIL,
  addOrUpdateAdminUser,
  deleteAdminUser,
  getStoredAdminUsers,
  syncAdminUsersFromCloud
} from '../../utils/adminAuthService';
import { useAdminI18n } from '../../utils/adminI18n';

const EMPTY_FORM = {
  id: '',
  name: '',
  email: '',
  role: 'Admin',
  password: '',
  confirmPassword: '',
  active: true
};

export default function AdminUsersManager() {
  const { label, pick } = useAdminI18n();
  const [admins, setAdmins] = useState(getStoredAdminUsers);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    syncAdminUsersFromCloud().then(setAdmins);
  }, []);

  const openAddForm = () => {
    setEditingId('');
    setForm(EMPTY_FORM);
    setError('');
    setFormOpen(true);
  };

  const openInlineEdit = (admin) => {
    if (editingId === admin.id) {
      setEditingId('');
      return;
    }
    setFormOpen(false);
    setError('');
    setEditingId(admin.id);
    setForm({
      id: admin.id,
      name: admin.name || '',
      email: admin.email || '',
      role: admin.role || 'Admin',
      password: '',
      confirmPassword: '',
      active: admin.active !== false
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim()) {
      setError(pick('Please enter an email address.', 'దయచేసి ఇమెయిల్ నమోదు చేయండి.'));
      return;
    }
    if (!editingId && form.password.length < 6) {
      setError(pick('Password must be at least 6 characters.', 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.'));
      return;
    }
    if (form.password && form.password !== form.confirmPassword) {
      setError(pick('Passwords do not match.', 'పాస్‌వర్డ్‌లు సరిపోలడం లేదు.'));
      return;
    }

    setSaving(true);
    try {
      const next = await addOrUpdateAdminUser({
        id: editingId || undefined,
        name: form.name,
        email: form.email,
        role: form.role,
        password: form.password,
        active: form.active
      });
      setAdmins(next);
      setFormOpen(false);
      setEditingId('');
      setForm(EMPTY_FORM);
      setStatusMsg(pick('Admin saved!', 'అడ్మిన్ సేవ్ చేయబడింది!'));
      setTimeout(() => setStatusMsg(''), 3000);
    } catch (err) {
      setError(err?.message || pick('Could not save admin.', 'అడ్మిన్‌ను సేవ్ చేయడం సాధ్యం కాలేదు.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (admin) => {
    const next = await addOrUpdateAdminUser({
      ...admin,
      active: admin.active === false
    });
    setAdmins(next);
    setStatusMsg(pick('Admin status updated.', 'అడ్మిన్ స్థితి నవీకరించబడింది.'));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleDelete = async (admin) => {
    if (!window.confirm(pick(`Remove admin access for ${admin.email}?`, `${admin.email} కోసం అడ్మిన్ యాక్సెస్ తొలగించాలా?`))) {
      return;
    }
    const next = await deleteAdminUser(admin.id);
    setAdmins(next);
    if (editingId === admin.id) setEditingId('');
    setStatusMsg(pick('Admin removed.', 'అడ్మిన్ తొలగించబడింది.'));
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const renderForm = (isEdit) => (
    <form onSubmit={handleSave} className="admin-form-card">
      <h3>{isEdit ? pick('Edit Admin User', 'అడ్మిన్‌ను సవరించండి') : pick('Add New Admin User', 'కొత్త అడ్మిన్‌ను జోడించండి')}</h3>
      {error && <div className="admin-error-msg" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="admin-form-row">
        <div className="admin-form-group">
          <label>{pick('Full Name:', 'పూర్తి పేరు:')}</label>
          <input
            type="text"
            className="admin-input"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder={pick('e.g. Sri Ram Sharma', 'ఉదా: శ్రీ రామ్ శర్మ')}
            required
          />
        </div>
        <div className="admin-form-group">
          <label>{pick('Login Email:', 'లాగిన్ ఇమెయిల్:')}</label>
          <input
            type="email"
            className="admin-input"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            placeholder="name@example.com"
            required
            disabled={isEdit}
          />
        </div>
      </div>

      <div className="admin-form-row">
        <div className="admin-form-group">
          <label>{pick('Role:', 'పాత్ర:')}</label>
          <select
            className="admin-input"
            value={form.role}
            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
          >
            <option value="Admin">Admin</option>
            <option value="Priest / Coordinator">Priest / Coordinator</option>
            <option value="Editor">Content Editor</option>
          </select>
        </div>
        <div className="admin-form-group">
          <label>{pick('Account Status:', 'ఖాతా స్థితి:')}</label>
          <select
            className="admin-input"
            value={form.active ? 'active' : 'disabled'}
            onChange={(e) => setForm((p) => ({ ...p, active: e.target.value === 'active' }))}
          >
            <option value="active">{pick('Active (Can Login)', 'యాక్టివ్')}</option>
            <option value="disabled">{pick('Disabled', 'నిలిపివేయబడింది')}</option>
          </select>
        </div>
      </div>

      <div className="admin-form-row">
        <div className="admin-form-group">
          <label>
            {isEdit
              ? pick('New Password (leave blank to keep current):', 'కొత్త పాస్‌వర్డ్ (మార్చకపోతే ఖాళీగా ఉంచండి):')
              : pick('Password (min 6 characters):', 'పాస్‌వర్డ్ (కనీసం 6 అక్షరాలు):')}
          </label>
          <input
            type={showPass ? 'text' : 'password'}
            className="admin-input"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            required={!isEdit}
            placeholder="••••••••"
          />
        </div>
        <div className="admin-form-group">
          <label>{pick('Confirm Password:', 'పాస్‌వర్డ్ నిర్ధారించండి:')}</label>
          <input
            type={showPass ? 'text' : 'password'}
            className="admin-input"
            value={form.confirmPassword}
            onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))}
            required={!isEdit || Boolean(form.password)}
            placeholder="••••••••"
          />
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showPass}
            onChange={(e) => setShowPass(e.target.checked)}
          />
          <span>{pick('Show password', 'పాస్‌వర్డ్ చూపించు')}</span>
        </label>
      </div>

      <div className="admin-form-btns">
        <button type="submit" className="admin-btn admin-btn-success" disabled={saving}>
          {saving ? pick('Saving...', 'సేవ్ అవుతోంది...') : label('save')}
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          onClick={() => {
            setFormOpen(false);
            setEditingId('');
            setError('');
          }}
        >
          {label('cancel')}
        </button>
      </div>
    </form>
  );

  return (
    <div className="admin-section-container">
      <div className="admin-actions-bar">
        <button type="button" className="admin-btn admin-btn-primary" onClick={openAddForm}>
          + {pick('Add New Admin', 'కొత్త అడ్మిన్‌ను జోడించండి')}
        </button>
        {statusMsg && <span className="admin-status-badge">{statusMsg}</span>}
      </div>

      {formOpen && !editingId && renderForm(false)}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>{pick('Name', 'పేరు')}</th>
              <th>{pick('Email', 'ఇమెయిల్')}</th>
              <th>{pick('Role', 'పాత్ర')}</th>
              <th>{pick('Status', 'స్థితి')}</th>
              <th>{label('actions')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Primary Admin</strong></td>
              <td><code>{MASTER_ADMIN_EMAIL}</code></td>
              <td><span className="admin-tag">Master Admin</span></td>
              <td>
                <span className="admin-tag" style={{ background: '#dcfce7', color: '#166534' }}>
                  ✓ {pick('Active', 'యాక్టివ్')}
                </span>
              </td>
              <td>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {pick('Protected Account', 'రక్షిత ఖాతా')}
                </span>
              </td>
            </tr>

            {admins.map((adm) => {
              const isActive = adm.active !== false;
              return (
                <React.Fragment key={adm.id}>
                  <tr>
                    <td><strong>{adm.name}</strong></td>
                    <td><code>{adm.email}</code></td>
                    <td><span className="admin-tag">{adm.role || 'Admin'}</span></td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(adm)}
                        className="admin-btn admin-btn-sm"
                        style={{
                          background: isActive ? '#dcfce7' : '#fee2e2',
                          color: isActive ? '#166534' : '#991b1b',
                          borderColor: isActive ? '#86efac' : '#fca5a5'
                        }}
                      >
                        {isActive ? `✓ ${pick('Active', 'యాక్టివ్')}` : `✕ ${pick('Disabled', 'నిలిపివేయబడింది')}`}
                      </button>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm"
                        onClick={() => openInlineEdit(adm)}
                      >
                        {editingId === adm.id ? pick('Close', 'మూసివేయండి') : label('edit')}
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-sm admin-btn-danger"
                        style={{ marginLeft: 6 }}
                        onClick={() => handleDelete(adm)}
                      >
                        {label('delete')}
                      </button>
                    </td>
                  </tr>
                  {editingId === adm.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={5}>{renderForm(true)}</td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
