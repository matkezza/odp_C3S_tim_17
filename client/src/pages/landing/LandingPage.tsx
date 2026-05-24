import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuthHook";
import FeedPage from "../posts/FeedPage";

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  const dashboardPath = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-8 md:p-10">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-white/35">
          PulseNet public
        </p>

        <div className="mt-4 grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-5xl">
              Explore public communities before joining.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/55">
              Kao gost možeš da vidiš javne zajednice, javne objave i profile.
              Za komentare, lajkove, praćenje korisnika i kreiranje sadržaja
              moraš biti prijavljen.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 lg:justify-end">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-white/90"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/5"
                >
                  Register
                </Link>
              </>
            ) : (
              <Link
                to={dashboardPath}
                className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-white/90"
              >
                Go to dashboard
              </Link>
            )}

            <Link
              to="/communities"
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-white/70 transition hover:bg-white/5"
            >
              Browse communities
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <h2 className="text-base font-semibold text-white">Public reading</h2>
          <p className="mt-2 text-sm leading-6 text-white/45">
            Gosti mogu da čitaju javne objave i otvaraju javne zajednice.
          </p>
        </article>

        <article className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <h2 className="text-base font-semibold text-white">
            Login for actions
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/45">
            Like, comment, follow i create opcije ostaju zaključane za goste.
          </p>
        </article>

        <article className="rounded-2xl border border-white/10 bg-black/20 p-5">
          <h2 className="text-base font-semibold text-white">
            Private stays private
          </h2>
          <p className="mt-2 text-sm leading-6 text-white/45">
            Privatne zajednice i njihove objave nisu vidljive gostima.
          </p>
        </article>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 md:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-white/30">
              Public feed
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              Latest public posts
            </h2>
            <p className="mt-1 text-sm text-white/45">
              Ovo je ono što gost prvo vidi kada uđe u aplikaciju.
            </p>
          </div>

          <Link
            to="/explore"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 transition hover:bg-white/5"
          >
            Open explore
          </Link>
        </div>

        <FeedPage mode="explore" />
      </section>
    </div>
  );
}