import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import api from "../api/api";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"waiting" | "ready" | "anonymous" | "offline">("waiting");
  useEffect(() => {
    let active = true;
    api.get("/api/auth/session").then(() => {
      if (active) setState("ready");
    }).catch(error => {
      if (active) setState(error.response?.status === 401 ? "anonymous" : "offline");
    });
    return () => { active = false; };
  }, []);
  if (state === "anonymous") return <Navigate to="/login" replace />;
  if (state === "offline") return <button onClick={() => window.location.reload()}>Retry connection</button>;
  if (state === "waiting") return <p>Checking session…</p>;
  return children;
}
