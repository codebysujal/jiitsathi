"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider, isFirebaseConfigured } from "@/lib/firebase";
import { isAllowedJiitEmail } from "@/lib/helpers";
import { fetchUserProfile, fetchMyPrivatePhone, saveUserProfile } from "@/lib/rides";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  phone: string;
  loading: boolean;
  authError: string;
  isConfigured: boolean;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState<string>("");

  const loadProfileData = useCallback(async (firebaseUser: User) => {
    try {
      let existing = await fetchUserProfile(firebaseUser.uid);
      if (!existing) {
        // First time login: seed public profile from Google account
        existing = await saveUserProfile(
          firebaseUser.uid,
          firebaseUser.email || "",
          firebaseUser.photoURL || "",
          {
            name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "JIIT Student",
            phone: "",
            gender: "",
          }
        );
      }
      setProfile(existing);
      const savedPhone = await fetchMyPrivatePhone(firebaseUser.uid);
      setPhone(savedPhone);
    } catch (err) {
      console.error("Failed to load profile:", err);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setPhone("");
        setLoading(false);
        return;
      }

      // Enforce JIIT email domain on every session check
      if (!isAllowedJiitEmail(firebaseUser.email)) {
        await firebaseSignOut(auth!);
        setUser(null);
        setProfile(null);
        setPhone("");
        setAuthError(
          `Access denied for ${firebaseUser.email || "this account"}. Please sign in with your @mail.jiit.ac.in or @jiit.ac.in Google account.`
        );
        setLoading(false);
        return;
      }

      setUser(firebaseUser);
      await loadProfileData(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadProfileData]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError("");
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setAuthError("Firebase is not configured yet. Follow the setup guide in README.md.");
      return false;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;

      if (!isAllowedJiitEmail(email)) {
        await firebaseSignOut(auth);
        setAuthError(
          `Sorry, ${email || "that email"} is not allowed. Only @mail.jiit.ac.in and @jiit.ac.in accounts can use JIITSathi.`
        );
        return false;
      }

      return true;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return false;
      }
      setAuthError(
        err instanceof Error ? err.message : "Could not sign in with Google. Please try again."
      );
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    setUser(null);
    setProfile(null);
    setPhone("");
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfileData(user);
    }
  }, [user, loadProfileData]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        phone,
        loading,
        authError,
        isConfigured: isFirebaseConfigured,
        clearAuthError: () => setAuthError(""),
        signInWithGoogle,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
