import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Layout } from "../../components/layout/Layout";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type { UserProfileDto } from "../../api_services/users/IUsersAPIService";

export default function UserProfilePage() {
  const { id } = useParams();
  const userId = Number(id);

  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!Number.isInteger(userId) || userId <= 0) {
      setMessage("Invalid user id.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const res = await usersApi.getProfile(userId);

      if (!res.success || !res.data) {
        setMessage(res.message || "Failed to load profile.");
        return;
      }

      setProfile(res.data);
    } catch {
      setMessage("Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadProfile();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadProfile]);

  const handleFollowToggle = async () => {
    if (!profile) return;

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
    return (
      <Layout>
        <p className="text-white/40">Loading profile...</p>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout>
        <p className="text-red-300">{message || "Profile not found."}</p>
      </Layout>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 overflow-hidden rounded-2xl border border-white/10 bg-white/10">
                {profile.profilePicture ? (
                  <img
                    src={`http://localhost:4000${profile.profilePicture}`}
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

            {!profile.isOwnProfile && (
              <button
                type="button"
                onClick={handleFollowToggle}
                disabled={actionLoading}
                className={`rounded-xl px-4 py-2 text-sm font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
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
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-sm">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-xl font-semibold text-white">
                {profile.followersCount}
              </p>
              <p className="text-sm text-white/40">Followers</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-xl font-semibold text-white">
                {profile.followingCount}
              </p>
              <p className="text-sm text-white/40">Following</p>
            </div>
          </div>

          {message && <p className="mt-4 text-sm text-red-300">{message}</p>}
        </div>
      </div>
    </>
  );
}