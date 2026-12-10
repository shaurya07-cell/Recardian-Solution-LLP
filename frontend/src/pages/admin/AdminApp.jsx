import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { apiFetch } from '../../utils/api';
import { AdminActivity } from './AdminActivity';
import { AdminContent } from './AdminContent';
import { AdminFaqs } from './AdminFaqs';
import { AdminLayout } from './AdminLayout';
import { AdminLeads } from './AdminLeads';
import { AdminLogin } from './AdminLogin';
import { AdminMedia } from './AdminMedia';
import { AdminOverview } from './AdminOverview';
import { AdminResources } from './AdminResources';
import { AdminServices } from './AdminServices';
import { AdminSettings } from './AdminSettings';

export default function AdminApp() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [backendOffline, setBackendOffline] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/session')
      .then((res) => {
        setBackendOffline(false);
        setUser(res.authenticated ? res.user : null);
      })
      .catch((err) => {
        setUser(null);
        if (err && (err.status === 503 || err.status >= 500)) {
          setBackendOffline(true);
        }
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="container" style={{ paddingBlock: '64px' }}>
        <div className="skeleton" style={{ width: '240px', height: '28px', marginBottom: '16px' }} />
        <div className="skeleton" style={{ height: '140px' }} />
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="login"
        element={
          user ? (
            <Navigate to="/admin" replace />
          ) : (
            <AdminLogin onLoggedIn={setUser} backendOffline={backendOffline} />
          )
        }
      />
      <Route
        path="*"
        element={
          user ? (
            <AdminLayout user={user} onLoggedOut={() => setUser(null)}>
              <Routes>
                <Route index element={<AdminOverview />} />
                <Route path="enquiries" element={<AdminLeads kind="enquiries" />} />
                <Route path="consultations" element={<AdminLeads kind="consultations" />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="faqs" element={<AdminFaqs />} />
                <Route path="resources" element={<AdminResources />} />
                <Route path="media" element={<AdminMedia />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="activity" element={<AdminActivity />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </AdminLayout>
          ) : (
            <Navigate to="/admin/login" replace />
          )
        }
      />
    </Routes>
  );
}
