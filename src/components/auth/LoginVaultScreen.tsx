"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import {
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  KeyRound,
} from "lucide-react";
import { VaultLoginScene } from "@/components/three/VaultLoginScene";

export function LoginVaultScreen() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const lockRingRef = useRef<SVGCircleElement | null>(null);
  const shackleRef = useRef<SVGPathElement | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [introDone, setIntroDone] = useState(false);

  // Opening cinematic lock seal animation on mount
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setIntroDone(true),
      });

      if (lockRingRef.current) {
        tl.fromTo(
          lockRingRef.current,
          { strokeDashoffset: 280, rotation: -120, transformOrigin: "50% 50%" },
          {
            strokeDashoffset: 0,
            rotation: 0,
            duration: 1.15,
            ease: "power3.out",
          }
        );
      }

      if (shackleRef.current) {
        tl.fromTo(
          shackleRef.current,
          { y: -6, opacity: 0.4 },
          { y: 0, opacity: 1, duration: 0.45, ease: "bounce.out" },
          "-=0.4"
        );
      }

      if (cardRef.current) {
        tl.fromTo(
          cardRef.current,
          { opacity: 0, y: 28, scale: 0.95 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.85,
            ease: "power3.out",
          },
          "-=0.6"
        );
      }
    });

    return () => ctx.revert();
  }, []);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || unlocking) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 7).toFixed(2)),
      ry: Number((px * 7).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || unlocking) return;

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || "Access Denied. Invalid credentials.");
        if (cardRef.current) {
          gsap.fromTo(
            cardRef.current,
            { x: -9 },
            {
              x: 0,
              duration: 0.45,
              ease: "elastic.out(1, 0.3)",
              clearProps: "x",
            }
          );
        }
        setLoading(false);
        return;
      }

      // Play unlock animation
      setUnlocking(true);
      if (shackleRef.current) {
        gsap.to(shackleRef.current, {
          y: -8,
          duration: 0.45,
          ease: "back.out(2)",
        });
      }

      setTimeout(() => {
        router.replace(data.redirectTo || "/vault");
        router.refresh();
      }, 900);
    } catch {
      setErrorMsg("Access Denied. Unable to reach authentication server.");
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center px-4 py-10 overflow-hidden">
      {/* 3D WebGL Background */}
      <VaultLoginScene unlocking={unlocking} />

      {/* Atmospheric violet radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.22),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(192,38,211,0.16),transparent_55%)]"
      />

      {/* Login Glassmorphism Card */}
      <div
        className="relative z-10 w-full max-w-md"
        style={{ perspective: "1200px" }}
      >
        <div
          ref={cardRef}
          onPointerMove={handleCardPointerMove}
          onPointerLeave={resetTilt}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: "transform 0.18s ease-out",
          }}
          className="glass-vault rounded-3xl p-7 sm:p-9 relative overflow-hidden"
        >
          {/* Top specular neon edge */}
          <div
            aria-hidden="true"
            className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-purple-400/80 to-transparent"
          />

          {/* Animated Lock Seal */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="relative w-20 h-20 flex items-center justify-center mb-4">
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="rgba(168,85,247,0.16)"
                  strokeWidth="2"
                />
                <circle
                  ref={lockRingRef}
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="url(#vaultLockGrad)"
                  strokeWidth="2.5"
                  strokeDasharray="280"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="vaultLockGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#e879f9" />
                    <stop offset="50%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#6366f1" />
                  </linearGradient>
                </defs>
              </svg>

              <div
                className={`w-13 h-13 rounded-2xl flex items-center justify-center transition-colors duration-500 ${
                  unlocking
                    ? "bg-emerald-500/20 border border-emerald-400/50 shadow-[0_0_28px_rgba(16,185,129,0.5)]"
                    : "bg-purple-500/15 border border-purple-400/35 shadow-[0_0_28px_rgba(168,85,247,0.35)]"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className={`w-6 h-6 transition-colors duration-300 ${
                    unlocking ? "text-emerald-300" : "text-purple-200"
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    ref={shackleRef}
                    d="M7 11V7a5 5 0 0 1 10 0v4"
                  />
                  <rect x="4" y="11" width="16" height="10" rx="2.5" />
                  <circle cx="12" cy="16" r="1.2" fill="currentColor" />
                </svg>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-400/25 text-[11px] font-mono uppercase tracking-[0.22em] text-purple-200/90 mb-3">
              <Sparkles className="w-3 h-3 text-fuchsia-300" />
              {unlocking
                ? "ACCESS GRANTED"
                : introDone
                  ? "ENCRYPTED DIGITAL VAULT"
                  : "INITIALIZING SEAL"}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[0.14em] text-white neon-text-glow">
              PRIVATE SPACE
            </h1>
            <p className="mt-2 text-sm sm:text-base text-purple-200/80 tracking-wide">
              Your Memories. Your World.
            </p>
          </div>

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="vault-username"
                className="block text-xs font-mono uppercase tracking-[0.18em] text-purple-200/75 mb-2"
              >
                Identity Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vault-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                  disabled={loading || unlocking}
                  placeholder="Enter private username"
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 focus:border-fuchsia-400/70 focus:outline-none focus:ring-2 focus:ring-purple-500/30 pl-10 pr-4 py-3 text-sm text-white placeholder:text-purple-300/35 transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="vault-password"
                className="block text-xs font-mono uppercase tracking-[0.18em] text-purple-200/75 mb-2"
              >
                Vault Passkey
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="vault-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={loading || unlocking}
                  placeholder="Enter private passkey"
                  className="w-full rounded-xl bg-black/45 border border-purple-400/25 focus:border-fuchsia-400/70 focus:outline-none focus:ring-2 focus:ring-purple-500/30 pl-10 pr-11 py-3 text-sm text-white placeholder:text-purple-300/35 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-purple-300/65 hover:text-white hover:bg-purple-500/20 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.div
                  key="auth-error"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-rose-950/60 border border-rose-500/45 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {unlocking && (
                <motion.div
                  key="auth-success"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/45 px-3.5 py-2.5 text-xs text-emerald-200"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Credentials verified. Opening private vault...</span>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading || unlocking}
              className="btn-luxury-purple w-full rounded-xl py-3.5 px-5 font-display text-sm font-semibold tracking-[0.18em] text-white uppercase flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed mt-2"
            >
              {unlocking ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  VAULT UNLOCKED
                </>
              ) : loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  VERIFYING...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  UNLOCK EXPERIENCE
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-purple-400/15 flex items-center justify-between text-[11px] font-mono text-purple-300/55">
            <span>SERVER-SIDE SESSION</span>
            <span>PRIVATE ACCESS ONLY</span>
          </div>
        </div>
      </div>
    </main>
  );
}
