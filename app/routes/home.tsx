import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../lib/auth";

export default function Home() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    navigate(user ? "/feed" : "/login", { replace: true });
  }, [ready, user, navigate]);

  return null;
}
