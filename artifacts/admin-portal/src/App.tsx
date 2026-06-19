import { lazy, Suspense, useState } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChunkErrorBoundary } from "@/components/ChunkErrorBoundary";
import {
  DesktopSidebar,
  MobileSidebar,
  TopAppBar,
  getActivePage,
} from "@/components/sidebar";
import { useGetCurrentUser } from "@workspace/api-client-react";

// Lazy-loaded page components — each becomes its own async chunk.
const NotFound = lazy(() => import("@/pages/not-found"));
const LoginPage = lazy(() =>
  import("@/pages/login").then((m) => ({ default: m.LoginPage })),
);
const DashboardPage = lazy(() =>
  import("@/pages/dashboard").then((m) => ({ default: m.DashboardPage })),
);
const UsersPage = lazy(() =>
  import("@/pages/users").then((m) => ({ default: m.UsersPage })),
);
const UserDetailPage = lazy(() =>
  import("@/pages/user-detail").then((m) => ({ default: m.UserDetailPage })),
);
const GasFeePage = lazy(() =>
  import("@/pages/gas-fee").then((m) => ({ default: m.GasFeePage })),
);
const LiveChatPage = lazy(() =>
  import("@/pages/live-chat").then((m) => ({ default: m.LiveChatPage })),
);
const MailboxPage = lazy(() =>
  import("@/pages/mailbox").then((m) => ({ default: m.MailboxPage })),
);
const BillingPage = lazy(() =>
  import("@/pages/billing-admin").then((m) => ({ default: m.BillingPage })),
);
const PlatformSettingsPage = lazy(() =>
  import("@/pages/platform-settings").then((m) => ({
    default: m.PlatformSettingsPage,
  })),
);
const AssetsPage = lazy(() =>
  import("@/pages/assets").then((m) => ({ default: m.AssetsPage })),
);
const TradesPage = lazy(() =>
  import("@/pages/trades").then((m) => ({ default: m.TradesPage })),
);
const P2PMerchantsPage = lazy(() =>
  import("@/pages/p2p-merchants").then((m) => ({
    default: m.P2PMerchantsPage,
  })),
);
const AdminNotificationsPage = lazy(() =>
  import("@/pages/admin-notifications").then((m) => ({
    default: m.AdminNotificationsPage,
  })),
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
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function AdminLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const active = getActivePage(location);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <DesktopSidebar />
      <MobileSidebar open={open} onOpenChange={setOpen} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopAppBar title={active.label} onMenu={() => setOpen(true)} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, isError } = useGetCurrentUser();
  const [, navigate] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  if (isError || !user) {
    navigate("/login");
    return null;
  }

  return <>{children}</>;
}

function Protected({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <AdminLayout>{children}</AdminLayout>
    </AuthGuard>
  );
}

function Router() {
  return (
    <ChunkErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Switch>
          <Route path="/login" component={LoginPage} />
          <Route path="/">
            {() => (
              <Protected>
                <DashboardPage />
              </Protected>
            )}
          </Route>
          <Route path="/users">
            {() => (
              <Protected>
                <UsersPage />
              </Protected>
            )}
          </Route>
          <Route path="/users/:userId">
            {(params) => (
              <Protected>
                <UserDetailPage userId={params.userId} />
              </Protected>
            )}
          </Route>
          <Route path="/gas-fee">
            {() => (
              <Protected>
                <GasFeePage />
              </Protected>
            )}
          </Route>
          <Route path="/live-chat">
            {() => (
              <Protected>
                <LiveChatPage />
              </Protected>
            )}
          </Route>
          <Route path="/mailbox">
            {() => (
              <Protected>
                <MailboxPage />
              </Protected>
            )}
          </Route>
          <Route path="/billing">
            {() => (
              <Protected>
                <BillingPage />
              </Protected>
            )}
          </Route>
          <Route path="/platform-settings">
            {() => (
              <Protected>
                <PlatformSettingsPage />
              </Protected>
            )}
          </Route>
          <Route path="/assets">
            {() => (
              <Protected>
                <AssetsPage />
              </Protected>
            )}
          </Route>
          <Route path="/trades">
            {() => (
              <Protected>
                <TradesPage />
              </Protected>
            )}
          </Route>
          <Route path="/p2p-merchants">
            {() => (
              <Protected>
                <P2PMerchantsPage />
              </Protected>
            )}
          </Route>
          <Route path="/notifications">
            {() => (
              <Protected>
                <AdminNotificationsPage />
              </Protected>
            )}
          </Route>
          <Route component={NotFound} />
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
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
