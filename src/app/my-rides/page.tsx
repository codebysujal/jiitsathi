"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Hourglass,
  Loader2,
  PlusCircle,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthContext";
import { WhatsAppRevealBox } from "@/components/WhatsAppRevealBox";
import { ReportModal } from "@/components/ReportModal";
import {
  acceptJoinRequest,
  deleteRideAndRequests,
  fetchIncomingRequests,
  fetchMyPostedRides,
  fetchMySentRequests,
  rejectJoinRequest,
removeAcceptedPassenger,
  withdrawJoinRequest,
} from "@/lib/rides";
import { formatRideDate, formatRideTime, getInitials } from "@/lib/helpers";
import type { JoinRequest, ReportTargetType, Ride } from "@/lib/types";

interface ReportTarget {
  type: ReportTargetType;
  id: string;
  label: string;
}

function MyRidesContent() {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<"posted" | "requested">("posted");
  const [postedRides, setPostedRides] = useState<Ride[]>([]);
  const [incoming, setIncoming] = useState<JoinRequest[]>([]);
  const [sent, setSent] = useState<JoinRequest[]>([]);
const TEST_STUDENT_PREVIEW = false;
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const [ridesData, incomingData, sentData] = await Promise.all([
        fetchMyPostedRides(user.uid),
        fetchIncomingRequests(user.uid),
        fetchMySentRequests(user.uid),
      ]);
      setPostedRides(ridesData);
      setIncoming(incomingData);
      setSent(
  TEST_STUDENT_PREVIEW
    ? incomingData.filter((req) => req.requesterId === "test_student_001")
    : sentData
);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your rides.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Group incoming requests by rideId
  const incomingByRide = useMemo(() => {
    const map = new Map<string, JoinRequest[]>();
    incoming.forEach((req) => {
      const list = map.get(req.rideId) || [];
      list.push(req);
      map.set(req.rideId, list);
    });
    return map;
  }, [incoming]);

  const pendingIncomingCount = useMemo(
    () => incoming.filter((r) => r.status === "pending").length,
    [incoming]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const handleAccept = async (req: JoinRequest) => {
    if (!user) return;
    setError("");
    setBusyId(req.id);
    try {
      await acceptJoinRequest(req, user.uid);
      showToast(`Accepted ${req.requesterName}! Your WhatsApp number is now visible to them.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept request.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (req: JoinRequest) => {
    setError("");
    setBusyId(req.id);
    try {
      await rejectJoinRequest(req.id);
      showToast(`Declined request from ${req.requesterName}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to decline request.");
    } finally {
      setBusyId(null);
    }
  };
const handleRemovePassenger = async (req: JoinRequest) => {
  if (!user) return;

  const seats = req.seatsRequested || 1;

  const ok = window.confirm(
    `Remove ${req.requesterName} from this ride? ${seats} ${
      seats === 1 ? "seat" : "seats"
    } will become available again.`
  );

  if (!ok) return;

  setError("");
  setBusyId(req.id);

  try {
    await removeAcceptedPassenger(req, user.uid);

    showToast(
      `${req.requesterName} removed. ${seats} ${
        seats === 1 ? "seat is" : "seats are"
      } available again.`
    );

    await loadAll();
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Could not remove passenger."
    );
  } finally {
    setBusyId(null);
  }
};
  const handleDeleteRide = async (ride: Ride) => {
    if (!user) return;
    const ok = window.confirm(
      `Delete your ride "${ride.from} → ${ride.to}"? This also removes its join requests.`
    );
    if (!ok) return;
    setError("");
    setBusyId(ride.id);
    try {
      await deleteRideAndRequests(ride.id, user.uid);
      showToast("Ride deleted.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete ride.");
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdraw = async (req: JoinRequest) => {
    setError("");
    setBusyId(req.id);
    try {
      await withdrawJoinRequest(req.id);
      showToast("Request withdrawn.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not withdraw request.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5 px-4 py-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Rides
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your ride posts and check join request statuses
          </p>
        </div>
        <Link
          href="/post"
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600"
        >
          <PlusCircle className="h-4 w-4" />
          Post Ride
        </Link>
      </div>

      {/* Warning if user has no phone saved */}
      {profile && !profile.hasPhone && pendingIncomingCount > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            Please add your WhatsApp number in{" "}
            <Link href="/profile" className="font-semibold underline underline-offset-2">
              Profile
            </Link>{" "}
            so you can accept pending requests.
          </p>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab("posted")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === "posted"
              ? "bg-white text-blue-800 shadow-xs dark:bg-slate-800 dark:text-sky-300"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          <span>Rides I Posted ({postedRides.length})</span>
          {pendingIncomingCount > 0 && (
            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
              {pendingIncomingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("requested")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === "requested"
              ? "bg-white text-blue-800 shadow-xs dark:bg-slate-800 dark:text-sky-300"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          My Requests ({sent.length})
        </button>
      </div>

      {toast && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {toast}
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-sky-400" />
          <p className="text-sm">Loading your rides...</p>
        </div>
      ) : tab === "posted" ? (
        postedRides.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <p className="font-semibold text-slate-900 dark:text-white">
              You haven&apos;t posted any rides yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Post a cab or auto and split the fare with JIITians.
            </p>
            <Link
              href="/post"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              <PlusCircle className="h-4 w-4" />
              Post your first ride
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {postedRides.map((ride) => {
              const requests = incomingByRide.get(ride.id) || [];
              const isPast = ride.departureTimestamp <= Date.now();
              return (
                <section
                  key={ride.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">
                          {ride.from} → {ride.to}
                        </h2>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-sky-300">
                          {ride.rideType}
                        </span>
                        {ride.girlsOnly && (
                          <span className="rounded-full bg-pink-50 px-2.5 py-0.5 text-xs font-semibold text-pink-700 dark:bg-pink-950/50 dark:text-pink-300">
                            Girls only
                          </span>
                        )}
                        {isPast && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Past
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatRideDate(ride.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatRideTime(ride.time)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                          <Users className="h-3.5 w-3.5" />
                          {ride.seatsAvailable} / {ride.seatsTotal} seats left
                        </span>
                        <span>₹{ride.costPerPerson}/person</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteRide(ride)}
                      disabled={busyId === ride.id}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-60 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>

                  {/* Incoming Join Requests */}
                  <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Join Requests ({requests.length})
                    </h3>

                    {requests.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No requests yet. Students can request to join from the Home board.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {requests.map((req) => (
                          <div
                            key={req.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/60"
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-sky-300">
                                {getInitials(req.requesterName)}
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {req.requesterName}
                                </p>
<p className="mt-0.5 text-xs font-semibold text-blue-700 dark:text-sky-300">
  {req.seatsRequested || 1}{" "}
  {(req.seatsRequested || 1) === 1 ? "seat" : "seats"} requested
</p>
                                {req.message && (
                                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                                    &ldquo;{req.message}&rdquo;
                                  </p>
                                )}
                                {req.status === "accepted" && (
                                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Accepted (WhatsApp shared)
                                  </span>
                                )}
                                {req.status === "rejected" && (
                                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                                    <XCircle className="h-3.5 w-3.5" />
                                    Declined
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {req.status === "pending" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleAccept(req)}
                                    disabled={
  busyId === req.id ||
  ride.seatsAvailable < (req.seatsRequested || 1)
}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {busyId === req.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" />
                                    )}

                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleReject(req)}
                                    disabled={busyId === req.id}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </>
                              )}
{req.status === "accepted" && (
  <button
    type="button"
    onClick={() => handleRemovePassenger(req)}
    disabled={busyId === req.id}
    className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
  >
    {busyId === req.id ? (
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
    ) : (
      <X className="h-3.5 w-3.5" />
    )}
    Remove passenger
  </button>
)}
                              <button
                                type="button"
                                title="Report user"
                                aria-label={`Report ${req.requesterName}`}
                                onClick={() =>
                                  setReportTarget({
                                    type: "user",
                                    id: req.requesterId,
                                    label: `${req.requesterName} (requested ${ride.from} → ${ride.to})`,
                                  })
                                }
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                              >
                                <Flag className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : sent.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="font-semibold text-slate-900 dark:text-white">
            No ride requests yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse upcoming rides on the Home board and tap &ldquo;Request to join&rdquo;.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Browse rides
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sent.map((req) => (
            <section
              key={req.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {req.rideFrom} → {req.rideTo}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {formatRideDate(req.rideDate)} at {formatRideTime(req.rideTime)} • {req.rideType} • ₹
                    {req.rideCostPerPerson}/person • Posted by{" "}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {req.posterName}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {req.status === "pending" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      <Hourglass className="h-3.5 w-3.5" />
                      Pending
                    </span>
                  )}
                  {req.status === "accepted" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accepted
                    </span>
                  )}
                  {req.status === "rejected" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      <XCircle className="h-3.5 w-3.5" />
                      Declined
                    </span>
                  )}
{req.status === "removed" && (
  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
    <XCircle className="h-3.5 w-3.5" />
    Removed by poster
  </span>
)}
                  <button
                    type="button"
                    title="Report ride / poster"
                    aria-label="Report ride"
                    onClick={() =>
                      setReportTarget({
                        type: "ride",
                        id: req.rideId,
                        label: `${req.rideFrom} → ${req.rideTo} (by ${req.posterName})`,
                      })
                    }
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {req.message && (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Your note: &ldquo;{req.message}&rdquo;
                </p>
              )}

              {/* Privacy guarantee: WhatsApp number appears ONLY after acceptance! */}
              {req.status === "accepted" && req.posterPhone && (
                <WhatsAppRevealBox
                  phone={req.posterPhone}
                  posterName={req.posterName}
                  routeLabel={`${req.rideFrom} → ${req.rideTo}`}
                />
              )}

              {req.status === "pending" && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleWithdraw(req)}
                    disabled={busyId === req.id}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-rose-600 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Withdraw request
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type || "ride"}
        targetId={reportTarget?.id || ""}
        targetLabel={reportTarget?.label || ""}
      />
    </div>
  );
}

export default function MyRidesPage() {
  return (
    <AuthGate>
      <MyRidesContent />
    </AuthGate>
  );
}
