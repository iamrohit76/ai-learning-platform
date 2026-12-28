import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function useEmailToken() {
  const { hash, search } = useLocation();
  // Also accept query links issued before the move to fragments.
  const token = new URLSearchParams(hash.slice(1)).get("token") ?? new URLSearchParams(search).get("token");
  useEffect(() => {
    if (token !== null) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
  }, [token]);
  return token;
}
