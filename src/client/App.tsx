import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './lib/auth';
import { DashboardLayout, PublicLayout } from './components/Layout';
import { LoadingSpinner } from './components/ui/Primitives';
import {
  BlogDetailPage,
  BlogListPage,
  ContactPage,
  HomePage,
  PricingPage,
  PublicHoroscopePage,
  PublicKundliPage,
  PublicPanchangPage,
  StaticInfoPage,
} from './pages/PublicPages';
import {
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
  VerifyEmailPage,
} from './pages/AuthPages';
import {
  BirthProfilesPage,
  CompatibilityPage,
  DashboardOverviewPage,
  DashaPage,
  MyKundliPage,
  SavedReportsPage,
  TransitsPage,
} from './pages/DashboardCorePages';
import { AIAstrologerPage } from './pages/AIAstrologerPage';
import {
  AstrologerDirectoryPage,
  AstrologerPortalPage,
  AstrologerProfilePage,
  BookingsPage,
} from './pages/MarketplacePages';
import {
  NotificationsPage,
  SettingsPrivacyPage,
  SubscriptionPage,
  WalletPage,
} from './pages/AccountBillingPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import type { UserRole } from '@shared/types';

const queryClient = new QueryClient();

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<StaticInfoPage page="about" />} />
              <Route path="/features" element={<StaticInfoPage page="features" />} />
              <Route path="/ai-astrologer" element={<StaticInfoPage page="ai-preview" />} />
              <Route path="/kundli" element={<PublicKundliPage />} />
              <Route path="/horoscope" element={<PublicHoroscopePage />} />
              <Route path="/panchang" element={<PublicPanchangPage />} />
              <Route path="/astrologers" element={<AstrologerDirectoryPage />} />
              <Route path="/astrologers/:slug" element={<AstrologerProfilePage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/faq" element={<StaticInfoPage page="faq" />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<StaticInfoPage page="privacy" />} />
              <Route path="/terms" element={<StaticInfoPage page="terms" />} />
              <Route path="/disclaimer" element={<StaticInfoPage page="disclaimer" />} />

              <Route path="/signup" element={<SignupPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardOverviewPage />} />
              <Route path="birth-profile" element={<BirthProfilesPage />} />
              <Route path="kundli" element={<MyKundliPage />} />
              <Route path="ai-astrologer" element={<AIAstrologerPage />} />
              <Route path="dasha" element={<DashaPage />} />
              <Route path="transits" element={<TransitsPage />} />
              <Route path="compatibility" element={<CompatibilityPage />} />
              <Route path="horoscope" element={<PublicHoroscopePage />} />
              <Route path="panchang" element={<PublicPanchangPage />} />
              <Route path="reports" element={<SavedReportsPage />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="subscription" element={<SubscriptionPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPrivacyPage />} />
            </Route>

            <Route
              path="/astrologer/portal"
              element={
                <ProtectedRoute roles={['astrologer', 'admin', 'super_admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AstrologerPortalPage />} />
            </Route>

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin', 'super_admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
