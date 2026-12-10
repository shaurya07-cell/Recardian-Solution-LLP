import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { SiteProvider } from './context/SiteContext';
import { AboutPage } from './pages/AboutPage';
import { BookConsultationPage } from './pages/BookConsultationPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { HomePage } from './pages/HomePage';
import { HowWeWorkPage } from './pages/HowWeWorkPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ResourceDetailPage } from './pages/ResourceDetailPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ServicesCategoryPage } from './pages/ServicesCategoryPage';
import { ServicesPage } from './pages/ServicesPage';
import { ThankYouPage } from './pages/ThankYouPage';
import { WhoWeArePage } from './pages/WhoWeArePage';

// Code-split admin chunk so it only loads on /admin/*
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

export function AppRoutes() {
  const disableAdmin = import.meta.env.VITE_DISABLE_ADMIN === 'true';

  return (
    <Routes>
      {!disableAdmin && (
        <Route
          path="/admin/*"
          element={
            <Suspense
              fallback={
                <div className="container" style={{ paddingBlock: '64px' }}>
                  <div className="skeleton" style={{ width: '220px', height: '28px', marginBottom: '12px' }} />
                  <div className="skeleton" style={{ height: '120px' }} />
                </div>
              }
            >
              <AdminApp />
            </Suspense>
          }
        />
      )}

      <Route
        path="*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/it" element={<ServicesCategoryPage category="it" />} />
              <Route path="/services/banking" element={<ServicesCategoryPage category="banking" />} />
              <Route path="/services/:slug" element={<ServiceDetailPage />} />
              <Route path="/who-we-are" element={<WhoWeArePage />} />
              <Route path="/how-we-work" element={<HowWeWorkPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/resources/:slug" element={<ResourceDetailPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/book-consultation" element={<BookConsultationPage />} />
              <Route path="/privacy-policy" element={<LegalPage docKey="privacy" path="/privacy-policy" />} />
              <Route path="/terms" element={<LegalPage docKey="terms" path="/terms" />} />
              <Route path="/disclaimer" element={<LegalPage docKey="disclaimer" path="/disclaimer" />} />
              <Route path="/thank-you" element={<ThankYouPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </SiteProvider>
  );
}
