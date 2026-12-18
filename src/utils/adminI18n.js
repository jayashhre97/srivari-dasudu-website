import { useLanguage } from '../context/LanguageContext';

export const ADMIN_LABELS = {
  adminPanel: { en: '🙏 Admin Panel', te: '🙏 అడ్మిన్ ప్యానెల్' },
  viewWebsite: { en: 'View Website', te: 'వెబ్‌సైట్ చూడండి' },
  signOut: { en: 'Sign Out', te: 'లాగ్ అవుట్' },
  save: { en: 'Save', te: 'సేవ్ చేయండి' },
  cancel: { en: 'Cancel', te: 'రద్దు చేయండి' },
  edit: { en: 'Edit', te: 'సవరించండి' },
  delete: { en: 'Delete', te: 'తొలగించండి' },
  saving: { en: 'Saving...', te: 'సేవ్ అవుతోంది...' },
  saved: { en: 'Saved successfully!', te: 'విజయవంతంగా సేవ్ అయింది!' },
  actions: { en: 'Actions', te: 'చర్యలు' },
  image: { en: 'Image', te: 'చిత్రం' },
  price: { en: 'Price (₹)', te: 'ధర (₹)' },
  sections: {
    'bookings-dashboard': { en: 'Bookings Dashboard', te: 'బుకింగ్స్ డ్యాష్‌బోర్డ్' },
    analytics: { en: 'Visitor Analytics', te: 'సందర్శకుల గణాంకాలు' },
    'recent-activities': { en: 'Recent Activities', te: 'ఇటీవలి కార్యక్రమాలు' },
    'spiritual-activities': { en: 'Spiritual Activities', te: 'ఆధ్యాత్మిక కార్యక్రమాలు' },
    kynkara: { en: 'Kynkara Prasadams', te: 'కైంకర్య ప్రసాదాలు' },
    kamyamu: { en: 'Kamyamu Homams', te: 'కామ్య హోమాలు' },
    smartam: { en: 'Smartam Functions', te: 'స్మార్త కార్యక్రమాలు' },
    'pitru-seva': { en: 'Pitru Seva', te: 'పితృ సేవ' },
    'smarta-seva': { en: 'Samuhika Havanalu', te: 'సామూహిక హవనాలు' },
    remedies: { en: 'Remedies', te: 'పరిహారాలు' },
    muhurtham: { en: 'Muhurthams', te: 'శుభ ముహూర్తాలు' },
    goseva: { en: 'Gouseva', te: 'గోసేవ' },
    'vedic-school': { en: 'Vedic School', te: 'వేద పాఠశాల' },
    contact: { en: 'Contact Info', te: 'సంప్రదింపు వివరాలు' },
    'manage-admins': { en: 'Manage Admins', te: 'అడ్మిన్లను నిర్వహించండి' },
    payments: { en: 'Payments & Proofs', te: 'చెల్లింపులు & స్క్రీన్‌షాట్లు' },
    'cloudflare-db': { en: 'Cloudflare DB & Keys', te: 'క్లౌడ్‌ఫ్లేర్ DB & కీస్' }
  }
};

export function useAdminI18n() {
  const { lang, setLang, isEn, isTe } = useLanguage();
  const pick = (en, te) => (isEn ? en : te);
  const label = (key) => {
    const entry = ADMIN_LABELS[key];
    return entry ? (isEn ? entry.en : entry.te) : key;
  };
  const sectionLabel = (id) => {
    const entry = ADMIN_LABELS.sections[id];
    return entry ? (isEn ? entry.en : entry.te) : id;
  };
  return { lang, setLang, isEn, isTe, pick, label, sectionLabel };
}
