"use client";

import React from "react";
import { Loader2, ShieldCheck, Car, Users, Lock } from "lucide-react";
import { useAuth } from "./AuthContext";
import { FirebaseSetupBanner } from "./FirebaseSetupBanner";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, isConfigured, signInWithGoogle, authError } = useAuth();

  if (!isConfigured) {
    return (
      <div className="px-4 py-6">
        <FirebaseSetupBanner />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600 dark:text-sky-400" />
        <p className="text-sm font-medium">Loading JIITSathi...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 sm:py-16">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {/* JIIT Blue Hero Strip */}
          <div className="bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 px-6 py-8 text-white">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5" />
              JIIT Students Only
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Share rides with fellow JIITians
            </h1>
            <p className="mt-2 text-sm text-blue-100">
              No more scrolling through messy WhatsApp groups. Find cabs, autos, and carpools from
              Sector 62 &amp; 128 in seconds.
            </p>
          </div>

          <div className="space-y-6 p-6">
            {/* Quick Feature Highlights */}
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <Car className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Easy Filters</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Date, route &amp; seats</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Private Phone</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Shared after accept</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">Girls Only</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Optional ride filter</p>
                </div>
              </div>
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={signInWithGoogle}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-700 px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.99] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <svg className="h-5 w-5 rounded-full bg-white p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with JIIT Google Account
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Only <span className="font-semibold text-slate-700 dark:text-slate-200">@mail.jiit.ac.in</span>{" "}
              and <span className="font-semibold text-slate-700 dark:text-slate-200">@jiit.ac.in</span> emails
              are accepted.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
