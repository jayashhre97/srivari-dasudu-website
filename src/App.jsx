import React, { useState, useEffect } from 'react';
import Marquee from './components/Marquee';
import Header from './components/Header';
import Footer from './components/Footer';
import BookingModal from './components/BookingModal';
import { applyPageSeo } from './utils/seoConfig';
import { trackPageView } from './utils/analyticsService';

// Dedicated React Pages
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import MuhurthamPage from './pages/MuhurthamPage';
import PitruSevaPage from './pages/PitruSevaPage';
import RemediesPage from './pages/RemediesPage';
import RemedyDetailPage from './pages/RemedyDetailPage';
import RemedyItemPage from './pages/RemedyItemPage';
import SmartamPage from './pages/SmartamPage';
import SmartaSevaPage from './pages/SmartaSevaPage';
import KamyamuPage from './pages/KamyamuPage';
import GosevaPage from './pages/GosevaPage';
import VedicSchoolPage from './pages/VedicSchoolPage';
import ContactPage from './pages/ContactPage';
import AdminPage from './pages/AdminPage';
import KynkaraPage from './pages/KynkaraPage';
import SpiritualActivitiesPage from './pages/SpiritualActivitiesPage';

const VALID_PAGES = [
  'home',
  'about',
  'about-us',
  'muhurtham',
  'pitru-seva',
  'godhanam',
  'goseva',
  'gouseva',
  'smartam',
  'smarta-seva',
  'kamyamu',
  'kamayamu',
  'kynkara',
  'spiritual-activities',
  'remedies',
  'vedic-school',
  'vedicschool',
  'vedic',
  'events',
  'contact',
  'admin'
];

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [currentRemedyId, setCurrentRemedyId] = useState(null);
  const [currentRemedyItemNo, setCurrentRemedyItemNo] = useState(null);
  const [modalState, setModalState] = useState({
    isOpen: false,
    serviceName: '',
    pricingType: null,
    fixedAmount: 0,
    havanamId: null,
    category: null,
    kamyamuPricing: null,
    onBooked: null,
  });

  const parseRemedyRoute = (lower) => {
    const remPath = lower.replace('remedy/', '');
    const parts = remPath.split('/').filter(Boolean);
    if (parts.length >= 2 && /^\d+$/.test(parts[1])) {
      return { page: 'remedy-item', categoryId: parts[0], itemNo: parts[1] };
    }
    return { page: 'remedy-detail', categoryId: parts[0] || remPath, itemNo: null };
  };

  // Sync navigation with clean URL path (and upgrade legacy #/... hash URLs)
  useEffect(() => {
    const handleLocationChange = () => {
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
      const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '').trim();
      const routeSlug = (rawHash || rawPath).toLowerCase();

      if (rawHash && window.history?.replaceState) {
        const cleanUrl = routeSlug && routeSlug !== 'home' ? `/${routeSlug}` : '/';
        window.history.replaceState({}, '', cleanUrl);
      }

      if (routeSlug.startsWith('remedy/')) {
        const route = parseRemedyRoute(routeSlug);
        setCurrentPage(route.page);
        setCurrentRemedyId(route.categoryId);
        setCurrentRemedyItemNo(route.itemNo);
      } else if (routeSlug === 'about-us') {
        setCurrentPage('about');
        setCurrentRemedyId(null);
        setCurrentRemedyItemNo(null);
      } else if (VALID_PAGES.includes(routeSlug)) {
        setCurrentPage(routeSlug);
        setCurrentRemedyId(null);
        setCurrentRemedyItemNo(null);
      } else {
        setCurrentPage('home');
        setCurrentRemedyId(null);
        setCurrentRemedyItemNo(null);
      }
    };

    handleLocationChange();
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  useEffect(() => {
    const custom = {};
    let analyticsSlug = currentPage || 'home';
    if (currentPage === 'remedy-detail' && currentRemedyId) {
      custom.path = `/remedy/${currentRemedyId}`;
      analyticsSlug = `remedy/${currentRemedyId}`;
    } else if (currentPage === 'remedy-item' && currentRemedyId && currentRemedyItemNo) {
      custom.path = `/remedy/${currentRemedyId}/${currentRemedyItemNo}`;
      analyticsSlug = `remedy/${currentRemedyId}/${currentRemedyItemNo}`;
    }
    applyPageSeo(currentPage, custom);
    if (currentPage !== 'admin') {
      trackPageView(analyticsSlug);
    }
  }, [currentPage, currentRemedyId, currentRemedyItemNo]);

  const navigateTo = (page) => {
    const lower = page.toLowerCase().replace(/^\/+|\/+$/g, '');

    if (lower.startsWith('remedy/')) {
      const route = parseRemedyRoute(lower);
      setCurrentPage(route.page);
      setCurrentRemedyId(route.categoryId);
      setCurrentRemedyItemNo(route.itemNo);
      if (window.history?.pushState) {
        window.history.pushState({}, '', `/${lower}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (VALID_PAGES.includes(lower)) {
      const normalized = lower === 'about-us' ? 'about' : lower;
      setCurrentPage(normalized);
      setCurrentRemedyId(null);
      setCurrentRemedyItemNo(null);
      const nextUrl = normalized === 'home' ? '/' : `/${normalized}`;
      if (window.history?.pushState) {
        window.history.pushState({}, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenBooking = (serviceNameOrOptions) => {
    if (typeof serviceNameOrOptions === 'object' && serviceNameOrOptions) {
      setModalState({
        isOpen: true,
        serviceName: serviceNameOrOptions.serviceName || '',
        pricingType: serviceNameOrOptions.pricingType || null,
        fixedAmount: Number(serviceNameOrOptions.amount ?? serviceNameOrOptions.fixedAmount ?? 0),
        havanamId: serviceNameOrOptions.havanamId || null,
        category: serviceNameOrOptions.category || null,
        kamyamuPricing: serviceNameOrOptions.kamyamuPricing || null,
        onBooked: serviceNameOrOptions.onBooked || null,
      });
      return;
    }
    setModalState({
      isOpen: true,
      serviceName: serviceNameOrOptions || '',
      pricingType: null,
      fixedAmount: 0,
      havanamId: null,
      category: null,
      kamyamuPricing: null,
      onBooked: null,
    });
  };

  const handleCloseBooking = () => {
    setModalState({
      isOpen: false,
      serviceName: '',
      pricingType: null,
      fixedAmount: 0,
      havanamId: null,
      category: null,
      kamyamuPricing: null,
      onBooked: null,
    });
  };

  // Render the active dedicated React Page
  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'remedy-item':
        return (
          <RemedyItemPage
            categoryId={currentRemedyId}
            itemNo={currentRemedyItemNo}
            onNavigate={navigateTo}
            onBook={handleOpenBooking}
          />
        );
      case 'remedy-detail':
        return (
          <RemedyDetailPage
            remedyId={currentRemedyId}
            onNavigate={navigateTo}
            onBook={handleOpenBooking}
          />
        );
      case 'about':
        return <AboutPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'muhurtham':
        return <MuhurthamPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'pitru-seva':
        return <PitruSevaPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'remedies':
        return <RemediesPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'smartam':
        return <SmartamPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'smarta-seva':
        return <SmartaSevaPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'kamyamu':
      case 'kamayamu':
      case 'events':
        return <KamyamuPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'kynkara':
        return <KynkaraPage onNavigate={navigateTo} />;
      case 'vedic-school':
      case 'vedicschool':
      case 'vedic':
        return <VedicSchoolPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'godhanam':
      case 'goseva':
      case 'gouseva':
        return <GosevaPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'spiritual-activities':
        return <SpiritualActivitiesPage onNavigate={navigateTo} />;
      case 'contact':
        return <ContactPage onNavigate={navigateTo} onBook={handleOpenBooking} />;
      case 'admin':
        return <AdminPage onNavigate={navigateTo} />;
      case 'home':
      default:
        return <HomePage onNavigate={navigateTo} onBook={handleOpenBooking} />;
    }
  };

  const isAdmin = currentPage === 'admin';

  return (
    <div className="react-app-root">
      {/* Devotional Preheader Ticker */}
      {!isAdmin && <Marquee />}

      {/* 1. Header Navigation */}
      {!isAdmin && (
        <Header
          activeTab={
            currentPage === 'remedy-detail' || currentPage === 'remedy-item'
              ? 'remedies'
              : currentPage
          }
          onSelectTab={navigateTo}
          onOpenQuickBooking={(service = 'Vedic Ritual / Seva Booking', pricingType = 'general', havanamId = null) =>
            handleOpenBooking(service, pricingType, havanamId)
          }
        />
      )}

      {/* Main Dynamic React Page Mount */}
      <main className="react-page-content" role="main">
        {renderCurrentPage()}
      </main>

      {/* 8. Footer */}
      {!isAdmin && <Footer onNavigate={navigateTo} pageMode={currentPage} />}

      {/* Floating WhatsApp Button (All Public Pages) */}
      {!isAdmin && (
        <a
          href="https://wa.me/919014159790?text=Namaskaram%20Acharyulu%20Garu%2C%20I%20would%20like%20to%20enquire%20about%20sevas."
          target="_blank"
          rel="noopener noreferrer"
          className="floating-whatsapp-btn"
          aria-label="Chat on WhatsApp"
          title="WhatsApp: +91 90141 59790"
        >
          <img src="/images/whatsapp-icon.png" alt="WhatsApp" />
        </a>
      )}

      {/* Booking Modal Dialog */}
      {!isAdmin && (
        <BookingModal
          isOpen={modalState.isOpen}
          serviceName={modalState.serviceName}
          pricingType={modalState.pricingType}
          fixedAmount={modalState.fixedAmount}
          havanamId={modalState.havanamId}
          category={modalState.category}
          kamyamuPricing={modalState.kamyamuPricing}
          onBooked={modalState.onBooked}
          onClose={handleCloseBooking}
        />
      )}
    </div>
  );
}
