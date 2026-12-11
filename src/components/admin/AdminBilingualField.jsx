import React, { useEffect, useRef, useState } from 'react';
import { translateText } from '../../utils/adminTranslator';
import { useAdminI18n } from '../../utils/adminI18n';

/**
 * Professional bilingual input/textarea pair with automatic English <-> Telugu translation.
 * - Typing in English auto-translates to Telugu (unless Telugu was manually customized, or via quick button).
 * - Typing in Telugu auto-translates to English (unless English was manually customized, or via quick button).
 * - Both fields remain 100% editable by the admin at any time.
 */
export default function AdminBilingualField({
  labelEn,
  labelTe,
  valueEn = '',
  valueTe = '',
  onChangeEn,
  onChangeTe,
  multiline = false,
  rows = 3,
  requiredEn = false,
  requiredTe = false,
  placeholderEn = '',
  placeholderTe = ''
}) {
  const { pick } = useAdminI18n();
  const [translatingDir, setTranslatingDir] = useState(null); // 'en-te' | 'te-en' | null
  const timerRef = useRef(null);
  const manualEditRef = useRef({ en: false, te: false });
  const lastAutoRef = useRef({ en: valueEn, te: valueTe });
  const onChangeEnRef = useRef(onChangeEn);
  const onChangeTeRef = useRef(onChangeTe);
  onChangeEnRef.current = onChangeEn;
  onChangeTeRef.current = onChangeTe;

  // Reset manual-edit lock when switching to a different item (both values cleared or replaced externally)
  useEffect(() => {
    if (!valueEn && !valueTe) {
      manualEditRef.current = { en: false, te: false };
    }
  }, [valueEn, valueTe]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const runTranslate = async (sourceText, from, to) => {
    const trimmed = String(sourceText || '').trim();
    if (!trimmed) return;
    const dir = `${from}-${to}`;
    setTranslatingDir(dir);
    try {
      const translated = await translateText(trimmed, from, to);
      if (translated) {
        if (to === 'te') {
          lastAutoRef.current.te = translated;
          manualEditRef.current.te = false;
          onChangeTeRef.current(translated);
        } else {
          lastAutoRef.current.en = translated;
          manualEditRef.current.en = false;
          onChangeEnRef.current(translated);
        }
      }
    } finally {
      setTranslatingDir(null);
    }
  };

  const handleEnChange = (nextVal) => {
    manualEditRef.current.en = true;
    onChangeEn(nextVal);

    if (timerRef.current) clearTimeout(timerRef.current);
    const canAutoFillTe = !valueTe || !manualEditRef.current.te || valueTe === lastAutoRef.current.te;
    if (canAutoFillTe && String(nextVal).trim()) {
      timerRef.current = setTimeout(() => {
        runTranslate(nextVal, 'en', 'te');
      }, 650);
    }
  };

  const handleTeChange = (nextVal) => {
    manualEditRef.current.te = true;
    onChangeTe(nextVal);

    if (timerRef.current) clearTimeout(timerRef.current);
    const canAutoFillEn = !valueEn || !manualEditRef.current.en || valueEn === lastAutoRef.current.en;
    if (canAutoFillEn && String(nextVal).trim()) {
      timerRef.current = setTimeout(() => {
        runTranslate(nextVal, 'te', 'en');
      }, 650);
    }
  };

  const InputTag = multiline ? 'textarea' : 'input';
  const extraProps = multiline ? { rows } : { type: 'text' };

  return (
    <div className={multiline ? 'admin-bilingual-stack' : 'admin-form-row'}>
      <div className="admin-form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label style={{ margin: 0 }}>{labelEn}</label>
          <button
            type="button"
            onClick={() => runTranslate(valueEn, 'en', 'te')}
            disabled={!String(valueEn || '').trim() || translatingDir === 'en-te'}
            title="Translate English → Telugu"
            style={{
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: 6,
              border: '1px solid #C9972D',
              background: '#FFF8E9',
              color: '#073B2A',
              cursor: String(valueEn || '').trim() ? 'pointer' : 'not-allowed',
              fontWeight: 600
            }}
          >
            {translatingDir === 'en-te' ? pick('Translating...', 'అనువదిస్తోంది...') : pick('⇄ To తెలుగు', '⇄ తెలుగులోకి')}
          </button>
        </div>
        <InputTag
          {...extraProps}
          value={valueEn || ''}
          onChange={(e) => handleEnChange(e.target.value)}
          required={requiredEn}
          placeholder={placeholderEn}
          className="admin-input"
        />
      </div>

      <div className="admin-form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <label style={{ margin: 0 }}>{labelTe}</label>
          <button
            type="button"
            onClick={() => runTranslate(valueTe, 'te', 'en')}
            disabled={!String(valueTe || '').trim() || translatingDir === 'te-en'}
            title="Translate Telugu → English"
            style={{
              fontSize: '0.75rem',
              padding: '2px 8px',
              borderRadius: 6,
              border: '1px solid #C9972D',
              background: '#FFF8E9',
              color: '#073B2A',
              cursor: String(valueTe || '').trim() ? 'pointer' : 'not-allowed',
              fontWeight: 600
            }}
          >
            {translatingDir === 'te-en' ? pick('Translating...', 'అనువదిస్తోంది...') : pick('⇄ To English', '⇄ ఆంగ్లంలోకి')}
          </button>
        </div>
        <InputTag
          {...extraProps}
          value={valueTe || ''}
          onChange={(e) => handleTeChange(e.target.value)}
          required={requiredTe}
          placeholder={placeholderTe}
          className="admin-input"
        />
      </div>
    </div>
  );
}
