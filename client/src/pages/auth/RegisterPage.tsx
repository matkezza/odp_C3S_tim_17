import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { RegisterForm } from "../../components/auth/RegisterForm";
import { authApi } from "../../api_services/auth/AuthAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function RegisterPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    navigate("/");
  }, [isAuthenticated, navigate]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#070812] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="pointer-events-none fixed -left-24 top-10 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 bottom-10 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl" />

      <div className="relative z-10 flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <section className="w-full max-w-6xl rounded-[2rem] border border-white/10 bg-white/[0.06] p-3 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="rounded-[1.5rem] border border-white/10 bg-[#0b0d18]/90">
            <RegisterForm authApi={authApi} />
          </div>
        </section>
      </div>
    </main>
  );
}