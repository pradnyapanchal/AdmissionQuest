import React from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ListingPage } from './pages/ListingPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCollegesPage } from './pages/admin/AdminCollegesPage';
import { AdminCollegeFormPage } from './pages/admin/AdminCollegeFormPage';
import { AdminSectionsPage } from './pages/admin/AdminSectionsPage';
import { AdminLeadsPage } from './pages/admin/AdminLeadsPage';
import { AdminBulkImportExportPage } from './pages/admin/AdminBulkImportExportPage';

const PublicLayout: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Website Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/colleges" element={<ListingPage />} />
          <Route path="/engineering-colleges" element={<ListingPage />} />
          <Route path="/management-colleges" element={<ListingPage />} />
          <Route path="/college/:slug" element={<ProfilePage />} />
          <Route path="/institution/:slug" element={<ProfilePage />} />
        </Route>

        {/* Super Admin Login (React ONLY) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Super Admin Protected Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="colleges" element={<AdminCollegesPage />} />
          <Route path="colleges/new" element={<AdminCollegeFormPage />} />
          <Route path="colleges/:slug/edit" element={<AdminCollegeFormPage />} />
          <Route path="sections" element={<AdminSectionsPage />} />
          <Route path="leads" element={<AdminLeadsPage />} />
          <Route path="import-export" element={<AdminBulkImportExportPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
};

export default App;
