import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 md:p-12">
        <p className="text-sm font-medium uppercase tracking-[0.3em] text-white/40">
          Public knowledge communities
        </p>

        <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-white md:text-6xl">
          Browse public communities and read posts without an account.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-white/55">
          Guests can open the public landing page, public communities and public
          posts. To create posts, comment, like or follow users, sign in first.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/communities"
            className="rounded-xl bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-white/90"
          >
            Browse communities
          </Link>

          <Link
            to="/explore"
            className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/5"
          >
            Explore posts
          </Link>

          {!isAuthenticated && (
            <Link
              to="/register"
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-white/70 transition hover:bg-white/5"
            >
              Create account
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Read publicly", "Open public communities and full public posts."],
          ["Stay safe", "Private communities stay hidden from guests."],
          ["Join to interact", "Likes, comments, follows and creating content require login."],
        ].map(([title, text]) => (
          <article
            key={title}
            className="rounded-2xl border border-white/10 bg-black/20 p-5"
          >
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-white/45">{text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
