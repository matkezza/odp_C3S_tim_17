import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LoginForm } from "../../components/auth/LoginForm";
import { authApi } from "../../api_services/auth/AuthAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function LoginPage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }

    navigate(user.role === "admin" ? "/admin" : "/dashboard");
  }, [isAuthenticated, user, navigate]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#070812] px-4 py-8 text-white sm:px-6 lg:px-10">
      <div className="pointer-events-none fixed -left-24 top-10 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 bottom-10 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl" />

      <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden lg:block">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.3em] text-white/50">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            PulseNet
          </div>

          <h1 className="max-w-xl text-5xl font-bold leading-tight tracking-tight">
            Vrati se u svoje zajednice i nastavi razgovor.
          </h1>

          <p className="mt-5 max-w-lg text-base leading-7 text-white/55">
            Prijavi se, prati objave, odgovori na komentare i upravljaj
            zajednicama kroz jedan čist dashboard.
          </p>

          <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              ["24/7", "DB health"],
              ["Audit", "aktivnosti"],
              ["Tags", "teme"],
            ].map(([title, subtitle]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur"
              >
                <p className="text-lg font-semibold text-white">{title}</p>
                <p className="mt-1 text-xs text-white/40">{subtitle}</p>
              </div>
            ))}
          </div>
        </section>


        <section className="mx-auto w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.06] p-3 shadow-2xl shadow-black/40 backdrop-blur-xl">
          <div className="rounded-[1.5rem] border border-white/10 bg-[#0b0d18]/90 p-6 sm:p-8">
            <LoginForm authApi={authApi} />
          </div>
        </section>
      </div>
    </main>
  );
}
