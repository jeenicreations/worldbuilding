"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FileText,
  Home,
  Images,
  Lock,
  LogOut,
  Menu,
  Settings,
  Shield,
  X,
} from "lucide-react";

interface VaultNavbarProps {
  username: string;
  vaultTitle: string;
}

const NAV_ITEMS = [
  { href: "/vault", label: "Home", icon: Home },
  { href: "/gallery", label: "Gallery", icon: Images },
  { href: "/pdfs", label: "PDF Vault", icon: FileText },
  { href: "/admin", label: "Admin", icon: Settings },
];

export function VaultNavbar({ username, vaultTitle }: VaultNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3 pb-2">
      <nav className="mx-auto max-w-7xl glass-vault rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <Link
          href="/vault"
          className="flex items-center gap-3 group min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-600/25 border border-purple-400/40 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.35)] group-hover:scale-105 transition-transform shrink-0">
            <Lock className="w-4 h-4 text-purple-200" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-bold tracking-[0.14em] text-white truncate">
              {vaultTitle}
            </p>
            <p className="text-[10px] font-mono text-purple-300/70 tracking-wider flex items-center gap-1">
              <Shield className="w-2.5 h-2.5 text-emerald-400" />
              UNLOCKED • {username}
            </p>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium tracking-wide flex items-center gap-2 transition-all ${
                  active
                    ? "bg-purple-500/25 text-white border border-purple-400/45 shadow-[0_0_20px_rgba(168,85,247,0.25)]"
                    : "text-purple-200/75 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop Logout + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-medium text-rose-200 transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            {loggingOut ? "Locking..." : "Lock Vault"}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-xl bg-white/5 border border-purple-400/20 text-purple-100 hover:bg-purple-500/20 transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden mx-auto max-w-7xl mt-2 glass-vault rounded-2xl p-3 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 ${
                  active
                    ? "bg-purple-500/25 text-white border border-purple-400/45"
                    : "text-purple-200/80 hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-sm font-medium text-rose-200 flex items-center gap-2.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {loggingOut ? "Locking Vault..." : "Lock Vault & Logout"}
          </button>
        </div>
      )}
    </header>
  );
}
