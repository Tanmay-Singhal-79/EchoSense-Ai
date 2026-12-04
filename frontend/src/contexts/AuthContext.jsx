import { useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, firebaseConfigured } from '../firebase';

import { AuthContext } from './auth-context';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (
    !auth && import.meta.env.DEV
      ? { uid: 'local', displayName: 'Local development', isLocal: true }
      : null
  ));
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return undefined;

    return onAuthStateChanged(
      auth,
      (authenticatedUser) => {
        setUser(authenticatedUser);
        setLoading(false);
      },
      (error) => {
        console.error('Firebase authentication state error:', error);
        setUser(null);
        setLoading(false);
      },
    );
  }, []);

  const actions = useMemo(() => ({
    async signUp(email, password) {
      if (!auth) throw new Error('Firebase Authentication is not configured.');
      return createUserWithEmailAndPassword(auth, email, password);
    },
    async signIn(email, password) {
      if (!auth) throw new Error('Firebase Authentication is not configured.');
      return signInWithEmailAndPassword(auth, email, password);
    },
    async signInWithGoogle() {
      if (!auth) throw new Error('Firebase Authentication is not configured.');
      return signInWithPopup(auth, new GoogleAuthProvider());
    },
    async signOut() {
      if (auth) await firebaseSignOut(auth);
    },
  }), []);

  const value = useMemo(() => ({
    user,
    loading,
    configured: firebaseConfigured,
    ...actions,
  }), [user, loading, actions]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
