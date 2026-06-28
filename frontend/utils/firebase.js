import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";

// Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCnGl0Qc4FwRjp_VyQyWQqEcmqujFb2EBA",
  authDomain: "crowfounding-onchain.firebaseapp.com",
  projectId: "crowfounding-onchain",
  storageBucket: "crowfounding-onchain.firebasestorage.app",
  messagingSenderId: "209690728103",
  appId: "1:209690728103:web:041055471c3023870c2d82",
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Auth instance
export const auth = getAuth(app);

// Firestore instance
export const db = getFirestore(app);

// ── Auth helpers ──────────────────────────────────────────────

/** Register a new user with email and password */
export async function registerWithEmail(email, password) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  return result.user;
}

/** Sign in an existing user with email and password */
export async function loginWithEmail(email, password) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

/** Sign out the current user */
export async function logout() {
  await signOut(auth);
}

/** Subscribe to auth state changes (user logged in/out) */
export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

// ── Firestore helpers ─────────────────────────────────────────

/**
 * Saves a campaign's description to Firestore.
 * The document ID is the on-chain contract address (lowercase).
 * @param {string} campaignAddress - The escrow contract address
 * @param {string} description     - The campaign description text
 */
export async function saveCampaignDescription(campaignAddress, description) {
  const ref = doc(db, "campaigns", campaignAddress.toLowerCase());
  await setDoc(ref, { description }, { merge: true });
}

/**
 * Retrieves a campaign's description from Firestore.
 * Returns an empty string if not found.
 * @param {string} campaignAddress - The escrow contract address
 * @returns {Promise<string>}
 */
export async function getCampaignDescription(campaignAddress) {
  const ref = doc(db, "campaigns", campaignAddress.toLowerCase());
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return snap.data().description || "";
  }
  return "";
}
