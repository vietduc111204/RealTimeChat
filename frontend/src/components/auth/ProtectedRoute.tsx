import { useAuthStore } from "@/stores/useAuthStore";
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";

const ProtectedRoute = () => {
  const { loading, refresh, fetchMe } = useAuthStore();
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const authState = useAuthStore.getState();

        if (!authState.accessToken) {
          await authState.refresh();
        }

        const nextState = useAuthStore.getState();
        if (nextState.accessToken && !nextState.user) {
          await nextState.fetchMe();
        }
      } catch {
        // error handled in auth store
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
    };
  }, [refresh, fetchMe]);

  const { accessToken } = useAuthStore();

  if (starting || loading) {
    return <div className="flex h-screen items-center justify-center">Dang tai trang...</div>;
  }

  if (!accessToken) {
    return <Navigate to="/signin" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
