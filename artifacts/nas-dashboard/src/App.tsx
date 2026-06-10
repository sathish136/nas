import { Switch, Route, Router as WouterRouter } from "wouter";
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

const queryClient = new QueryClient();

function Router() {
  return (
    <Layout>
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
