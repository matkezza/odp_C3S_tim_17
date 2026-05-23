import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type { UserFollowDto } from "../../api_services/users/IUsersAPIService";
import { Empty, ErrorBox, PageHeader, Spinner } from "../../components/ui/UI";
import { useAuth } from "../../hooks/auth/useAuthHook";

type ActiveTab = "followers" | "following";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const SERVER_URL = API_URL.replace(/\/api\/v1\/?$/, "");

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

function UserAvatar({ user }: { user: UserFollowDto }) {
  const avatarUrl = getAvatarUrl(user.profilePicture);
  const firstLetter = user.username.charAt(0).toUpperCase();

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={user.username}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-sm font-semibold text-white/45">
          {firstLetter}
        </span>
      )}
    </div>
  );
}

function UserCard({ user }: { user: UserFollowDto }) {
  return (
    <Link
      to={`/users/${user.id}`}
      className="group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
    >
      <div className="flex min-w-0 items-center gap-4">
        <UserAvatar user={user} />

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {user.fullName || user.username}
          </p>

          <p className="truncate text-xs text-white/40">@{user.username}</p>

          {user.followedAt && (
            <p className="mt-1 text-[11px] text-white/25">
              Followed {new Date(user.followedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>

      <span className="shrink-0 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/45 transition group-hover:text-white/70">
        View profile →
      </span>
    </Link>
  );
}

export default function UserConnectionsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { user: authUser } = useAuth();
  const userId = Number(id);

  const activeTab: ActiveTab = location.pathname.endsWith("/following")
    ? "following"
    : "followers";

  const [followers, setFollowers] = useState<UserFollowDto[]>([]);
  const [following, setFollowing] = useState<UserFollowDto[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadConnections() {
      if (!Number.isInteger(userId) || userId <= 0) {
        setError("Invalid user id.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const [followersResponse, followingResponse] = await Promise.all([
          usersApi.getFollowers(userId),
          usersApi.getFollowing(userId),
        ]);

        if (!mounted) {
          return;
        }

        if (!followersResponse.success) {
          setError(followersResponse.message ?? "Failed to load followers.");
          return;
        }

        if (!followingResponse.success) {
          setError(followingResponse.message ?? "Failed to load following.");
          return;
        }

        setFollowers(followersResponse.data ?? []);
        setFollowing(followingResponse.data ?? []);
      } catch {
        if (mounted) {
          setError("Failed to load user connections.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadConnections();

    return () => {
      mounted = false;
    };
  }, [userId]);

  const activeUsers = activeTab === "followers" ? followers : following;
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    if (!normalizedSearch) {
      return activeUsers;
    }

    return activeUsers.filter((user) => {
      const username = user.username.toLowerCase();
      const fullName = user.fullName.toLowerCase();

      return (
        username.includes(normalizedSearch) ||
        fullName.includes(normalizedSearch)
      );
    });
  }, [activeUsers, normalizedSearch]);

  const isOwnPage = authUser?.id === userId;
  const titlePrefix = isOwnPage ? "Your" : "User";
  const emptyMessage =
    activeTab === "followers"
      ? `${titlePrefix} followers list is empty.`
      : `${titlePrefix} following list is empty.`;

  const searchEmptyMessage = `No ${activeTab} match "${searchTerm.trim()}".`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Social graph"
        title={
          isOwnPage ? "Your followers & following" : "Followers & following"
        }
      />

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2 rounded-2xl border border-white/10 bg-black/20 p-1">
            <Link
              to={`/users/${userId}/followers`}
              className={`rounded-xl px-4 py-2 text-sm transition ${
                activeTab === "followers"
                  ? "bg-white text-black"
                  : "text-white/45 hover:bg-white/5 hover:text-white/80"
              }`}
            >
              Followers ({followers.length})
            </Link>

            <Link
              to={`/users/${userId}/following`}
              className={`rounded-xl px-4 py-2 text-sm transition ${
                activeTab === "following"
                  ? "bg-white text-black"
                  : "text-white/45 hover:bg-white/5 hover:text-white/80"
              }`}
            >
              Following ({following.length})
            </Link>
          </div>

          <label className="w-full lg:max-w-sm">
            <span className="sr-only">Search users by username</span>
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by username..."
              className="w-full rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-white/25"
            />
          </label>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-white/40">
          <Spinner />
          <span>Loading users...</span>
        </div>
      )}

      {!loading && error && <ErrorBox message={error} />}

      {!loading && !error && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                {activeTab === "followers" ? "Followers" : "Following"}
              </h2>

              <p className="mt-1 text-sm text-white/40">
                Click any user to open their profile.
              </p>
            </div>

            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/40">
              {filteredUsers.length} shown
            </span>
          </div>

          {activeUsers.length === 0 ? (
            <Empty message={emptyMessage} />
          ) : filteredUsers.length === 0 ? (
            <Empty message={searchEmptyMessage} />
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((user) => (
                <UserCard key={user.id} user={user} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
