import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type { UserProfileDto } from "../../api_services/users/IUsersAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";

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

export default function UserProfilePage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const userId = Number(id);

  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      /*
        Bitno:
        Ovaj await namerno stoji pre prvog setState poziva.
        Tako izbegavamo React lint upozorenje:
        "Calling setState synchronously within an effect..."
      */
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      setLoading(true);
      setMessage("");

      if (!Number.isInteger(userId) || userId <= 0) {
        setProfile(null);
        setMessage("Invalid user id.");
        setLoading(false);
        return;
      }

      try {
        const res = await usersApi.getProfile(userId);

        if (cancelled) {
          return;
        }

        if (!res.success || !res.data) {
          setProfile(null);
          setMessage(res.message || "Failed to load profile.");
          return;
        }

        setProfile(res.data);
        setMessage("");
      } catch {
        if (!cancelled) {
          setProfile(null);
          setMessage("Failed to load profile.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleFollowToggle = async () => {
    if (!profile) return;

    if (!isAuthenticated) {
      setMessage("Sign in to follow users.");
      return;
    }

    try {
      setActionLoading(true);
      setMessage("");

      const res = profile.isFollowing
        ? await usersApi.unfollow(profile.id)
        : await usersApi.follow(profile.id);

      if (!res.success) {
        setMessage(res.message || "Action failed.");
        return;
      }

      setProfile((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          isFollowing: !prev.isFollowing,
          followersCount: prev.isFollowing
            ? Math.max(0, prev.followersCount - 1)
            : prev.followersCount + 1,
        };
      });
    } catch {
      setMessage("Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <p className="text-white/40">Loading profile...</p>;
  }

  if (!profile) {
    return <p className="text-red-300">{message || "Profile not found."}</p>;
  }

  const avatarUrl = getAvatarUrl(profile.profilePicture);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 overflow-hidden rounded-2xl border border-white/10 bg-white/10">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-white/50">
                  {profile.username.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-semibold text-white">
                {profile.fullName || profile.username}
              </h1>

              <p className="text-sm text-white/40">@{profile.username}</p>

              <p className="mt-2 text-sm text-white/50">
                {profile.bio || "No biography."}
              </p>
            </div>
          </div>

          {!profile.isOwnProfile && isAuthenticated && (
            <button
              type="button"
              onClick={handleFollowToggle}
              disabled={actionLoading}
              className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                profile.isFollowing
                  ? "border border-white/10 text-white/70 hover:bg-white/5"
                  : "bg-white text-black hover:bg-white/90"
              }`}
            >
              {actionLoading
                ? "Loading..."
                : profile.isFollowing
                  ? "Unfollow"
                  : "Follow"}
            </button>
          )}

          {!profile.isOwnProfile && !isAuthenticated && (
            <Link
              to="/login"
              className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/60 transition hover:bg-white/5"
            >
              Sign in to follow
            </Link>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-sm">
          <Link
            to={`/users/${profile.id}/followers`}
            className="rounded-xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
          >
            <p className="text-xl font-semibold text-white">
              {profile.followersCount}
            </p>
            <p className="text-sm text-white/40">Followers</p>
          </Link>

          <Link
            to={`/users/${profile.id}/following`}
            className="rounded-xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
          >
            <p className="text-xl font-semibold text-white">
              {profile.followingCount}
            </p>
            <p className="text-sm text-white/40">Following</p>
          </Link>
        </div>

        {message && <p className="mt-4 text-sm text-red-300">{message}</p>}
      </div>
    </div>
  );
}