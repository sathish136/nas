import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  FolderGit2, 
  Users, 
  Users2,
  HardDrive, 
  History, 
  Network, 
  Settings2, 
  ScrollText,
  Activity,
  Server,
  Sun,
  Moon,
  Box,
  LogOut,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";
import type { AuthUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Volumes", href: "/volumes", icon: HardDrive },
  { name: "Shares", href: "/shares", icon: FolderGit2 },
  { name: "Users", href: "/users", icon: Users },
  { name: "Groups", href: "/groups", icon: Users2 },
  { name: "Backup Jobs", href: "/backups", icon: History },
  { name: "Proxmox Backup", href: "/proxmox", icon: Box },
  { name: "Protocols", href: "/protocols", icon: Settings2 },
  { name: "Network", href: "/network", icon: Network },
  { name: "System Logs", href: "/logs", icon: ScrollText },
  { name: "Settings", href: "/settings", icon: Settings },
];

interface LayoutProps {
  children: React.ReactNode;
  user: AuthUser;
  onLogout: () => void;
}

export function Layout({ children, user, onLogout }: LayoutProps) {
  const [location] = useLocation();
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0 flex flex-col">
        <div className="p-4 flex items-center gap-3 border-b border-sidebar-border bg-sidebar-accent/50">
          <Server className="h-6 w-6 text-primary" />
          <div>
            <h1 className="font-bold text-sidebar-foreground leading-none tracking-tight">NAS OS</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono mt-0.5">Control Panel</p>
          </div>
        </div>

        <nav className="p-2 space-y-0.5 flex-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar footer — user + logout */}
        <div className="p-3 border-t border-sidebar-border bg-sidebar-accent/30">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-primary/20 flex items-center justify-center text-primary font-bold text-xs border border-primary/30 flex-shrink-0">
              {user.username[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-sidebar-foreground truncate">{user.username}</div>
              <div className="text-[10px] text-muted-foreground capitalize">{user.role}</div>
            </div>
            <button
              onClick={onLogout}
              title="Sign out"
              className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 border-b border-border bg-card flex items-center px-6 justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
            <Activity className="h-4 w-4 text-primary" />
            System Online
          </div>
          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={toggle}
              className="h-8 w-8 rounded-md border border-border bg-background hover:bg-muted flex items-center justify-center transition-colors"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Moon className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6 bg-background">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
