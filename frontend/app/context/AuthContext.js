"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange } from "../../utils/firebase";

// Create the auth context
const AuthContext = createContext(null);

/**
 * Wraps the app and provides the current Firebase user
 * to any component via useAuth()
 */
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);  // Firebase user object or null
  const [loading, setLoading] = useState(true);  // true until Firebase resolves

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = onAuthChange((firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe; // cleanup on unmount
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook to access current auth state in any component */
export function useAuth() {
  return useContext(AuthContext);
}
