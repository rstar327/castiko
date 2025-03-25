import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/auth";
import { SupabaseProvider } from '@/context/auth/supabase-provider';
import ErrorBoundary from '@/components/ui/ErrorBoundary';
import Index from "./pages/Index";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OTPVerification from "./pages/OTPVerification";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import ProfileEdit from "./pages/ProfileEdit";
import ProfileMedia from "./pages/ProfileMedia";
import MyProfile from "./pages/MyProfile";
import Settings from "./pages/Settings";
import FAQs from "./pages/FAQs";
import TermsAndConditions from "./pages/TermsAndConditions";
import NotFound from "./pages/NotFound";
import NotificationsPage from "./pages/NotificationsPage";
import PrivateRoute from "./components/PrivateRoute";

// Create a more localized query client configuration with error handling
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      onError: (error) => {
        console.error('Query error:', error);
      }
    },
    mutations: {
      retry: 1,
      onError: (error) => {
        console.error('Mutation error:', error);
      }
    }
  }
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <SupabaseProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-otp" element={<OTPVerification />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/faqs" element={<FAQs />} />
                <Route path="/terms" element={<TermsAndConditions />} />
                
                {/* Public profile route */}
                <Route path="/actor/:username" element={<Profile />} />
                
                {/* Protected routes */}
                <Route element={<PrivateRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/profile" element={<MyProfile />} />
                  <Route path="/profile/edit" element={
                    <ErrorBoundary>
                      <ProfileEdit />
                    </ErrorBoundary>
                  } />
                  <Route path="/profile/media" element={
                    <ErrorBoundary>
                      <ProfileMedia />
                    </ErrorBoundary>
                  } />
                  <Route path="/notifications" element={<NotificationsPage />} />
                </Route>
                
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </SupabaseProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
