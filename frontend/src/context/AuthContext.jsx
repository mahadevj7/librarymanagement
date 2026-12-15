import { useCallback, useEffect, useState } from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { AuthContext } from './useAuth';
import {
  fetchMe,
  promoteToAdmin,
  registerProfile,
  updateMyProfile,
  verifyAdminSecret,
} from '../services/libraryService';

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

  const login = async (email, password, { expectedRole, adminSecret } = {}) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Web configuration is missing in frontend/.env.');
    }
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    let profile = await syncProfileFromBackend(cred.user);

    if (expectedRole === 'admin' && profile?.role !== 'admin') {
      if (adminSecret && adminSecret.trim()) {
        try {
          const promoted = await promoteToAdmin({ secret: adminSecret.trim() });
          await cred.user.getIdToken(true);
          profile = promoted.user;
          setUserProfile(profile);
        } catch (err) {
          await signOut(auth);
          setUserProfile(null);
          throw err;
        }
      } else {
        await signOut(auth);
        setUserProfile(null);
        throw new Error(
          'This account has Member role only. Use Member Sign In or provide your Admin Secret Key.'
        );
      }
    }

    return profile;
  };

  const register = async ({ name, email, password, role = 'member', adminSecret }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase Web configuration is missing in frontend/.env.');
    }

    if (role === 'admin') {
      await verifyAdminSecret(adminSecret?.trim() || '');
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const res = await registerProfile({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      adminSecret: adminSecret?.trim(),
    });
    if (role === 'admin') {
      await cred.user.getIdToken(true);
    }
    setUserProfile(res.user);
    setAuthError(null);
    return res.user || cred.user;
  };

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) return null;
    return syncProfileFromBackend(auth.currentUser);
  }, [syncProfileFromBackend]);

  const updateProfileName = async (name) => {
    const res = await updateMyProfile({ name });
    setUserProfile(res.user);
    return res.user;
  };

  const changePassword = async ({ currentPassword, newPassword }) => {
    const user = auth?.currentUser;
    if (!user || !user.email) {
      throw new Error('No authenticated email session found.');
    }
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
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
        updateProfileName,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
