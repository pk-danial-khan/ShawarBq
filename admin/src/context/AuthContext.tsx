import { createContext, useContext, useEffect, useState } from 'react';
import { type User, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

type AuthContextType = {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({ user: null, isAdmin: false, loading: true });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        // Retry transient failures (offline, token refresh) so a network blip
        // doesn't log the admin out; only a definitive "not admin" signs out.
        let isAdminUser: boolean | null = null;
        for (let attempt = 0; attempt < 3 && isAdminUser === null; attempt++) {
          try {
            const docSnap = await getDoc(doc(db, 'users', currentUser.uid));
            isAdminUser = docSnap.exists() && docSnap.data().isAdmin === true;
          } catch (error) {
            console.error('Error fetching user role:', error);
            if ((error as { code?: string }).code === 'permission-denied') {
              isAdminUser = false;
            } else {
              await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
            }
          }
        }
        if (isAdminUser) {
          setUser(currentUser);
          setIsAdmin(true);
        } else {
          await signOut(auth);
          setUser(null);
          setIsAdmin(false);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return <AuthContext.Provider value={{ user, isAdmin, loading }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
