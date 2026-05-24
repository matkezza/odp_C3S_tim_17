import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuthHook";
import type { IAuthAPIService } from "../../api_services/auth/IAuthAPIService";

export function LoginForm({ authApi }: { authApi: IAuthAPIService }) {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const trimmedUsername = username.trim();

    if (!trimmedUsername || !password) {
      setError("Enter username/email and password.");
      return;
    }

    try {
      setLoading(true);
      const response = await authApi.login(trimmedUsername, password);

      if (!response.success || !response.data) {
        setError(response.message ?? "Invalid credentials.");
        return;
      }

      login(response.data);
    } catch {
      setError("Login is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10">
          <span className="text-xl">⚡</span>
        </div>

        <p className="text-xs uppercase tracking-[0.25em] text-blue-200/50">
          Welcome back
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-white/45">
          Sign in to your account and continue where you left off.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-white/35">
            Username or email
          </label>
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
            className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-300/40 focus:bg-white/[0.07]"
            placeholder="e.g. luka123"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label className="block text-xs font-medium uppercase tracking-wider text-white/35">
              Password
            </label>
            <span className="text-xs text-white/25">JWT session 2h</span>
          </div>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/20 focus:border-blue-300/40 focus:bg-white/[0.07]"
            placeholder="••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-bold text-black transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in to PulseNet"}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/45">
        Do not have an account?{" "}
        <Link to="/register" className="font-medium text-blue-200 hover:text-white">
          Create one here
        </Link>
        .
        <div className="mt-3">
          <Link to="/" className="font-medium text-blue-200 hover:text-white">
            Continue as guest
          </Link>
        </div>
      </div>
    </div>
  );
}