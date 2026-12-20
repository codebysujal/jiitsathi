"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthContext";
import { RideCard } from "@/components/RideCard";
import { JoinRequestModal } from "@/components/JoinRequestModal";
import { ReportModal } from "@/components/ReportModal";
import {
  createJoinRequest,
  fetchMySentRequests,
  fetchUpcomingRides,
} from "@/lib/rides";
import type { JoinRequest, Ride } from "@/lib/types";

function RideBoard() {
  const { user, profile } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [fromQuery, setFromQuery] = useState("");
  const [toQuery, setToQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [seatsOnly, setSeatsOnly] = useState(true);
  const [girlsOnlyFilter, setGirlsOnlyFilter] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  // Modals
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [reportRide, setReportRide] = useState<Ride | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [upcoming, sent] = await Promise.all([
          fetchUpcomingRides(),
          fetchMySentRequests(user.uid),
        ]);
        setRides(upcoming);
        setMyRequests(sent);
      } catch (err) {
        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "Could not load rides. Check your Firestore rules and internet connection."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Quick lookup map: rideId -> JoinRequest
  const requestByRideId = useMemo(() => {
    const map = new Map<string, JoinRequest>();
    myRequests.forEach((req) => map.set(req.rideId, req));
    return map;
  }, [myRequests]);

  // Filtered rides (past rides are already hidden by fetchUpcomingRides, and checked again live)
  const filteredRides = useMemo(() => {
    const now = Date.now();
    const fromLower = fromQuery.trim().toLowerCase();
    const toLower = toQuery.trim().toLowerCase();

    return rides.filter((ride) => {
      if (ride.departureTimestamp <= now) return false;
      if (seatsOnly && ride.seatsAvailable <= 0) return false;
      if (girlsOnlyFilter && !ride.girlsOnly) return false;
      if (dateFilter && ride.date !== dateFilter) return false;
      if (fromLower && !ride.from.toLowerCase().includes(fromLower)) return false;
      if (toLower && !ride.to.toLowerCase().includes(toLower)) return false;
      return true;
    });
  }, [rides, fromQuery, toQuery, dateFilter, seatsOnly, girlsOnlyFilter]);

  const hasActiveFilters = Boolean(
    fromQuery || toQuery || dateFilter || !seatsOnly || girlsOnlyFilter
  );

  const resetFilters = () => {
    setFromQuery("");
    setToQuery("");
    setDateFilter("");
    setSeatsOnly(true);
    setGirlsOnlyFilter(false);
  };

  const swapLocations = () => {
    setFromQuery(toQuery);
    setToQuery(fromQuery);
  };

  const handleConfirmJoin = async (
  ride: Ride,
  message: string,
  seatsRequested: number
) => {
  if (!profile) return;

  await createJoinRequest(ride, profile, message, seatsRequested);

  setToast(
    `Request for ${seatsRequested} ${
      seatsRequested === 1 ? "seat" : "seats"
    } sent to ${ride.posterName}!`
  );

  setTimeout(() => setToast(""), 3500);
  await loadData(true);
};

  return (
    <div className="space-y-5 px-4 py-5">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Upcoming Rides
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Newest posts first • Past rides hide automatically
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
          <Link
            href="/post"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <PlusCircle className="h-4 w-4" />
            Post Ride
          </Link>
        </div>
      </div>

      {/* Missing Phone Gentle Reminder */}
      {profile && !profile.hasPhone && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-200">
          <span>
            Add your WhatsApp number in Profile so you can accept ride requests smoothly.
          </span>
          <Link
            href="/profile"
            className="font-semibold text-blue-700 underline underline-offset-2 dark:text-sky-300"
          >
            Complete profile →
          </Link>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {toast}
        </div>
      )}

      {/* Filters Card */}
      <section
        className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${
          showFilters ? "block" : "hidden sm:block"
        }`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          {/* From */}
          <div className="relative sm:col-span-4">
            <label htmlFor="filter-from" className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              From
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="filter-from"
                type="text"
                value={fromQuery}
                onChange={(e) => setFromQuery(e.target.value)}
                placeholder="e.g. JIIT Sector 62"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Swap button (desktop) */}
          <div className="hidden items-end justify-center sm:col-span-1 sm:flex">
            <button
              type="button"
              onClick={swapLocations}
              title="Swap From & To"
              aria-label="Swap From and To"
              className="mb-0.5 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-blue-700 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          {/* To */}
          <div className="sm:col-span-4">
            <label htmlFor="filter-to" className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              To
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="filter-to"
                type="text"
                value={toQuery}
                onChange={(e) => setToQuery(e.target.value)}
                placeholder="e.g. Botanical Garden"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Date */}
          <div className="sm:col-span-3">
            <label htmlFor="filter-date" className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Date
            </label>
            <input
              id="filter-date"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-10 w-full min-w-0 appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Toggle Pills Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:has-[:checked]:border-blue-500 dark:has-[:checked]:bg-blue-950/60 dark:has-[:checked]:text-sky-200">
              <input
                type="checkbox"
                checked={seatsOnly}
                onChange={(e) => setSeatsOnly(e.target.checked)}
                className="accent-blue-700"
              />
              Seats available only
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition has-[:checked]:border-pink-400 has-[:checked]:bg-pink-50 has-[:checked]:text-pink-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:has-[:checked]:border-pink-500 dark:has-[:checked]:bg-pink-950/50 dark:has-[:checked]:text-pink-200">
              <input
                type="checkbox"
                checked={girlsOnlyFilter}
                onChange={(e) => setGirlsOnlyFilter(e.target.checked)}
                className="accent-pink-600"
              />
              Girls only
            </label>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Rides Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-sky-400" />
          <p className="text-sm">Fetching upcoming rides...</p>
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No matching upcoming rides
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? "Try clearing your filters or be the first to post this route."
              : "Be the first to share a cab or auto with fellow JIITians!"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Clear filters
              </button>
            )}
            <Link
              href="/post"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
            >
              <PlusCircle className="h-4 w-4" />
              Post a Ride
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing {filteredRides.length} upcoming {filteredRides.length === 1 ? "ride" : "rides"}
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredRides.map((ride) => (
              <RideCard
                key={ride.id}
                ride={ride}
                currentUserId={user?.uid || ""}
                currentUserGender={profile?.gender || ""}
                myRequest={requestByRideId.get(ride.id)}
                onRequestJoin={(r) => setSelectedRide(r)}
                onReport={(r) => setReportRide(r)}
              />
            ))}
          </div>
        </>
      )}

      {/* Join Request Modal */}
      <JoinRequestModal
        ride={selectedRide}
        onClose={() => setSelectedRide(null)}
        onConfirm={handleConfirmJoin}
      />

      {/* Report Ride Modal */}
      <ReportModal
        open={Boolean(reportRide)}
        onClose={() => setReportRide(null)}
        targetType="ride"
        targetId={reportRide?.id || ""}
        targetLabel={
          reportRide
            ? `${reportRide.from} → ${reportRide.to} (by ${reportRide.posterName})`
            : ""
        }
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <AuthGate>
      <RideBoard />
    </AuthGate>
  );
}
