import { useState, FormEvent } from "react";
import { Server, Eye, EyeOff, HardDrive, Shield, Wifi, Lock } from "lucide-react";

interface LoginPageProps {
  onLogin: (username: string, password: string) => Promise<string | null>;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const err = await onLogin(username, password);
    if (err) setError(err);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-blue-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 flex items-center justify-center p-4">

      <div className="w-full max-w-[900px] flex flex-col lg:flex-row items-center gap-12">

        {/* ── Left: branding ── */}
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-xl shadow-primary/25 mb-6">
            <Server className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Network Vault
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-base">
            NAS Management &amp; Control Panel
          </p>

          <div className="mt-8 space-y-3 hidden lg:block">
            {[
              { icon: HardDrive, title: "Storage management", desc: "Volumes, RAID, and disk health" },
              { icon: Shield, title: "Access control", desc: "Users, groups, and permissions" },
              { icon: Wifi, title: "File services", desc: "SMB, NFS, FTP and SFTP" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">{title}</div>
                  <div className="text-[12px] text-slate-500 dark:text-slate-400">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right: login card ── */}
        <div className="w-full max-w-[380px] bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {/* Card header */}
          <div className="px-8 pt-8 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-1">
              <Lock className="h-4 w-4 text-primary" />
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">Sign in</h2>
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400">
              Enter your administrator credentials
            </p>
          </div>

          <div className="px-8 py-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="username" className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                  Account
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-[13px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full h-10 px-3 pr-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-[13px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    onClick={() => setShowPw((s) => !s)}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-[12px] text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-lg px-3 py-2.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-red-500 flex-shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-60 text-white text-[13px] font-semibold transition-all shadow-md shadow-primary/20 mt-1"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Signing in…
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>
          </div>

          <div className="px-8 py-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-400 text-center">
              Default: <span className="font-mono text-slate-500 dark:text-slate-300">admin / admin</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
