// Dynamic Per-Page SEO Manager (Title, Meta Description, Keywords, Canonical, Open Graph, Twitter, Robots)
const SITE_ORIGIN = 'https://srivaridasudu.com';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/images/Srivari%20Dasudu%20Devotional%20Logo.png`;

export const PAGE_SEO_CONFIG = {
  home: {
    path: '/',
    title: 'Srivari Dasudu | Vedic Homams, Samuhika Havanalu, Muhurtham & Gouseva Visakhapatnam',
    description:
      'Srivari Dasudu Adyatmika Kuteer in Visakhapatnam offers authentic Vedic homams, Samuhika Havanalu, Smartha ceremonies, Pitru Seva, auspicious Muhurtham guidance, spiritual remedies, Vedic Pathashala, and Kamadhenu Gouseva.',
    keywords:
      'Srivari Dasudu, Vedic homams Visakhapatnam, book purohit in Visakhapatnam, Samuhika Havanam Vizag, Telugu spiritual remedies, Muhurtham consultation Visakhapatnam, Gouseva Visakhapatnam, Shraddha karma Vizag, Vedic Pathashala',
    robots: 'index, follow'
  },
  about: {
    path: '/about',
    title: 'About Srivari Dasudu | Sri N. V. Ram Kishore Acharyulu & Veda Pandits',
    description:
      'Learn about Srivari Dasudu Adyatmika Kuteer, founded by Chief Priest Sri N. V. Ram Kishore Acharyulu in Visakhapatnam, and meet our Krishna Yajurveda & Smartha Veda Pandits.',
    keywords:
      'N. V. Ram Kishore Acharyulu, Srivari Dasudu founder, Pancharatra Agama pandit Visakhapatnam, Veda pandits Vizag, Srivari Dasudu Adyatmika Kuteer',
    robots: 'index, follow'
  },
  'smarta-seva': {
    path: '/smarta-seva',
    title: 'Samuhika Havanalu Visakhapatnam | Sudarshana, Sri Sukta & Narayana Havanam',
    description:
      'Book monthly Samuhika Havanalu in Visakhapatnam including Chitta Sudarshana Havanam, Amavasya Sri Sukta Havanam, Swati Narasimha Havanam, Punarvasu Ramayana Havanam & Sravana Narayana Havanam.',
    keywords:
      'Samuhika Havanam Visakhapatnam, Chitta Nakshatra Sudarshana Havanam, Amavasya Sri Sukta Havanam, Swati Narasimha Havanam, Punarvasu Ramayana Havanam, Sravana Narayana Havanam, group havanam Vizag',
    robots: 'index, follow'
  },
  kamyamu: {
    path: '/kamyamu',
    title: 'Kamyamu Homams & Vedic Fire Rituals | Book Online in Visakhapatnam',
    description:
      'Perform consecrated Kamyamu Homams with or without Pooja Samagri: Ayushya Homam, Chandi Homam, Maha Mrityunjaya Homam, Lakshmi Ganapathi Homam, Rudra Abhishekam, and Navagraha Shanti.',
    keywords:
      'Kamyamu Homam booking online, Ayushya Homam Visakhapatnam, Chandi Homam Vizag, Maha Mrityunjaya Homam cost, Rudra Abhishekam with Chamakam, Navagraha Shanti Homam Telugu, Ganapathi Homam pandit',
    robots: 'index, follow'
  },
  'pitru-seva': {
    path: '/pitru-seva',
    title: 'Pitru Seva, Taddinam, Maasikam & Shraddha Karma | Visakhapatnam',
    description:
      'Book scriptural Pitru Seva and Shraddha rituals in Visakhapatnam: Annual Taddinam, Maasikam, Samvatsarikam, Mahalaya Tila Tarpanam, and Pitru Dosha Nivarana performed by Vedic pandits.',
    keywords:
      'Pitru Seva Visakhapatnam, Taddinam purohit Vizag, Maasikam shraddha ceremony, Tila Tarpanam Amavasya, Mahalaya Pitru Paksha tarpanam, Narayana Bali Pitru Dosha remedy Telugu',
    robots: 'index, follow'
  },
  smartam: {
    path: '/smartam',
    title: 'Smartam Ceremonies & Purohit Services in Visakhapatnam | Griha Pravesham & Vratam',
    description:
      'Book experienced Smartha purohits in Visakhapatnam for Griha Pravesham, Satyanarayana Swamy Vratam, Vivaha marriage, Upanayanam, Barasala, and Annaprasana ceremonies.',
    keywords:
      'Smartha purohit Visakhapatnam, Griha Pravesham priest Vizag, Satyanarayana Swamy Vratam pandit, Telugu marriage priest Visakhapatnam, Upanayanam purohit, Annaprasana ceremony Vizag',
    robots: 'index, follow'
  },
  muhurtham: {
    path: '/muhurtham',
    title: 'Auspicious Muhurtham Consultation | Vivaha & Gruha Pravesam Muhurtham Telugu',
    description:
      'Get accurate Panchangam-based Muhurtham timings from our priests for Vivaha marriage, Gruha Pravesam, Upanayanam, Barasala, Aksharabhyasam, new business, and vehicle pooja.',
    keywords:
      'Telugu Muhurtham consultation online, Vivaha Muhurtham 2026 2027, Gruha Pravesam auspicious dates, Upanayanam muhurtham, Aksharabhyasam muhurtham, new business opening muhurtham Visakhapatnam',
    robots: 'index, follow'
  },
  kynkara: {
    path: '/kynkara',
    title: 'Kynkara Prasadams | Traditional Temple Style Prasadam Recipes',
    description:
      'Watch authentic temple-style Naivedyam and Prasadam preparation videos by Srivari Dasudu: Aava Pulihora, Daddojanam, Parimalannam, Pongal, Kadambam, and traditional sweets.',
    keywords:
      'temple style prasadam recipes, Tirupati pulihora recipe, Aava Pulihora Srivari Dasudu, Daddojanam temple style, Parimalannam prasadam, Vedic naivedyam recipes Telugu',
    robots: 'index, follow'
  },
  remedies: {
    path: '/remedies',
    title: 'Vedic Remedies & Pariharam Videos | Financial, Marriage, Career & Dosha Relief',
    description:
      'Explore scriptural remedies and powerful stotram pariharams by Srivari Dasudu for debt relief, wealth attraction, early marriage, job growth, health protection, and Pitru/Shani dosha.',
    keywords:
      'Telugu spiritual remedies, debt clearing Vedic remedy, Runa Vimochaka Angaraka stotram, early marriage remedy Telugu, job success stotram, Eli Nati Shani dosha remedy, evil eye nava graha pariharam',
    robots: 'index, follow'
  },
  'vedic-school': {
    path: '/vedic-school',
    title: 'Vedic School & Gurukul Admissions 2027 | Rigveda, Yajurveda, Samaveda Pathashala',
    description:
      'Admissions open for April–May 2027 batch at Srivari Dasudu Veda Pathashala in Visakhapatnam. Traditional Guru-Shishya training in Smartham, Rigveda, Yajurveda, Samaveda, and Atharvaveda.',
    keywords:
      'Vedic Pathashala Visakhapatnam, Veda Gurukul admissions 2027, Krishna Yajurveda school Andhra Pradesh, Smartha training gurukul, residential Veda pathashala Bheemili',
    robots: 'index, follow'
  },
  goseva: {
    path: '/goseva',
    title: 'Kamadhenu Gouseva & Pure Desi Cow Products | Go Dhanam & Monthly Go Pooja',
    description:
      'Support indigenous desi cow protection at Srivari Dasudu Goshala in Visakhapatnam. Contribute to daily grass seva, Monthly Go Pooja, Maha Go Dhanam, or order Pure A2 Bilona Cow Ghee & Gomaya Pidakalu.',
    keywords:
      'Gouseva Visakhapatnam, desi cow protection Andhra Pradesh, Monthly Go Pooja ₹501, Maha Go Dhanam donation, pure A2 Bilona cow ghee Vizag, gomaya pidakalu cow dung cakes',
    robots: 'index, follow'
  },
  'spiritual-activities': {
    path: '/spiritual-activities',
    title: 'Spiritual Activities, Parayanam & Cultural Sevas | Srivari Dasudu',
    description:
      'Stay updated with ongoing spiritual activities, Veda parayanam, community vratams, and Sanatana Dharma initiatives at Srivari Dasudu Adyatmika Kuteer.',
    keywords:
      'Srivari Dasudu spiritual activities, Veda parayanam Visakhapatnam, Sanatana Dharma events Vizag, Pournami seva activities',
    robots: 'index, follow'
  },
  contact: {
    path: '/contact',
    title: 'Contact Srivari Dasudu | Ashram Address, Phone, Bank Details & Enquiry',
    description:
      'Contact Srivari Dasudu Adyatmika Kuteer at Peetam Street, Majjivalasa Village, Bheemili Mandal, Visakhapatnam – 531162. Call +91 90141 59790 or send an enquiry online.',
    keywords:
      'Srivari Dasudu contact number, Srivari Dasudu address Visakhapatnam Bheemili, book purohit +91 9014159790, Srivari Dasudu trust bank details',
    robots: 'index, follow'
  },
  admin: {
    path: '/admin',
    title: 'Admin Panel | Srivari Dasudu',
    description: 'Srivari Dasudu Administration Dashboard.',
    keywords: '',
    robots: 'noindex, nofollow'
  }
};

function setMetaTag(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content || '');
}

function setCanonicalLink(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyPageSeo(pageKey, custom = {}) {
  if (typeof document === 'undefined') return;
  const normalizedKey =
    pageKey === 'about-us'
      ? 'about'
      : pageKey === 'kamayamu' || pageKey === 'events'
        ? 'kamyamu'
        : pageKey === 'vedicschool' || pageKey === 'vedic'
          ? 'vedic-school'
          : pageKey === 'godhanam' || pageKey === 'gouseva'
            ? 'goseva'
            : pageKey === 'remedy-detail' || pageKey === 'remedy-item'
              ? 'remedies'
              : pageKey;

  const base = PAGE_SEO_CONFIG[normalizedKey] || PAGE_SEO_CONFIG.home;
  const title = custom.title || base.title;
  const description = custom.description || base.description;
  const keywords = custom.keywords || base.keywords;
  const robots = custom.robots || base.robots || 'index, follow';
  const canonicalUrl = `${SITE_ORIGIN}${custom.path || base.path}`;

  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', keywords);
  setMetaTag('name', 'robots', robots);
  setCanonicalLink(canonicalUrl);

  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', custom.image || DEFAULT_OG_IMAGE);
  setMetaTag('property', 'og:type', 'website');

  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', custom.image || DEFAULT_OG_IMAGE);
}
