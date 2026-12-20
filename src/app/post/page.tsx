"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Car, Loader2, PlusCircle } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthContext";
import { createRide } from "@/lib/rides";
import {
  getDefaultTimeString,
  getTodayDateString,
  toDepartureTimestamp,
} from "@/lib/helpers";
import { POPULAR_LOCATIONS, RIDE_TYPES, type RideType } from "@/lib/types";

function PostRideForm() {
  const router = useRouter();
  const { user, profile } = useAuth();

  const [from, setFrom] = useState("JIIT Sector 62");
  const [to, setTo] = useState("");
  const [date, setDate] = useState(getTodayDateString());
  const [time, setTime] = useState(getDefaultTimeString());
  const [seatsAvailable, setSeatsAvailable] = useState(3);
  const [costPerPerson, setCostPerPerson] = useState("150");
  const [rideType, setRideType] = useState<RideType>("Cab");
  const [girlsOnly, setGirlsOnly] = useState(false);
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setError("");

    if (!from.trim() || !to.trim()) {
      setError("Please enter both starting location and destination.");
      return;
    }

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setError("From and To locations cannot be the same.");
      return;
    }

    const departureMs = toDepartureTimestamp(date, time);
    if (departureMs <= Date.now()) {
      setError("Please choose a future date and time.");
      return;
    }

    if (girlsOnly && profile.gender !== "female") {
      setError(
        "To post a Girls only ride, please set your gender to Female in your Profile first."
      );
      return;
    }

    setSubmitting(true);
    try {
      await createRide({
        posterId: user.uid,
        posterName: profile.name || user.displayName || "JIIT Student",
        posterGender: profile.gender,
        from,
        to,
        date,
        time,
        seatsAvailable,
        costPerPerson: Number(costPerPerson) || 0,
        rideType,
        girlsOnly,
        note,
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post ride. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Post a Ride
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Sharing as{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {profile?.name || "Student"}
          </span>
        </p>
      </div>

      {/* Warning if WhatsApp number not saved yet */}
      {profile && !profile.hasPhone && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">WhatsApp number missing</p>
            <p className="mt-0.5">
              You can post now, but you&apos;ll need a WhatsApp number in your{" "}
              <Link href="/profile" className="font-semibold underline underline-offset-2">
                Profile
              </Link>{" "}
              before you can accept join requests. It stays private until you accept someone.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        {/* From & To */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="from" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              From *
            </label>
            <input
              id="from"
              type="text"
              required
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder="e.g. JIIT Sector 62"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="to" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              To *
            </label>
            <input
              id="to"
              type="text"
              required
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="e.g. New Delhi Railway Station"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Quick Destination Chips */}
        <div>
          <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Quick fill destination:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_LOCATIONS.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setTo(loc)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-sky-300"
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

        {/* Date & Time */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Date *
            </label>
            <input
              id="date"
              type="date"
              required
              min={getTodayDateString()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="time" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Time *
            </label>
            <input
              id="time"
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="h-11 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Ride Type */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Ride Type *
          </span>
          <div className="grid grid-cols-3 gap-2">
            {RIDE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setRideType(type)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-semibold transition ${
                  rideType === type
                    ? "border-blue-600 bg-blue-50 text-blue-800 dark:border-blue-500 dark:bg-blue-950/70 dark:text-sky-200"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Car className="h-4 w-4" />
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Seats & Cost */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="seats" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Seats Available *
            </label>
            <input
              id="seats"
              type="number"
              required
              min={1}
              max={8}
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="cost" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Approx ₹ / Person *
            </label>
            <input
              id="cost"
              type="number"
              required
              min={0}
              max={10000}
              step="any"
              value={costPerPerson}
              onChange={(e) => setCostPerPerson(e.target.value)}
              placeholder="150"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Girls Only Toggle */}
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-pink-200 bg-pink-50/70 p-3.5 dark:border-pink-900/60 dark:bg-pink-950/30">
          <div>
            <p className="text-sm font-semibold text-pink-900 dark:text-pink-200">
              Girls only ride
            </p>
            <p className="text-xs text-pink-700/80 dark:text-pink-300/80">
              Only female students can send a join request for this ride.
            </p>
          </div>
          <input
            type="checkbox"
            checked={girlsOnly}
            onChange={(e) => setGirlsOnly(e.target.checked)}
            className="h-5 w-5 accent-pink-600"
          />
        </label>

        {/* Note */}
        <div>
          <label htmlFor="note" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Note (optional)
          </label>
          <textarea
            id="note"
            rows={3}
            maxLength={240}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Leaving from Gate 1, booking Uber Go, light luggage only..."
           className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 active:scale-[0.99] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PlusCircle className="h-4 w-4" />
          )}
          Publish Ride
        </button>
      </form>
    </div>
  );
}

export default function PostRidePage() {
  return (
    <AuthGate>
      <PostRideForm />
    </AuthGate>
  );
}
