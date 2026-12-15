import React, { useState, useEffect } from 'react';
import AdminLogin from '../components/admin/AdminLogin';
import AdminDashboard from '../components/admin/AdminDashboard';
import { verifyCloudflareSession } from '../cloudflare/client';
import { isCloudflareConfigured } from '../cloudflare/config';
import { MASTER_ADMIN_EMAIL, getStoredSessionUser, setStoredSessionUser } from '../utils/adminAuthService';

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const localAdmin = localStorage.getItem('srivari_admin_logged_in');
      if (localAdmin === 'true') {
        if (active) {
          const savedUser = getStoredSessionUser();
          setCurrentUser(savedUser || { email: MASTER_ADMIN_EMAIL, uid: 'master-admin' });
          setCheckingAuth(false);
        }
        return;
      }

      if (isCloudflareConfigured()) {
        const cfUser = await verifyCloudflareSession();
        if (active && cfUser) {
          setCurrentUser(cfUser);
          setCheckingAuth(false);
          return;
        }
      }

      if (active) {
        setCurrentUser(null);
        setCheckingAuth(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = (user) => {
    setCurrentUser(user);
    setStoredSessionUser(user);
    localStorage.setItem('srivari_admin_logged_in', 'true');
  };

  if (checkingAuth) {
    return (
      <div style={{ padding: '60px 20px', textAlign: 'center', minHeight: '60vh' }}>
        <p>Loading Admin...</p>
      </div>
    );
  }

  return (
    <div className="admin-page-root">
      {currentUser ? (
        <AdminDashboard user={currentUser} />
      ) : (
        <AdminLogin onAuthenticated={handleAuthenticated} />
      )}
    </div>
  );
}
