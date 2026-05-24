import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type { UserFollowDto } from "../../api_services/users/IUsersAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const SERVER_URL = API_URL.replace(/\/api\/v1\/?$/, "");

const publicNav = [
  { to: "/", label: "Home", icon: "⌂" },
  { to: "/communities", label: "Communities", icon: "◎" },
  { to: "/explore", label: "Explore", icon: "✦" },
];

const userNav = [
  { to: "/", label: "Home", icon: "⌂" },
  { to: "/dashboard", label: "Dashboard", icon: "⬡" },
  { to: "/communities", label: "Communities", icon: "◎" },
  { to: "/explore", label: "Explore", icon: "✦" },
];

const adminNav = [
  { to: "/", label: "Home", icon: "⌂" },
  { to: "/admin", label: "Admin home", icon: "⭐" },
  { to: "/admin/users", label: "Users", icon: "◎" },
  { to: "/communities", label: "Communities", icon: "◌" },
  { to: "/explore", label: "Explore", icon: "✦" },
  { to: "/admin/audit-logs", label: "Audit logs", icon: "▤" },
  { to: "/admin/tags", label: "Tags", icon: "#" },
];

function getAvatarUrl(profilePicture: string): string {
  if (!profilePicture) {
    return "";
  }

  if (
    profilePicture.startsWith("http://") ||
    profilePicture.startsWith("https://")
  ) {
    return profilePicture;
  }

  return `${SERVER_URL}${profilePicture.startsWith("/") ? "" : "/"}${profilePicture}`;
}

function UserSearchAvatar({ user }: { user: UserFollowDto }) {
  const avatarUrl = getAvatarUrl(user.profilePicture);

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={user.username}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xs font-semibold text-white/45">
          {user.username.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserFollowDto[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [pendingFollowUserId, setPendingFollowUserId] = useState<number | null>(
    null,
  );

  const isAdmin = user?.role === "admin";
  const nav = !isAuthenticated ? publicNav : isAdmin ? adminNav : userNav;

  useEffect(() => {
    if (!isSearchOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) {
      return;
    }

    const timeout = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 0);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    let cancelled = false;

    async function searchUsers() {
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      if (!isSearchOpen || !isAuthenticated) {
        setSearchResults([]);
        setSearchLoading(false);
        setSearchMessage("");
        return;
      }

      const normalizedQuery = searchQuery.trim();

      if (normalizedQuery.length === 0) {
        setSearchResults([]);
        setSearchLoading(false);
        setSearchMessage("Start typing a username to search users.");
        return;
      }

      setSearchLoading(true);
      setSearchMessage("");

      await new Promise((resolve) => window.setTimeout(resolve, 300));

      if (cancelled) {
        return;
      }

      try {
        const response = await usersApi.search(normalizedQuery);

        if (cancelled) {
          return;
        }

        if (!response.success) {
          setSearchResults([]);
          setSearchMessage(response.message ?? "Failed to search users.");
          return;
        }

        const users = response.data ?? [];
        setSearchResults(users);
        setSearchMessage(
          users.length === 0 ? "No users found for that username." : "",
        );
      } catch {
        if (!cancelled) {
          setSearchResults([]);
          setSearchMessage("Failed to search users.");
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }

    void searchUsers();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isSearchOpen, searchQuery]);

  const closeSearch = () => {
    setIsSearchOpen(false);
  };

  const handleToggleFollow = async (resultUser: UserFollowDto) => {
    if (!isAuthenticated || user?.id === resultUser.id || pendingFollowUserId !== null) {
      return;
    }

    const previousResults = searchResults;
    const nextIsFollowing = !resultUser.isFollowing;

    setPendingFollowUserId(resultUser.id);
    setSearchMessage("");
    setSearchResults((currentResults) =>
      currentResults.map((currentUser) =>
        currentUser.id === resultUser.id
          ? { ...currentUser, isFollowing: nextIsFollowing }
          : currentUser,
      ),
    );

    const response = resultUser.isFollowing
      ? await usersApi.unfollow(resultUser.id)
      : await usersApi.follow(resultUser.id);

    if (!response.success) {
      setSearchResults(previousResults);
      setSearchMessage(response.message ?? "Follow action failed.");
    }

    setPendingFollowUserId(null);
  };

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
              {user?.role ?? "guest"}
            </p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="mb-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-left text-sm text-white/70 transition-all hover:bg-white/[0.08] hover:text-white"
            >
              <span className="text-base leading-none">⌕</span>
              Search users
            </button>
          )}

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
          {isAuthenticated ? (
            <>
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
                  navigate("/");
                }}
                className="w-full text-left text-xs text-white/20 transition-colors hover:text-white/50"
              >
                Sign out →
              </button>
            </>
          ) : (
            <div className="grid gap-2">
              <Link
                to="/login"
                className="rounded-xl bg-white px-3 py-2 text-center text-xs font-medium text-black transition hover:bg-white/90"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl border border-white/10 px-3 py-2 text-center text-xs font-medium text-white/60 transition hover:bg-white/5"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>
      </main>

      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          onMouseDown={closeSearch}
        >
          <aside
            className="h-full w-full max-w-md border-r border-white/10 bg-[#0d0d0d] p-5 shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-white/25">
                  Discover
                </p>
                <h2 className="text-lg font-semibold text-white">
                  Search users
                </h2>
              </div>

              <button
                type="button"
                onClick={closeSearch}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-white/45 transition hover:bg-white/5 hover:text-white"
              >
                Esc
              </button>
            </div>

            <label>
              <span className="sr-only">Search users by username</span>
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by username..."
                className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-white/25"
              />
            </label>

            <div className="mt-5 space-y-3">
              {searchLoading && (
                <div className="space-y-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <div className="h-10 w-10 animate-pulse rounded-xl bg-white/10" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
                        <div className="h-3 w-1/3 animate-pulse rounded bg-white/5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!searchLoading && searchMessage && (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
                  <p className="text-sm text-white/35">{searchMessage}</p>
                </div>
              )}

              {!searchLoading &&
                searchResults.map((resultUser) => {
                  const isCurrentUser = user?.id === resultUser.id;
                  const isPending = pendingFollowUserId === resultUser.id;

                  return (
                    <div
                      key={resultUser.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <Link
                        to={`/users/${resultUser.id}`}
                        onClick={closeSearch}
                        className="flex min-w-0 flex-1 items-center gap-3"
                      >
                        <UserSearchAvatar user={resultUser} />

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {resultUser.fullName || resultUser.username}
                          </p>
                          <p className="truncate text-xs text-white/35">
                            @{resultUser.username}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        disabled={isCurrentUser || isPending}
                        onClick={() => handleToggleFollow(resultUser)}
                        className={`shrink-0 rounded-xl px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          isCurrentUser
                            ? "border border-white/10 text-white/35"
                            : resultUser.isFollowing
                              ? "border border-white/10 text-white/70 hover:bg-white/5"
                              : "bg-white text-black hover:bg-white/90"
                        }`}
                      >
                        {isCurrentUser
                          ? "You"
                          : isPending
                            ? "..."
                            : resultUser.isFollowing
                              ? "Unfollow"
                              : "Follow"}
                      </button>
                    </div>
                  );
                })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
