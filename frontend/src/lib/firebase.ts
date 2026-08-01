import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "[REDACTED_FIREBASE_API_KEY]",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "[REDACTED_FIREBASE_DOMAIN]",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "[REDACTED_FIREBASE_PROJECT]",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "[REDACTED_FIREBASE_BUCKET]",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "[REDACTED_SENDER_ID]",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "[REDACTED_FIREBASE_APP_ID]",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "[REDACTED_MEASUREMENT_ID]"
};

// Initialize Firebase safely without duplicate app re-initialization
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Analytics instance (safely wrapped for clients with AdBlock extensions)
let analytics: Analytics | null = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      try {
        analytics = getAnalytics(app);
      } catch (e) {
        // Silently handled for clients with active AdBlockers
      }
    }
  }).catch(() => {});
}

export { app, auth, googleProvider, analytics };
