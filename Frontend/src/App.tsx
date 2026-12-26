import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './dev/AppShell';
import { LoginPage } from './dev/LoginPage';
import { getAccessToken } from './lib/auth';

const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  if (!getAccessToken()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/five-s"
          element={
            <AuthGuard>
              <AppShell />
            </AuthGuard>
          }
        />
        <Route path="*" element={<Navigate to="/five-s" replace />} />
      </Routes>
    </HashRouter>
  );
}
