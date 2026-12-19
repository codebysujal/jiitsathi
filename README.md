# JIITSathi — Campus Ride Sharing Board

A clean, mobile-first cab/auto/carpool sharing board built exclusively for JIIT students (`@mail.jiit.ac.in` and `@jiit.ac.in`).

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Firebase (Google Auth + Cloud Firestore)

---

## Features (MVP)

- **JIIT-Only Google Sign-In:** Only verified `@mail.jiit.ac.in` and `@jiit.ac.in` accounts can sign in (enforced in both the UI and `firestore.rules`).
- **Home Ride Board:** Upcoming rides shown newest-first as cards. Past rides auto-hide. Filters for **From**, **To**, **Date**, **Seats available only**, and **Girls only**.
- **Post a Ride:** From, To (with quick-fill JIIT locations), Date, Time, Seats available, Approx ₹/person, Ride type (`Cab` / `Auto` / `Own car`), optional **Girls only** toggle, and optional note.
- **Join Requests:** One-tap **Request to join** button with optional message. Poster sees requests on **My Rides** and can **Accept** or **Reject**.
- **Private WhatsApp Number:** Your WhatsApp number is stored privately under `users/{uid}/private/contact`. It is copied to a student's `joinRequests` document **only after you accept them**, so nobody else can read it.
- **My Rides Page:** Manage **Rides I Posted** (accept/reject requests, delete rides) and **My Requests** (live status, withdraw pending requests, one-tap WhatsApp chat/copy once accepted).
- **Profile Page:** Edit name, private WhatsApp number, and optional gender (used for Girls only rides).
- **Safety Reporting:** Report button on every ride card and incoming requester row (stored in `reports`).
- **Dark / Light Mode:** Auto-detects system theme with a header toggle.

---

## Project Structure

```text
jiitsathi/
├── firestore.rules               # Copy-paste these rules into Firebase Console
├── .env.example                  # Template for your Firebase keys
└── src/
    ├── lib/
    │   ├── firebase.ts           # Firebase initialization
    │   ├── types.ts              # TypeScript interfaces & constants
    │   ├── helpers.ts            # Email check, date/time formatting, WhatsApp URL
    │   └── rides.ts              # All Firestore read/write helpers (beginner-friendly)
    ├── components/
    │   ├── AuthContext.tsx       # Google Sign-In + JIIT email check
    │   ├── AuthGate.tsx          # Login screen shown to signed-out users
    │   ├── Navbar.tsx            # Top bar (desktop) + bottom tab bar (mobile)
    │   ├── ThemeToggle.tsx       # Light / dark toggle
    │   ├── RideCard.tsx          # Ride card with join status & report button
    │   ├── JoinRequestModal.tsx  # Modal for sending a join request
    │   ├── ReportModal.tsx       # Modal for reporting a ride or user
    │   ├── WhatsAppRevealBox.tsx # Copy & WhatsApp button after acceptance
    │   └── FirebaseSetupBanner.tsx
    └── app/
        ├── layout.tsx            # Root layout + theme init script
        ├── globals.css           # Tailwind CSS v4 + dark variant
        ├── page.tsx              # Home (ride board & filters)
        ├── post/page.tsx         # Post a Ride form
        ├── my-rides/page.tsx     # Posted rides + My Requests
        └── profile/page.tsx      # Profile setup & sign out
```

---

## Firebase Setup Steps (5 Minutes)

### 1. Create a Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. Name it `jiitsathi` (Google Analytics is optional — you can turn it off for simplicity).

### 2. Enable Google Sign-In
1. In the left sidebar, go to **Build → Authentication → Get started**.
2. Click **Google** under *Sign-in method*.
3. Toggle **Enable**, pick a project support email, and click **Save**.
4. *(When deploying to Vercel/custom domain later)* Add your live domain under **Authentication → Settings → Authorized domains**. `localhost` is already enabled.

### 3. Create Firestore Database
1. Go to **Build → Firestore Database → Create database**.
2. Choose **Start in production mode** (we will paste secure rules right away).
3. Pick the nearest region (e.g., `asia-south1` for Mumbai).

### 4. Apply Security Rules
1. Open the **Rules** tab inside Firestore Database.
2. Replace the entire content with the contents of [`firestore.rules`](./firestore.rules).
3. Click **Publish**.

> **Zero composite indexes required:** All queries in `src/lib/rides.ts` use simple single-field sorting/filtering so the app works immediately on a brand-new Firestore database.

### 5. Copy Your Firebase Web Config to `.env.local`
1. Go to **Project Settings** (gear icon) → **General** → **Your apps**.
2. Click the Web icon (`</>`), register an app named `jiitsathi-web`, and copy the config values.
3. Duplicate `.env.example` as `.env.local` in this folder and fill in the values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

### 6. Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser!

---

## Testing Privacy & Security
- Try signing in with a personal `@gmail.com` account — you'll be signed out immediately with an error.
- Sign in with `@mail.jiit.ac.in` or `@jiit.ac.in` — access granted!
- Save a WhatsApp number in **Profile**. Check Firestore: `users/{uid}` does **not** contain your phone number; it lives strictly in `users/{uid}/private/contact`.
- Request a ride from a second JIIT account: before acceptance, `joinRequests/{id}.posterPhone` is `null`. Only after the poster clicks **Accept** does `posterPhone` appear for that accepted student.
