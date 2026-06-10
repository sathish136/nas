import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Shares from "@/pages/shares";
import Users from "@/pages/users";
import Groups from "@/pages/groups";
import Volumes from "@/pages/volumes";
import Backups from "@/pages/backups";
import Proxmox from "@/pages/proxmox";
import Protocols from "@/pages/protocols";
import Network from "@/pages/network";
import Logs from "@/pages/logs";
import Settings from "@/pages/settings";
import LoginPage from "@/pages/login";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";

const queryClient = new QueryClient();

function Router() {
  useTheme();
  const { user, loading, login, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen nas-login-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <p className="text-muted-foreground text-[13px]">Loading…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <Layout user={user} onLogout={logout}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/shares" component={Shares} />
        <Route path="/users" component={Users} />
        <Route path="/groups" component={Groups} />
        <Route path="/volumes" component={Volumes} />
        <Route path="/backups" component={Backups} />
        <Route path="/proxmox" component={Proxmox} />
        <Route path="/protocols" component={Protocols} />
        <Route path="/network" component={Network} />
        <Route path="/logs" component={Logs} />
        <Route path="/settings" component={Settings} />
        <Route>{() => <Redirect to="/" />}</Route>
      </Switch>
    </Layout>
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
