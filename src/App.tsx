import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { AnimatePresence } from "framer-motion";
import { useLocation, Routes, Route, Navigate, BrowserRouter } from "react-router-dom";
import { PageTransition } from "@/components/PageTransition";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { LocalUserProvider, useLocalUser } from "@/hooks/useLocalUser";
import Auth from "@/pages/Auth";
const KnotSetup = lazy(() => import("@/pages/KnotSetup"));
const Grupo = lazy(() => import("@/pages/Grupo"));
const MapaPage = lazy(() => import("@/pages/MapaPage"));
const Insumos = lazy(() => import("@/pages/Insumos"));
const ActivityHistory = lazy(() => import("@/pages/ActivityHistory"));
const Vault = lazy(() => import("@/pages/Vault"));
const Config = lazy(() => import("@/pages/Config"));
const NotFound = lazy(() => import("@/pages/NotFound"));
import { SyncProvider } from "@/hooks/useSyncQueue";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AccessGate } from "@/components/AccessGate";
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Privacy = lazy(() => import("@/pages/Privacy"));

const queryClient = new QueryClient();

function Gate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { isSetup, loading: userLoading } = useLocalUser();

  if (authLoading || userLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary font-heading text-xl">THE_KNOT_</div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!isSetup) return <Navigate to="/setup" replace />;
  return <AccessGate>{children}</AccessGate>;
}

function Loading() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-pulse text-primary font-heading text-xl">THE_KNOT_</div>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<Loading />}>
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/auth" element={<PageTransition><Auth /></PageTransition>} />
        <Route path="/reset-password" element={<PageTransition><ResetPassword /></PageTransition>} />
        <Route path="/privacy" element={<PageTransition><Privacy /></PageTransition>} />
        <Route path="/setup" element={<PageTransition><KnotSetup /></PageTransition>} />
        <Route element={<Gate><AppLayout /></Gate>}>
          <Route path="/" element={<PageTransition><Grupo /></PageTransition>} />
          <Route path="/map" element={<PageTransition><MapaPage /></PageTransition>} />
          <Route path="/supplies" element={<PageTransition><Insumos /></PageTransition>} />
          <Route path="/activity" element={<PageTransition><ActivityHistory /></PageTransition>} />
          <Route path="/vault" element={<PageTransition><Vault /></PageTransition>} />
          <Route path="/config" element={<PageTransition><Config /></PageTransition>} />
        </Route>
        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
    </AnimatePresence>
    </Suspense>
  );
}

const App = () => (
  <ErrorBoundary>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <LocalUserProvider>
          <SyncProvider>
            <BrowserRouter>
              <AnimatedRoutes />
            </BrowserRouter>
          </SyncProvider>
        </LocalUserProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;