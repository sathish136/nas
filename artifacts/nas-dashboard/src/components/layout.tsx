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
  Box,
  LogOut,
  Settings,
  Bell,
  Search,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";

const navigation = [
  { name: "Control Panel", href: "/", icon: LayoutDashboard },
  { name: "Storage", href: "/volumes", icon: HardDrive },
  { name: "Shared Folder", href: "/shares", icon: FolderGit2 },
  { name: "User", href: "/users", icon: Users },
  { name: "Group", href: "/groups", icon: Users2 },
  { name: "Backup", href: "/backups", icon: History },
  { name: "Proxmox", href: "/proxmox", icon: Box },
  { name: "File Services", href: "/protocols", icon: Settings2 },
  { name: "Network", href: "/network", icon: Network },
  { name: "Log Center", href: "/logs", icon: ScrollText },
  { name: "Notification", href: "/settings", icon: Settings },
];

interface LayoutProps {
  children: React.ReactNode;
  user: AuthUser;
  onLogout: () => void;
}

function pageTitle(path: string): string {
  const item = navigation.find((n) => n.href === path || (n.href !== "/" && path.startsWith(n.href)));
  return item?.name ?? "Control Panel";
}

export function Layout({ children, user, onLogout }: LayoutProps) {
  const [location] = useLocation();
  const { theme, toggle: toggleTheme } = useTheme();
  const hostname = typeof window !== "undefined" ? window.location.hostname : "NAS";

  return (
    <div className="ds-shell">
      <div className="ds-window max-h-screen">
        <header className="ds-titlebar border-b border-border shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <HardDrive className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-tight truncate">Network Vault</div>
              <div className="text-[11px] text-muted-foreground truncate">{hostname}</div>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-4 hidden md:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search settings…"
                className="w-full h-8 pl-9 pr-3 rounded-lg border border-border bg-muted/40 text-[13px] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40"
                readOnly
              />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
            </button>
            <div className="h-6 w-px bg-border mx-1" />
            <div className="flex items-center gap-2 pl-1">
              <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold uppercase">
                {user.username.slice(0, 1)}
              </div>
              <span className="text-[13px] font-medium hidden sm:inline">{user.username}</span>
              <button
                onClick={onLogout}
                title="Sign out"
                className="h-8 w-8 rounded-lg hover:bg-red-50 hover:text-destructive flex items-center justify-center text-muted-foreground transition-colors ml-1"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <aside className="ds-sidebar overflow-y-auto">
            <div className="px-2 mb-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2">
                Main Menu
              </div>
            </div>
            <nav className="space-y-0.5">
              {navigation.map((item) => {
                const isActive =
                  location === item.href || (item.href !== "/" && location.startsWith(item.href));
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn("ds-nav-item", isActive && "ds-nav-active")}
                  >
                    <item.icon className={cn("h-[18px] w-[18px] flex-shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="px-5 py-3 border-b border-border/60 bg-card flex-shrink-0">
              <h1 className="ds-page-title">{pageTitle(location)}</h1>
            </div>
            <main className="ds-content">
              <div className="max-w-[1400px] mx-auto space-y-4">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
