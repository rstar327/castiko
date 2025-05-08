import React, { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Import all pages
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import ForgotPassword from "@/pages/ForgotPassword";
import OTPVerification from "@/pages/OTPVerification";
import NotFound from "@/pages/NotFound";
import TermsAndConditions from "@/pages/TermsAndConditions";
import FAQs from "@/pages/FAQs";
import Signup from "@/pages/Signup";
import Index from "@/pages/Index";
import RequireAuth from "@/components/auth/RequireAuth";
import AuthCallbackPage from "@/pages/AuthCallback";
import SignupSuccess from "@/pages/SignupSuccess";
import ViewPublicProfile from '@/pages/ViewPublicProfile';
import { TypographyDemo } from "@/components/TypographyDemo";
import NotificationTestPage from "@/pages/NotificationTestPage";
import CalendarDemo from "@/pages/CalendarDemo";
import ProfileEditStatic from '@/components/ProfileEditStatic';

// Lazy loaded authenticated pages
const Dashboard = React.lazy(() => import("@/pages/Dashboard.tsx"));
const Profile = React.lazy(() => import("@/pages/Profile.tsx"));
// Comment out the dynamic import for ProfileEdit to avoid the error
// const ProfileEdit = React.lazy(() => import("@/pages/ProfileEdit.tsx"));
const ProfileEditPage = React.lazy(() => import("@/pages/ProfileEditPage.tsx"));
const ProfileMedia = React.lazy(() => import("@/pages/ProfileMedia.tsx"));
const MyProfile = React.lazy(() => import("@/pages/MyProfile.tsx"));
const Settings = React.lazy(() => import("@/pages/Settings.tsx"));
const NotificationsPage = React.lazy(() => import("@/pages/NotificationsPage.tsx"));
const ProfilePage = React.lazy(() => import("@/pages/ProfilePage.tsx"));

// Loading component for suspense fallback
const LoadingPage = () => {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Index />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/signup-success" element={<SignupSuccess />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/otp-verification" element={<OTPVerification />} />
      <Route path="/terms" element={<TermsAndConditions />} />
      <Route path="/faqs" element={<FAQs />} />
      <Route path="/typography-demo" element={<TypographyDemo />} />
      <Route path="/calendar-demo" element={<CalendarDemo />} />
      
      {/* Auth callback route - handles Supabase email verification */}
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      {/* Lazy loaded authenticated routes */}
      {/* Dashboard route redirects to my-profile */}
      <Route path="/dashboard" element={
        <RequireAuth>
          <Navigate to="/my-profile" replace />
        </RequireAuth>
      } />
      <Route path="/profile" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <Profile />
          </Suspense>
        </RequireAuth>
      } />
      <Route path="/my-profile" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <MyProfile />
          </Suspense>
        </RequireAuth>
      } />
      {/* Use the static ProfileEditStatic component directly instead of dynamic import */}
      <Route path="/profile/edit" element={
        <RequireAuth>
          <ProfileEditStatic />
        </RequireAuth>
      } />
      <Route path="/profile/edit-page" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <ProfileEditPage />
          </Suspense>
        </RequireAuth>
      } />
      <Route path="/profile/media" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <ProfileMedia />
          </Suspense>
        </RequireAuth>
      } />
      <Route path="/profile/:id" element={
        <Suspense fallback={<LoadingPage />}>
          <ProfilePage />
        </Suspense>
      } />
      <Route path="/settings" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <Settings />
          </Suspense>
        </RequireAuth>
      } />
      <Route path="/notifications" element={
        <RequireAuth>
          <Suspense fallback={<LoadingPage />}>
            <NotificationsPage />
          </Suspense>
        </RequireAuth>
      } />
      <Route path="/notification-test" element={
        <RequireAuth>
          <NotificationTestPage />
        </RequireAuth>
      } />
      {/* Public actor profile routes - NO authentication required */}
      <Route path="/actor/:id" element={
        <Suspense fallback={<LoadingPage />}>
          <ViewPublicProfile />
        </Suspense>
      } />
      
      {/* Username-based profile URL (for shareable links) - NO authentication required */}
      <Route path="/actor/u/:username" element={
        <Suspense fallback={<LoadingPage />}>
          <ViewPublicProfile isUsernameRoute={true} />
        </Suspense>
      } />

      {/* Direct username route - redirects to proper view public profile page */}
      <Route path="/:username" element={
        <Suspense fallback={<LoadingPage />}>
          <ViewPublicProfile isUsernameRoute={true} />
        </Suspense>
      } />

      {/* Catch all route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes; 