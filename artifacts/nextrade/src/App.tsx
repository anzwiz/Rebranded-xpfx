import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LiveChatWidget } from "@/components/live-chat-widget";
import { Shell } from "@/components/layout/Shell";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ChunkErrorBoundary } from "@/components/layout/ChunkErrorBoundary";
import { AuthProvider, RequireAuth, RequireAdmin, useAuth } from "@/lib/auth";

// Lazy-loaded page components — each becomes its own async chunk.
// Named exports use .then(m => ({ default: m.Name })) to satisfy React.lazy.
const NotFound = lazy(() => import("@/pages/not-found"));
const Dashboard = lazy(() =>
  import("@/pages/dashboard").then((m) => ({ default: m.Dashboard })),
);
const Wallets = lazy(() =>
  import("@/pages/wallets").then((m) => ({ default: m.Wallets })),
);
const Trades = lazy(() =>
  import("@/pages/trades").then((m) => ({ default: m.Trades })),
);
const P2PMarket = lazy(() =>
  import("@/pages/p2p").then((m) => ({ default: m.P2PMarket })),
);
const Managers = lazy(() =>
  import("@/pages/managers").then((m) => ({ default: m.Managers })),
);
const Messages = lazy(() =>
  import("@/pages/messages").then((m) => ({ default: m.Messages })),
);
const Assets = lazy(() =>
  import("@/pages/assets").then((m) => ({ default: m.Assets })),
);
const Support = lazy(() =>
  import("@/pages/support").then((m) => ({ default: m.Support })),
);
const Settings = lazy(() =>
  import("@/pages/settings").then((m) => ({ default: m.Settings })),
);
const Login = lazy(() =>
  import("@/pages/login").then((m) => ({ default: m.Login })),
);
const Signup = lazy(() =>
  import("@/pages/signup").then((m) => ({ default: m.Signup })),
);
const VerifyOtp = lazy(() =>
  import("@/pages/verify-otp").then((m) => ({ default: m.VerifyOtp })),
);
const ConnectWallet = lazy(() =>
  import("@/pages/connect-wallet").then((m) => ({ default: m.ConnectWallet })),
);
const Kyc = lazy(() =>
  import("@/pages/kyc").then((m) => ({ default: m.Kyc })),
);
const Deposits = lazy(() =>
  import("@/pages/deposits").then((m) => ({ default: m.Deposits })),
);
const Withdrawals = lazy(() =>
  import("@/pages/withdrawals").then((m) => ({ default: m.Withdrawals })),
);
const Referrals = lazy(() =>
  import("@/pages/referrals").then((m) => ({ default: m.Referrals })),
);
const Banks = lazy(() =>
  import("@/pages/banks").then((m) => ({ default: m.Banks })),
);
const Cards = lazy(() =>
  import("@/pages/cards").then((m) => ({ default: m.Cards })),
);
const Promotions = lazy(() =>
  import("@/pages/promotions").then((m) => ({ default: m.Promotions })),
);
const Billing = lazy(() =>
  import("@/pages/billing").then((m) => ({ default: m.Billing })),
);
const Admin = lazy(() =>
  import("@/pages/admin").then((m) => ({ default: m.Admin })),
);

const PublicHome = lazy(() =>
  import("@/pages/public/home").then((m) => ({ default: m.PublicHome })),
);
const PublicMarkets = lazy(() =>
  import("@/pages/public/markets").then((m) => ({ default: m.PublicMarkets })),
);
const PublicEducation = lazy(() =>
  import("@/pages/public/education").then((m) => ({
    default: m.PublicEducation,
  })),
);
const PublicCalendar = lazy(() =>
  import("@/pages/public/calendar").then((m) => ({
    default: m.PublicCalendar,
  })),
);
const PublicAbout = lazy(() =>
  import("@/pages/public/about").then((m) => ({ default: m.PublicAbout })),
);
const PublicContact = lazy(() =>
  import("@/pages/public/contact").then((m) => ({ default: m.PublicContact })),
);
const PublicLegal = lazy(() =>
  import("@/pages/public/legal").then((m) => ({ default: m.PublicLegal })),
);

/** Minimal spinner shown while a lazy chunk is loading. */
function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedShell() {
  return (
    <RequireAuth>
      <Shell>
        <ChunkErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/dashboard" component={Dashboard} />
              <Route path="/wallets" component={Wallets} />
              <Route path="/trades" component={Trades} />
              <Route path="/p2p" component={P2PMarket} />
              <Route path="/managers" component={Managers} />
              <Route path="/messages" component={Messages} />
              <Route path="/assets" component={Assets} />
              <Route path="/support" component={Support} />
              <Route path="/settings" component={Settings} />
              <Route path="/kyc" component={Kyc} />
              <Route path="/deposits" component={Deposits} />
              <Route path="/withdrawals" component={Withdrawals} />
              <Route path="/referrals" component={Referrals} />
              <Route path="/banks" component={Banks} />
              <Route path="/cards" component={Cards} />
              <Route path="/promotions" component={Promotions} />
              <Route path="/billing" component={Billing} />
              <Route path="/admin">
                <RequireAdmin>
                  <Admin />
                </RequireAdmin>
              </Route>
              <Route component={NotFound} />
            </Switch>
          </Suspense>
        </ChunkErrorBoundary>
      </Shell>
    </RequireAuth>
  );
}

/**
 * Renders the marketing landing page for visitors and the dashboard shell
 * for authenticated users — all behind the `/` route.
 */
function RootRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) return <ProtectedShell />;
  return (
    <PublicLayout>
      <PublicHome />
    </PublicLayout>
  );
}

function PublicPage({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

function AppRoutes() {
  return (
    <ChunkErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Switch>
          <Route path="/login" component={Login} />
          <Route path="/signup" component={Signup} />
          <Route path="/verify-otp" component={VerifyOtp} />
          <Route path="/connect-wallet">
            <RequireAuth>
              <ConnectWallet />
            </RequireAuth>
          </Route>

          <Route path="/markets">
            <PublicPage>
              <PublicMarkets />
            </PublicPage>
          </Route>
          <Route path="/education">
            <PublicPage>
              <PublicEducation />
            </PublicPage>
          </Route>
          <Route path="/calendar">
            <PublicPage>
              <PublicCalendar />
            </PublicPage>
          </Route>
          <Route path="/about">
            <PublicPage>
              <PublicAbout />
            </PublicPage>
          </Route>
          <Route path="/contact">
            <PublicPage>
              <PublicContact />
            </PublicPage>
          </Route>
          <Route path="/legal">
            <PublicPage>
              <PublicLegal />
            </PublicPage>
          </Route>

          <Route path="/" component={RootRoute} />
          <Route component={ProtectedShell} />
        </Switch>
      </Suspense>
    </ChunkErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppRoutes />
            <LiveChatWidget />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
