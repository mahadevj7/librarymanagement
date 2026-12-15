import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { AuthContext } from './useAuth';
import { fetchMe, promoteToAdmin, registerProfile } from '../services/libraryService';

export function AuthProvider({ children }) {
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(isFirebaseConfigured));
  const [authError, setAuthError] = useState(null);

  const syncProfileFromBackend = useCallback(async (firebaseUser, fallbackName) => {
    try {
      const res = await fetchMe();
      setUserProfile(res.user);
      setAuthError(null);
      return res.user;
    } catch (err) {
      if (err.status === 404) {
        const created = await registerProfile({
          name: fallbackName || firebaseUser.displayName || firebaseUser.email?.split('@')[0],
          email: firebaseUser.email,
        });
        setUserProfile(created.user);
        setAuthError(null);
        return created.user;
      }
      setAuthError(err.message);
      throw err;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUserProfile(null);
        setAuthError(null);
        setLoading(false);
        return;
      }

      try {
        await syncProfileFromBackend(firebaseUser);
      } catch (err) {
        console.error('Failed to sync profile from backend:', err.message);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [syncProfileFromBackend]);

  const login = async (email, password) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Web configuration is missing in frontend/.env.');
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await syncProfileFromBackend(cred.user);
    return profile;
  };

  const register = async ({ name, email, password }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Web configuration is missing in frontend/.env.');
    }
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const res = await registerProfile({
      name: name.trim(),
      email: email.trim().toLowerCase(),
    });
    setUserProfile(res.user);
    setAuthError(null);
    return res.user || cred.user;
  };

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) return null;
    return syncProfileFromBackend(auth.currentUser);
  }, [syncProfileFromBackend]);

  const promoteSelfToAdmin = async (secret) => {
    const res = await promoteToAdmin({ secret });
    if (auth?.currentUser) {
      await auth.currentUser.getIdToken(true);
    }
    setUserProfile(res.user);
    return res.user;
  };

  const logout = async () => {
    if (auth?.currentUser) {
      await signOut(auth);
    }
    setUserProfile(null);
    setAuthError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        userProfile,
        loading,
        authError,
        isFirebaseConfigured,
        login,
        register,
        refreshProfile,
        promoteSelfToAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
