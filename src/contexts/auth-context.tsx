
"use client";

import React, { createContext, useEffect, useState, type ReactNode, useCallback } from 'react';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, type User as FirebaseUser } from 'firebase/auth';
import type { AppUser, Company } from '@/types/saas';
import { addAppUser } from '@/lib/saas-data';
import { seedInitialData } from '@/lib/mock-data';
import { auth, isFirebaseConfigured, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';


const IMPERSONATOR_UID_KEY = 'omniFlowImpersonatorUid'; // Use session storage for this

interface AuthContextType {
  appUser: AppUser | null;
  company: Company | null; // Add company to context
  firebaseUser: FirebaseUser | null;
  impersonatingUser: AppUser | null; // The original superadmin
  loading: boolean;
  isFirebaseConfigured: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isUser: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password?: string) => Promise<{ success: boolean; error?: string; user?: AppUser }>;
  logout: () => void;
  startImpersonation: (targetUser: AppUser) => void;
  stopImpersonation: () => void;
  refreshAuthContext: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
    appUser: null,
    company: null,
    firebaseUser: null,
    impersonatingUser: null,
    loading: true,
    isFirebaseConfigured: false,
    isSuperAdmin: false,
    isAdmin: false,
    isManager: false,
    isUser: false,
    login: async () => ({ success: false, error: 'Auth not initialized' }),
    signup: async () => ({ success: false, error: 'Auth not initialized' }),
    logout: () => {},
    startImpersonation: () => {},
    stopImpersonation: () => {},
    refreshAuthContext: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [impersonatingUser, setImpersonatingUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserAndCompany = useCallback(async (user: AppUser | null) => {
    if (user?.companyId) {
        const companySnap = await getDoc(doc(db!, "companies", user.companyId));
        setCompany(companySnap.exists() ? {id: companySnap.id, ...companySnap.data()} as Company : null);
    } else {
        setCompany(null);
    }
  }, []);

  const fetchFullContext = useCallback(async (currentFirebaseUser: FirebaseUser | null) => {
    if (!db || !currentFirebaseUser) {
        setAppUser(null);
        setCompany(null);
        setImpersonatingUser(null);
        return;
    }
    try {
        const impersonatorUid = sessionStorage.getItem(IMPERSONATOR_UID_KEY);
        if (impersonatorUid) {
             const impersonatorSnap = await getDoc(doc(db, "users", impersonatorUid));
             const impersonator = impersonatorSnap.exists() ? impersonatorSnap.data() as AppUser : null;
             const impersonatedUid = currentFirebaseUser?.uid;
             if (impersonator && impersonatedUid) {
                 const impersonatedSnap = await getDoc(doc(db, "users", impersonatedUid));
                 const impersonatedUser = impersonatedSnap.exists() ? impersonatedSnap.data() as AppUser : null;
                 setImpersonatingUser(impersonator);
                 setAppUser(impersonatedUser);
                 await fetchUserAndCompany(impersonatedUser);
             } else {
                 sessionStorage.removeItem(IMPERSONATOR_UID_KEY);
                 setImpersonatingUser(null);
                 const userSnap = await getDoc(doc(db, "users", currentFirebaseUser.uid));
                 const currentUser = userSnap?.exists() ? userSnap.data() as AppUser : null;
                 setAppUser(currentUser);
                 await fetchUserAndCompany(currentUser);
             }
        } else {
            const userSnap = await getDoc(doc(db, "users", currentFirebaseUser.uid));
            const currentUser = userSnap?.exists() ? userSnap.data() as AppUser : null;
            setAppUser(currentUser);
            await fetchUserAndCompany(currentUser);
            setImpersonatingUser(null);
        }
    } catch(e) {
        console.error("Error fetching user context from Firestore:", e);
        setAppUser(null);
        setCompany(null);
        setImpersonatingUser(null);
    }
  }, [fetchUserAndCompany]);
  
  const refreshAuthContext = useCallback(async () => {
    if (firebaseUser) {
        setLoading(true);
        await fetchFullContext(firebaseUser);
        setLoading(false);
    }
  }, [firebaseUser, fetchFullContext]);


   useEffect(() => {
    if (!auth) {
        setLoading(false);
        return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
        setLoading(true);
        setFirebaseUser(user);
        if (user) {
            await fetchFullContext(user);
        } else {
            setAppUser(null);
            setCompany(null);
            setImpersonatingUser(null);
            sessionStorage.removeItem(IMPERSONATOR_UID_KEY);
        }
        setLoading(false);
    });
    return () => unsubscribe();
  }, [fetchFullContext]);


  const login = async (email: string, password?: string): Promise<{ success: boolean; error?: string }> => {
     if (!auth || !db) return { success: false, error: "Firebase not configured." };
    if (!password) return { success: false, error: "Password is required." };
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        await fetchFullContext(userCredential.user);
        return { success: true };
    } catch (error: any) {
        console.error("Firebase login error:", error);
        return { success: false, error: error.message };
    }
  };
  
  const signup = async (email: string, password?: string): Promise<{ success: boolean; error?: string; user?: AppUser }> => {
      if (!auth || !db) return { success: false, error: "Firebase not configured." };
      if (!password) return { success: false, error: "Password is required." };

      try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const { user: newUser, isNewCompany } = await addAppUser(userCredential.user);
          
          if (isNewCompany && newUser.companyId && newUser.role === 'admin') {
              await seedInitialData(newUser.companyId, newUser.email);
          }
          
          await signOut(auth);

          return { success: true, user: newUser };
      } catch (error: any) {
           console.error("Firebase signup error:", error);
           if (error.code === 'auth/email-already-in-use') {
               return { success: false, error: 'A user with this email already exists.'};
           }
           return { success: false, error: error.message };
      }
  };


  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
    sessionStorage.removeItem(IMPERSONATOR_UID_KEY);
    setAppUser(null);
    setFirebaseUser(null);
    setImpersonatingUser(null);
    setCompany(null);
  };

  const startImpersonation = (targetUser: AppUser) => {
      if (appUser && firebaseUser && appUser.role === 'superadmin') {
          sessionStorage.setItem(IMPERSONATOR_UID_KEY, appUser.uid); 
           setImpersonatingUser(appUser);
           setAppUser(targetUser);
           fetchUserAndCompany(targetUser);
      }
  };

  const stopImpersonation = async () => {
      const impersonatorUid = sessionStorage.getItem(IMPERSONATOR_UID_KEY);
      if (impersonatorUid && db) {
          const impersonatorSnap = await getDoc(doc(db, "users", impersonatorUid));
          if (impersonatorSnap.exists()) {
            const impersonatorUser = impersonatorSnap.data() as AppUser;
            setAppUser(impersonatorUser);
            await fetchUserAndCompany(impersonatorUser);
          }
          sessionStorage.removeItem(IMPERSONATOR_UID_KEY);
          setImpersonatingUser(null);
      }
  };
  
  const isSuperAdmin = appUser?.role === 'superadmin';
  const isAdmin = appUser?.role === 'admin';
  const isManager = appUser?.role === 'manager';
  const isUser = appUser?.role === 'user';
  
  const value = {
    appUser,
    company,
    firebaseUser,
    impersonatingUser,
    loading,
    isFirebaseConfigured,
    isSuperAdmin,
    isAdmin,
    isManager,
    isUser,
    login,
    signup,
    logout,
    startImpersonation,
    stopImpersonation,
    refreshAuthContext,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
