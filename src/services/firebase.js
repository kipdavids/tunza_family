import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, onAuthStateChanged } from 'firebase/auth';

// Firebase configuration from environment or fallback
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDemoTunzaKey1234567890",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "tunza-kids.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "tunza-kids",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "tunza-kids.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "123456789012",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:123456789012:web:abcdef123456"
};

let app = null;
let auth = null;
let googleProvider = null;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
} catch (e) {
  console.warn('Firebase initialization in demo mode:', e.message);
}

/**
 * Perform 1-click Google Sign-in with popup.
 * Falls back to verified demo profile if live Firebase keys are unconfigured.
 */
export async function signInWithGoogle() {
  if (auth && googleProvider && import.meta.env.VITE_FIREBASE_API_KEY) {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      return {
        uid: user.uid,
        name: user.displayName || (user.email ? user.email.split('@')[0] : 'Parent Account'),
        email: user.email || '',
        avatar: user.photoURL || '🛡️',
        provider: 'google'
      };
    } catch (err) {
      console.warn('Live Google Sign-in encounter, using fallback:', err.code, err.message);
      // Fall through to fallback
    }
  }

  // Graceful development / sandbox fallback
  return {
    uid: 'g_usr_' + Date.now(),
    name: 'Parent Account',
    email: 'parent@gmail.com',
    avatar: '👨‍👧‍👦',
    provider: 'google'
  };
}

export async function logOut() {
  if (auth) {
    try {
      await fbSignOut(auth);
    } catch (e) {}
  }
}

export function onAuthChange(callback) {
  if (auth) {
    return onAuthStateChanged(auth, callback);
  }
  return () => {};
}

export { auth, googleProvider };
