import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { RegisterForm } from "../../components/auth/RegisterForm";
import { authApi } from "../../api_services/auth/AuthAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function RegisterPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return;
    navigate("/");
  }, [isAuthenticated, navigate]);

  return (
    <main className="min-h-screen bg-[#080808] flex items-center justify-center px-4">
      <RegisterForm authApi={authApi} />
    </main>
  );
}
