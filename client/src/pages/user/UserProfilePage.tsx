import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type {
  UserProfileDto,
  UserProfileCommentDto,
} from "../../api_services/users/IUsersAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";
import type { PostDto } from "../../models/posts/PostTypes";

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

  const [profile, setProfile] = useState<UserProfileDto | undefined>(undefined);
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [comments, setComments] = useState<UserProfileCommentDto[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [actionLoading, setActionLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [editMode, setEditMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [profilePicture, setProfilePicture] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      setLoading(true);
      setMessage("");
      setSuccessMessage("");

      if (!Number.isInteger(userId) || userId <= 0) {
        setProfile(undefined);
        setMessage("Invalid user id.");
        setLoading(false);
        return;
      }

      try {
        const profileResponse = await usersApi.getProfile(userId);

        if (cancelled) {
          return;
        }

        if (!profileResponse.success || !profileResponse.data) {
          setProfile(undefined);
          setMessage(profileResponse.message || "Failed to load profile.");
          return;
        }

        setProfile(profileResponse.data);
        setFullName(profileResponse.data.fullName ?? "");
        setBio(profileResponse.data.bio ?? "");
        setProfilePicture(profileResponse.data.profilePicture ?? "");

        const postsResponse = await usersApi.getUserPosts(userId);

        if (!cancelled && postsResponse.success) {
          setPosts(postsResponse.data ?? []);
        }

        const commentsResponse = await usersApi.getUserComments(userId);

        if (!cancelled && commentsResponse.success) {
          setComments(commentsResponse.data ?? []);
        }
      } catch {
        if (!cancelled) {
          setProfile(undefined);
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
      setSuccessMessage("");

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

  const handleUpdateProfile = async () => {
    if (!profile) return;

    const cleanFullName = fullName.trim();
    const cleanBio = bio.trim();
    const cleanProfilePicture = profilePicture.trim();

    if (cleanFullName.length < 2 || cleanFullName.length > 80) {
      setMessage("Full name must be 2-80 characters.");
      return;
    }

    if (cleanBio.length > 500) {
      setMessage("Bio must be 500 characters or less.");
      return;
    }

    if (cleanProfilePicture.length > 500) {
      setMessage("Profile picture URL must be 500 characters or less.");
      return;
    }

    if (
      cleanProfilePicture &&
      !cleanProfilePicture.startsWith("http://") &&
      !cleanProfilePicture.startsWith("https://") &&
      !cleanProfilePicture.startsWith("/uploads/")
    ) {
      setMessage("Profile picture must be a valid URL or uploaded image path.");
      return;
    }

    try {
      setSavingProfile(true);
      setMessage("");
      setSuccessMessage("");

      const response = await usersApi.updateOwnProfile({
        fullName: cleanFullName,
        bio: cleanBio,
        profilePicture: cleanProfilePicture,
      });

      if (!response.success) {
        setMessage(response.message ?? "Failed to update profile.");
        return;
      }

      setProfile((currentProfile) =>
        currentProfile
          ? {
              ...currentProfile,
              fullName,
              bio,
              profilePicture,
            }
          : currentProfile,
      );

      setEditMode(false);
      setSuccessMessage("Profile updated successfully.");
    } catch {
      setMessage("Failed to update profile.");
    } finally {
      setSavingProfile(false);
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

          <div className="flex flex-wrap gap-2">
            {profile.isOwnProfile && (
              <button
                type="button"
                onClick={() => {
                  setEditMode((value) => !value);
                  setMessage("");
                  setSuccessMessage("");
                  setFullName(profile.fullName ?? "");
                  setBio(profile.bio ?? "");
                  setProfilePicture(profile.profilePicture ?? "");
                }}
                className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/70 transition hover:bg-white/5"
              >
                {editMode ? "Cancel" : "Edit profile"}
              </button>
            )}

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

        {profile.isOwnProfile && editMode && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-lg font-semibold text-white">Edit profile</h2>

            <div className="mt-4 space-y-3">
              <input
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none placeholder:text-white/30"
              />

              <textarea
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Bio"
                className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none placeholder:text-white/30"
              />

              <input
                value={profilePicture}
                onChange={(event) => setProfilePicture(event.target.value)}
                placeholder="Profile picture URL"
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none placeholder:text-white/30"
              />

              <button
                type="button"
                onClick={handleUpdateProfile}
                disabled={savingProfile}
                className="cursor-pointer rounded-xl bg-white px-4 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save profile"}
              </button>
            </div>
          </div>
        )}

        {message && <p className="mt-4 text-sm text-red-300">{message}</p>}

        {successMessage && (
          <p className="mt-4 text-sm text-green-300">{successMessage}</p>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-lg font-semibold text-white">Posts</h2>

          <div className="mt-4 space-y-3">
            {posts.length > 0 ? (
              posts.map((post) => (
                <Link
                  key={post.id}
                  to={`/posts/${post.id}`}
                  className="block rounded-xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
                >
                  <h3 className="font-medium text-white">{post.title}</h3>

                  <p className="mt-1 line-clamp-2 text-sm text-white/45">
                    {post.content}
                  </p>

                  <p className="mt-2 text-xs text-white/35">
                    Likes: {post.likeCount} · Comments: {post.commentCount}
                  </p>
                </Link>
              ))
            ) : (
              <p className="text-sm text-white/40">No posts yet.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-lg font-semibold text-white">Comments</h2>

          <div className="mt-4 space-y-3">
            {comments.length > 0 ? (
              comments.map((comment) => (
                <Link
                  key={comment.id}
                  to={`/posts/${comment.postId}`}
                  className="block rounded-xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
                >
                  <p className="line-clamp-3 text-sm text-white/70">
                    {comment.content}
                  </p>

                  <p className="mt-2 text-xs text-white/35">
                    On post: {comment.postTitle} · {comment.communityName}
                  </p>

                  <p className="mt-1 text-xs text-white/30">
                    {new Date(comment.createdAt).toLocaleString()}
                  </p>
                </Link>
              ))
            ) : (
              <p className="text-sm text-white/40">No comments yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
