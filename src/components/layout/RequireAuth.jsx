import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../hooks/useAuth.js";
import StateMessage from "../ui/StateMessage.jsx";

// Layout route for pages that need an account: waits for Firebase, then either shows the page
// or sends the visitor to Login, remembering where they wanted to go.
export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <StateMessage kind="loading" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}
