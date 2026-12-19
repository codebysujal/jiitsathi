"use client";

import { useState } from "react";
import { Loader2, Send, X } from "lucide-react";
import type { Ride } from "@/lib/types";
import { formatRideDate, formatRideTime } from "@/lib/helpers";

interface JoinRequestModalProps {
  ride: Ride | null;
  onClose: () => void;
 onConfirm: (ride: Ride, message: string, seatsRequested: number) => Promise<void>;
}

export function JoinRequestModal({
  ride,
  onClose,
  onConfirm,
}: JoinRequestModalProps) {
  const [message, setMessage] = useState("");
const [seatsRequested, setSeatsRequested] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!ride) return null;

  const handleClose = () => {
    setMessage("");
    setError("");
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onConfirm(ride, message, seatsRequested);
      setMessage("");
setSeatsRequested(1);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Request to join ride
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl bg-blue-50 p-3.5 text-sm dark:bg-blue-950/40">
          <p className="font-semibold text-blue-950 dark:text-blue-100">
            {ride.from} → {ride.to}
          </p>
          <p className="mt-0.5 text-xs text-blue-800/80 dark:text-sky-300/80">
            {formatRideDate(ride.date)} at {formatRideTime(ride.time)} • Posted by {ride.posterName} • ₹{ride.costPerPerson}/person
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
  {/* Seats needed */}
  <div>
    <label
      htmlFor="seats-requested"
      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
    >
      Seats needed
    </label>

    <select
      id="seats-requested"
      value={seatsRequested}
      onChange={(e) => setSeatsRequested(Number(e.target.value))}
      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
    >
      {Array.from({ length: ride.seatsAvailable }, (_, i) => i + 1).map(
        (count) => (
          <option key={count} value={count}>
            {count} {count === 1 ? "seat" : "seats"}
          </option>
        )
      )}
    </select>

    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
      Select 2 or more if you&apos;re booking for friends too.
    </p>
  </div>

  {/* Message */}
  <div>
    <label
      htmlFor="join-message"
      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
    >
      Short message (optional)
    </label>
            <input
              id="join-message"
              type="text"
              maxLength={160}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Joining from Gate 1, have 1 backpack"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Once <span className="font-medium text-slate-700 dark:text-slate-200">{ride.posterName}</span> accepts
            your request, you&apos;ll see their WhatsApp number on your My Rides page.
          </p>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
