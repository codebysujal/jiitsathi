export type Gender = "female" | "male" | "other" | "prefer_not_to_say" | "";

export type RideType = "Cab" | "Auto" | "Own car";

export type RideStatus = "open" | "full" | "cancelled";

export type JoinRequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "removed";
export type ReportTargetType = "ride" | "user";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  gender: Gender;
  hasPhone: boolean;
  updatedAt?: unknown;
}

export interface Ride {
  id: string;
  posterId: string;
  posterName: string;
  posterGender: Gender;
  from: string;
  to: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  departureTimestamp: number; // ms since epoch
  seatsTotal: number;
  seatsAvailable: number;
  costPerPerson: number;
  rideType: RideType;
  girlsOnly: boolean;
  note: string;
  status: RideStatus;
  createdAt?: unknown;
}

export interface JoinRequest {
  id: string; // `${rideId}_${requesterId}`
  rideId: string;
  rideFrom: string;
  rideTo: string;
  rideDate: string;
  rideTime: string;
  rideDepartureTimestamp: number;
  rideType: RideType;
  rideCostPerPerson: number;
  posterId: string;
  posterName: string;
  requesterId: string;
  requesterName: string;
  requesterGender: Gender;
seatsRequested: number;
  message: string;
  status: JoinRequestStatus;
  /** ONLY populated after the poster accepts this request. */
  posterPhone: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const POPULAR_LOCATIONS = [
  "JIIT Sector 62",
  "JIIT Sector 128",
  "Noida Electronic City Metro",
  "Botanical Garden Metro",
  "New Delhi Railway Station",
  "Anand Vihar ISBT",
  "IGI Airport T3",
  "Hazrat Nizamuddin Station",
];

export const REPORT_REASONS = [
  "Spam / Fake ride",
  "Harassment / Unsafe behavior",
  "Wrong details / Scam",
  "Inappropriate content",
  "Other",
] as const;

export const RIDE_TYPES: RideType[] = ["Cab", "Auto", "Own car"];

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "", label: "Not specified" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];
