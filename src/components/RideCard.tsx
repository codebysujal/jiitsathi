"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Car,
  Clock,
  Flag,
  IndianRupee,
  MapPin,
  ShieldAlert,
  Users,
  CheckCircle2,
  Hourglass,
  XCircle,
} from "lucide-react";
import type { Gender, JoinRequest, Ride } from "@/lib/types";
import { cleanDisplayName, formatRideDate, formatRideTime, getInitials } from "@/lib/helpers";
import { WhatsAppRevealBox } from "./WhatsAppRevealBox";

interface RideCardProps {
  ride: Ride;
  currentUserId: string;
  currentUserGender: Gender;
  myRequest?: JoinRequest;
  onRequestJoin: (ride: Ride) => void;
  onReport: (ride: Ride) => void;
}

function rideTypeStyle(type: Ride["rideType"]) {
  switch (type) {
    case "Cab":
      return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-sky-300 dark:border-blue-900";
    case "Auto":
      return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900";
    case "Own car":
      return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900";
  }
}

export function RideCard({
  ride,
  currentUserId,
  currentUserGender,
  myRequest,
  onRequestJoin,
  onReport,
}: RideCardProps) {
  const posterDisplayName = cleanDisplayName(ride.posterName);
const isMyRide = ride.posterId === currentUserId;
  const isFull = ride.seatsAvailable <= 0 || ride.status === "full";
  const blockedByGirlsOnly = ride.girlsOnly && !isMyRide && currentUserGender !== "female";

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900">
      <div className="space-y-3">
        {/* Top Row: Badges + Report */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${rideTypeStyle(
                ride.rideType
              )}`}
            >
              <Car className="h-3 w-3" />
              {ride.rideType}
            </span>
            {ride.girlsOnly && (
              <span className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2.5 py-0.5 text-xs font-semibold text-pink-700 dark:border-pink-900/70 dark:bg-pink-950/50 dark:text-pink-300">
                Girls only
              </span>
            )}
            {isFull && (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Full
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onReport(ride)}
            title="Report this ride"
            aria-label="Report this ride"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
          >
            <Flag className="h-4 w-4" />
          </button>
        </div>

        {/* Route */}
        <div className="flex items-start gap-2">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-base font-bold text-slate-900 dark:text-white">
            <span>{ride.from}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{ride.to}</span>
          </div>
        </div>

        {/* Meta Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 sm:flex sm:flex-wrap sm:gap-x-4 sm:gap-y-1.5 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
            {formatRideDate(ride.date)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
            {formatRideTime(ride.time)}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-100">
            <Users className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
            {ride.seatsAvailable} {ride.seatsAvailable === 1 ? "seat" : "seats"} left
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {ride.costPerPerson}/person
          </span>
        </div>

        {/* Optional Note */}
        {ride.note && (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            {ride.note}
          </p>
        )}

        {/* Poster row */}
        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-800 dark:bg-blue-950 dark:text-sky-300">
            {getInitials(posterDisplayName)}
          </div>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Posted by <span className="font-semibold text-slate-800 dark:text-slate-200">{posterDisplayName}</span>
          </span>
        </div>
      </div>

      {/* Footer Action */}
      <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
        {isMyRide ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-blue-700 dark:text-sky-400">
              Your ride post
            </span>
            <Link
              href="/my-rides"
              className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/70 dark:text-sky-300 dark:hover:bg-blue-900/70"
            >
              Manage requests
            </Link>
          </div>
        ) : myRequest?.status === "accepted" && myRequest.posterPhone ? (
          <WhatsAppRevealBox
            phone={myRequest.posterPhone}
            posterName={ride.posterName}
            routeLabel={`${ride.from} → ${ride.to}`}
          />
        ) : myRequest?.status === "accepted" ? (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Accepted — view details in My Rides
          </div>
        ) : myRequest?.status === "pending" ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <span className="inline-flex items-center gap-1.5">
              <Hourglass className="h-3.5 w-3.5" />
              Request pending
            </span>
            <Link href="/my-rides" className="underline underline-offset-2">
              View
            </Link>
          </div>
       ) : myRequest?.status === "rejected" ? (
  <div className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
    <XCircle className="h-4 w-4" />
    Request declined
  </div>
) : myRequest?.status === "removed" ? (
  <div className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
    <XCircle className="h-4 w-4" />
    Removed by poster — you can&apos;t request this ride again
  </div>
) : isFull ? (
          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-400 dark:bg-slate-800 dark:text-slate-500"
          >
            No seats left
          </button>
        ) : blockedByGirlsOnly ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-pink-50 px-3 py-2 text-xs text-pink-800 dark:bg-pink-950/40 dark:text-pink-200">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              Girls only ride
            </span>
            {currentUserGender === "" && (
              <Link href="/profile" className="font-semibold underline underline-offset-2">
                Set gender
              </Link>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onRequestJoin(ride)}
            className="w-full rounded-xl bg-blue-700 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 active:scale-[0.99] dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Request to join
          </button>
        )}
      </div>
    </article>
  );
}
