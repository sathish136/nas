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
  Bell,
  Moon,
  Sun,
  Settings,
  ChevronRight,
  Server,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";

const navGroups = [
  {
    label: "Overview",
    items: [{ name: "Dashboard", href: "/", icon: LayoutDashboard }],
  },
  {
    label: "Storage",
    items: [
      { name: "Volumes", href: "/volumes", icon: HardDrive },
      { name: "Shared Folders", href: "/shares", icon: FolderGit2 },
    ],
  },
  {
    label: "Access Control",
    items: [
      { name: "Users", href: "/users", icon: Users },
      { name: "Groups", href: "/groups", icon: Users2 },
    ],
  },
  {
    label: "Services",
    items: [
      { name: "Backup", href: "/backups", icon: History },
      { name: "Proxmox", href: "/proxmox", icon: Box },
      { name: "File Services", href: "/protocols", icon: Settings2 },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Network", href: "/network", icon: Network },
      { name: "Log Center", href: "/logs", icon: ScrollText },
      { name: "Notifications", href: "/settings", icon: Settings },
    ],
  },
];

const allNav = navGroups.flatMap((g) => g.items);

function pageTitle(path: string): string {
  const item = allNav.find(
    (n) => n.href === path || (n.href !== "/" && path.startsWith(n.href))
  );
  return item?.name ?? "Dashboard";
}

interface LayoutProps {
  children: React.ReactNode;
  user: AuthUser;
  onLogout: () => void;
}

export function Layout({ children, user, onLogout }: LayoutProps) {
  const [location] = useLocation();
  const { theme, toggle: toggleTheme } = useTheme();

  const title = pageTitle(location);

  return (
    <div className="nas-shell">
      <div className="nas-window max-h-screen">
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── Sidebar ── */}
          <aside className="nas-sidebar">
            {/* Logo */}
            <div className="nas-sidebar-logo">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0 shadow-md shadow-primary/20">
                <Server className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-foreground dark:text-white leading-tight truncate">
                  Network Vault
                </div>
                <div className="text-[10px] text-muted-foreground truncate">NAS Control Panel</div>
              </div>
            </div>

            {/* Nav */}
            <div className="flex-1 py-2">
              {navGroups.map((group) => (
                <div key={group.label} className="nas-nav-section">
                  <div className="nas-nav-label">{group.label}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const isActive =
                        location === item.href ||
                        (item.href !== "/" && location.startsWith(item.href));
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          className={cn("nas-nav-item", isActive && "nas-nav-active")}
                        >
                          <item.icon
                            className={cn(
                              "h-[17px] w-[17px] flex-shrink-0",
                              isActive ? "text-primary" : "text-sidebar-foreground"
                            )}
                          />
                          <span className="truncate">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom user */}
            <div className="border-t border-sidebar-border p-3">
              <div className="flex items-center gap-2.5 px-1">
                <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-[13px] font-bold uppercase flex-shrink-0">
                  {user.username.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-semibold text-foreground truncate">
                    {user.username}
                  </div>
                  <div className="text-[10px] text-muted-foreground capitalize">{user.role}</div>
                </div>
                <button
                  onClick={onLogout}
                  title="Sign out"
                  className="h-7 w-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 flex items-center justify-center text-muted-foreground transition-colors flex-shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </aside>

          {/* ── Main panel ── */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Top bar */}
            <header className="nas-titlebar">
              {/* Breadcrumb */}
              <div className="flex items-center gap-1.5 text-[13px] min-w-0">
                <span className="text-muted-foreground">NAS</span>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50" />
                <span className="font-semibold text-foreground truncate">{title}</span>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  title={theme === "dark" ? "Light mode" : "Dark mode"}
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                </button>
                <div className="w-px h-5 bg-border mx-1" />
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center text-[11px] font-bold text-white uppercase">
                    {user.username.slice(0, 1)}
                  </div>
                  <span className="text-[12px] font-medium text-foreground hidden sm:inline">
                    {user.username}
                  </span>
                </div>
              </div>
            </header>

            {/* Page content */}
            <main className="nas-content">
              <div className="max-w-[1440px] mx-auto space-y-4">{children}</div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
