import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Center, Spinner } from '@chakra-ui/react';
import { AuthProvider } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

// Route pages are code-split so the public form page only loads what it needs.
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const FormsListPage = lazy(() => import('./pages/FormsListPage'));
const FormBuilderPage = lazy(() => import('./pages/FormBuilderPage'));
const SharePage = lazy(() => import('./pages/SharePage'));
const PublicFormPage = lazy(() => import('./pages/PublicFormPage'));
const ThanksPage = lazy(() => import('./pages/ThanksPage'));
const ResponsesPage = lazy(() => import('./pages/ResponsesPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const FormAnalyticsPage = lazy(() => import('./pages/FormAnalyticsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));

function PageFallback() {
  return (
    <Center minH="50vh">
      <Spinner size="lg" />
    </Center>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Public routes (no auth) */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/f/:slug" element={<PublicFormPage />} />
          <Route path="/f/:slug/thanks" element={<ThanksPage />} />

          {/* Authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/forms" element={<FormsListPage />} />
              <Route path="/forms/new" element={<FormBuilderPage />} />
              <Route path="/forms/:id/edit" element={<FormBuilderPage />} />
              <Route path="/forms/:id/share" element={<SharePage />} />
              <Route path="/forms/:id/responses" element={<ResponsesPage />} />
              <Route path="/forms/:id/analytics" element={<FormAnalyticsPage />} />
            </Route>
          </Route>

          {/* Admin routes */}
          <Route element={<ProtectedRoute adminOnly />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
