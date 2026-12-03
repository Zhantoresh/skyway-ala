import { createContext } from "react";

// { user, profile, loading, error, signOut } — provided by AuthProvider
export const AuthContext = createContext(null);
