"use client";

import { AlertTriangle } from "lucide-react";

export function FirebaseSetupBanner() {
  return (
    <div className="mx-auto my-6 max-w-2xl rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-sm dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-2 text-sm">
          <h2 className="font-semibold">Firebase is not configured yet</h2>
          <p className="text-amber-900/90 dark:text-amber-100/80">
            Copy <code className="rounded bg-amber-200/70 px-1.5 py-0.5 text-xs dark:bg-amber-900/70">.env.example</code> to{" "}
            <code className="rounded bg-amber-200/70 px-1.5 py-0.5 text-xs dark:bg-amber-900/70">.env.local</code>, paste your
            Firebase project keys, enable Google Sign-In &amp; Firestore, and restart the dev server.
          </p>
          <p className="text-xs text-amber-800 dark:text-amber-200/80">
            Full step-by-step instructions and security rules are in <code>README.md</code> and <code>firestore.rules</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
