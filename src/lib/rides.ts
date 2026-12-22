import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  addDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { getMillis, isValidPhoneNumber, toDepartureTimestamp } from "./helpers";
import type {
  Gender,
  JoinRequest,
  ReportTargetType,
  Ride,
  RideType,
  UserProfile,
} from "./types";

function requireDb() {
  if (!db) {
    throw new Error("Firebase is not configured yet. Please set up .env.local first.");
  }
  return db;
}

// -----------------------------------------------------------------------------
// USERS & PRIVATE CONTACT NUMBER
// -----------------------------------------------------------------------------

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function fetchMyPrivatePhone(uid: string): Promise<string> {
  const firestore = requireDb();
  const snap = await getDoc(doc(firestore, "users", uid, "private", "contact"));
  if (!snap.exists()) return "";
  return (snap.data()?.phone as string) || "";
}

export async function saveUserProfile(
  uid: string,
  email: string,
  photoURL: string,
  data: { name: string; phone: string; gender: Gender }
): Promise<UserProfile> {
  const firestore = requireDb();
  const trimmedPhone = data.phone.trim();
  const hasPhone = isValidPhoneNumber(trimmedPhone);

  const publicProfile: UserProfile = {
    uid,
    name: data.name.trim(),
    email,
    photoURL,
    gender: data.gender,
    hasPhone,
    updatedAt: serverTimestamp(),
  };

  // 1. Public profile (NO phone number!)
  await setDoc(doc(firestore, "users", uid), publicProfile, { merge: true });

  // 2. Private WhatsApp number (strictly owner-only!)
  if (trimmedPhone) {
    await setDoc(
      doc(firestore, "users", uid, "private", "contact"),
      {
        phone: trimmedPhone,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return publicProfile;
}

// -----------------------------------------------------------------------------
// RIDES
// -----------------------------------------------------------------------------

export interface CreateRideInput {
  posterId: string;
  posterName: string;
  posterGender: Gender;
  from: string;
  to: string;
  date: string;
  time: string;
  seatsAvailable: number;
  costPerPerson: number;
  rideType: RideType;
  girlsOnly: boolean;
  note: string;
}

export async function createRide(input: CreateRideInput): Promise<string> {
  const firestore = requireDb();
  const seats = Math.max(1, Math.min(8, Math.floor(Number(input.seatsAvailable))));
  const cost = Math.max(0, Number(input.costPerPerson) || 0);
  const departureTimestamp = toDepartureTimestamp(input.date, input.time);

  const ref = await addDoc(collection(firestore, "rides"), {
    posterId: input.posterId,
    posterName: input.posterName.trim(),
    posterGender: input.posterGender,
    from: input.from.trim(),
    to: input.to.trim(),
    date: input.date,
    time: input.time,
    departureTimestamp,
    seatsTotal: seats,
    seatsAvailable: seats,
    costPerPerson: cost,
    rideType: input.rideType,
    girlsOnly: Boolean(input.girlsOnly),
    note: input.note.trim(),
    status: "open",
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

/**
 * Fetch recent rides ordered newest-first.
 * Uses a single-field orderBy so no composite Firestore index is required.
 */
export async function fetchUpcomingRides(): Promise<Ride[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "rides"),
    orderBy("createdAt", "desc"),
    limit(120)
  );
  const snap = await getDocs(q);
  const now = Date.now();

  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Ride, "id">) }))
    .filter((ride) => ride.status !== "cancelled" && ride.departureTimestamp > now);
}

export async function fetchMyPostedRides(uid: string): Promise<Ride[]> {
  const firestore = requireDb();
  const q = query(collection(firestore, "rides"), where("posterId", "==", uid));
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ride, "id">) }));
  return list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
}

export async function cancelRide(rideId: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "rides", rideId), {
    status: "cancelled",
  });
}

export async function deleteRideAndRequests(rideId: string, posterId: string): Promise<void> {
  const firestore = requireDb();
  const reqQ = query(
    collection(firestore, "joinRequests"),
    where("posterId", "==", posterId)
  );
  const reqSnap = await getDocs(reqQ);
  const batch = writeBatch(firestore);

  reqSnap.docs.forEach((d) => {
    if (d.data().rideId === rideId) {
      batch.delete(d.ref);
    }
  });
  batch.delete(doc(firestore, "rides", rideId));
  await batch.commit();
}

// -----------------------------------------------------------------------------
// JOIN REQUESTS
// -----------------------------------------------------------------------------

export async function fetchMySentRequests(uid: string): Promise<JoinRequest[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "joinRequests"),
    where("requesterId", "==", uid)
  );
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<JoinRequest, "id">),
  }));
  return list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
}

export async function fetchIncomingRequests(posterId: string): Promise<JoinRequest[]> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, "joinRequests"),
    where("posterId", "==", posterId)
  );
  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<JoinRequest, "id">),
  }));
  return list.sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
}

export async function createJoinRequest(
  ride: Ride,
  requester: UserProfile,
  message: string,
  seatsRequested: number
): Promise<string> {
  const firestore = requireDb();
  const requestId = `${ride.id}_${requester.uid}`;
  const reqRef = doc(firestore, "joinRequests", requestId);
if (
  !Number.isInteger(seatsRequested) ||
  seatsRequested < 1 ||
  seatsRequested > ride.seatsAvailable
) {
  throw new Error("Invalid number of seats requested.");
}



  await setDoc(reqRef, {
    rideId: ride.id,
    rideFrom: ride.from,
    rideTo: ride.to,
    rideDate: ride.date,
    rideTime: ride.time,
    rideDepartureTimestamp: ride.departureTimestamp,
    rideType: ride.rideType,
    rideCostPerPerson: ride.costPerPerson,
    posterId: ride.posterId,
    posterName: ride.posterName,
    requesterId: requester.uid,
    requesterName: requester.name,
   requesterGender: requester.gender,
seatsRequested,
message: message.trim().slice(0, 160),
    status: "pending",
    posterPhone: null, // Revealed ONLY after acceptance!
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return requestId;
}

/**
 * Accept a join request atomically:
 * - Checks poster has saved their WhatsApp number
 * - Checks ride still has at least 1 seat available
 * - Copies poster's WhatsApp number into this private joinRequest doc
 * - Decrements ride.seatsAvailable by 1
 */
export async function acceptJoinRequest(
  request: JoinRequest,
  posterId: string
): Promise<void> {
  const firestore = requireDb();
  const contactRef = doc(firestore, "users", posterId, "private", "contact");
  const reqRef = doc(firestore, "joinRequests", request.id);
  const rideRef = doc(firestore, "rides", request.rideId);

  await runTransaction(firestore, async (tx) => {
    const contactSnap = await tx.get(contactRef);
    const phone = (contactSnap.data()?.phone as string | undefined)?.trim() || "";
    if (!isValidPhoneNumber(phone)) {
      throw new Error(
        "Please add your valid WhatsApp number in your Profile before accepting requests."
      );
    }

    const reqSnap = await tx.get(reqRef);
    if (!reqSnap.exists()) {
      throw new Error("This request no longer exists.");
    }
    if (reqSnap.data().status !== "pending") {
      throw new Error("This request has already been handled.");
    }

    const rideSnap = await tx.get(rideRef);
    if (!rideSnap.exists()) {
      throw new Error("This ride no longer exists.");
    }
    const seatsAvailable = Number(rideSnap.data().seatsAvailable || 0);
const seatsRequested = Number(reqSnap.data().seatsRequested || 1);

if (
  !Number.isInteger(seatsRequested) ||
  seatsRequested < 1 ||
  seatsRequested > seatsAvailable
) {
  throw new Error(
    `Only ${seatsAvailable} seat${seatsAvailable === 1 ? "" : "s"} available for this ride.`
  );
}

const newSeats = seatsAvailable - seatsRequested;
    tx.update(reqRef, {
      status: "accepted",
      posterPhone: phone,
      updatedAt: serverTimestamp(),
    });
    tx.update(rideRef, {
      seatsAvailable: newSeats,
      status: newSeats === 0 ? "full" : "open",
    });
  });
}

export async function rejectJoinRequest(requestId: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, "joinRequests", requestId), {
    status: "rejected",
    posterPhone: null,
    updatedAt: serverTimestamp(),
  });
}
export async function removeAcceptedPassenger(
  request: JoinRequest,
  posterId: string
): Promise<void> {
  const firestore = requireDb();

  const reqRef = doc(firestore, "joinRequests", request.id);
  const rideRef = doc(firestore, "rides", request.rideId);

  await runTransaction(firestore, async (tx) => {
    const reqSnap = await tx.get(reqRef);

    if (!reqSnap.exists()) {
      throw new Error("This request no longer exists.");
    }

    const reqData = reqSnap.data();

    if (reqData.posterId !== posterId) {
      throw new Error("You cannot remove passengers from this ride.");
    }

    if (reqData.status !== "accepted") {
      throw new Error("Only accepted passengers can be removed.");
    }

    const rideSnap = await tx.get(rideRef);

    if (!rideSnap.exists()) {
      throw new Error("This ride no longer exists.");
    }

    if (rideSnap.data().posterId !== posterId) {
      throw new Error("You are not the owner of this ride.");
    }

    const seatsRequested = Number(reqData.seatsRequested || 1);
    const seatsAvailable = Number(rideSnap.data().seatsAvailable || 0);
    const seatsTotal = Number(rideSnap.data().seatsTotal || 0);

    const restoredSeats = Math.min(
      seatsTotal,
      seatsAvailable + seatsRequested
    );

    tx.update(reqRef, {
      status: "removed",
      posterPhone: null,
      updatedAt: serverTimestamp(),
    });

    tx.update(rideRef, {
      seatsAvailable: restoredSeats,
      status: restoredSeats > 0 ? "open" : "full",
    });
  });
}

export async function withdrawJoinRequest(requestId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, "joinRequests", requestId));
}
// -----------------------------------------------------------------------------
// REPORTS
// -----------------------------------------------------------------------------

export interface SubmitReportInput {
  reporterId: string;
  reporterEmail: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
}

export async function submitReport(input: SubmitReportInput): Promise<void> {
  const firestore = requireDb();
  await addDoc(collection(firestore, "reports"), {
    reporterId: input.reporterId,
    reporterEmail: input.reporterEmail,
    targetType: input.targetType,
    targetId: input.targetId,
    targetLabel: input.targetLabel,
    reason: input.reason,
    details: input.details.trim().slice(0, 500),
    createdAt: serverTimestamp(),
  });
}
