import { type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/auth/useAuthHook";

const userNav = [
  { to: "/dashboard", label: "Dashboard", icon: "⬡" },
  { to: "/communities", label: "Communities", icon: "◎" },
];

const adminNav = [
  { to: "/admin", label: "Admin home", icon: "⭐" },
  { to: "/admin/users", label: "Users", icon: "◎" },
  { to: "/communities", label: "Communities", icon: "◌" },
  { to: "/admin/audit-logs", label: "Audit logs", icon: "▤" },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";
  const nav = isAdmin ? adminNav : userNav;

  return (
    <div className="flex min-h-screen bg-[#080808]">
      <aside
        className={`flex w-60 shrink-0 flex-col border-r ${
          isAdmin
            ? "border-amber-500/10 bg-[#100d08]"
            : "border-white/5 bg-[#0d0d0d]"
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/5 px-5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              isAdmin
                ? "border-amber-400/20 bg-amber-500/10"
                : "border-white/12 bg-white/8"
            }`}
          >
            <span
              className={
                isAdmin ? "text-xs text-amber-300" : "text-xs text-white/50"
              }
            >
              {isAdmin ? "⭐" : "◈"}
            </span>
          </div>

          <div>
            <p className="text-sm font-semibold tracking-tight text-white">
              {isAdmin ? "PulseNet Admin" : "PulseNet"}
            </p>

            <p className="text-[10px] uppercase tracking-widest text-white/25">
              {user?.role}
            </p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all ${
                  isActive
                    ? isAdmin
                      ? "border-amber-400/20 bg-amber-500/10 text-amber-100"
                      : "border-white/12 bg-white/8 text-white"
                    : "border-transparent text-white/35 hover:bg-white/4 hover:text-white/70"
                }`
              }
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/5 px-4 py-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/6">
              <span className="text-xs font-medium text-white/40">
                {user?.username?.[0]?.toUpperCase()}
              </span>
            </div>

            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white/70">
                {user?.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="w-full text-left text-xs text-white/20 transition-colors hover:text-white/50"
          >
            Sign out →
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>
      </main>
    </div>
  );
}