import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import { postApi } from "../../api_services/post/PostAPIService";
import type {
  CommunityDetailsDto,
  CommunityMemberDto,
  CommunityRole,
} from "../../models/community/CommunityTypes";
import type { PostDto } from "../../models/posts/PostTypes";
import { useAuth } from "../../hooks/auth/useAuthHook";
import { getAssetUrl } from "../../helpers/assets";

type PostSortBy = "createdAt" | "title" | "likes" | "comments";
type PostSortDirection = "asc" | "desc";

function getMemberDisplayName(member: CommunityMemberDto): string {
  return member.fullName || member.username || `User #${member.userId}`;
}

function getMemberHandle(member: CommunityMemberDto): string {
  return member.username ? `@${member.username}` : `User #${member.userId}`;
}

export default function CommunityDetailsPage() {
  const { id } = useParams();
  const communityId = Number(id);
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [details, setDetails] = useState<CommunityDetailsDto | undefined>(undefined);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsMessage, setPostsMessage] = useState("");
  const [activeTagIds, setActiveTagIds] = useState<number[]>([]);
  const [postSortBy, setPostSortBy] = useState<PostSortBy>("createdAt");
  const [postSortDirection, setPostSortDirection] =
    useState<PostSortDirection>("desc");

  const loadPosts = useCallback(async () => {
    if (!Number.isInteger(communityId) || communityId <= 0) {
      return;
    }

    setPostsLoading(true);
    setPostsMessage("");

    try {
      const res = await postApi.getByCommunity(communityId);

      if (res.success) {
        setPosts(res.data);
        return;
      }

      setPosts([]);
      setPostsMessage(res.message || "Failed to load posts.");
    } catch (error) {
      console.error("Failed to load community posts:", error);
      setPosts([]);
      setPostsMessage("Failed to load posts.");
    } finally {
      setPostsLoading(false);
    }
  }, [communityId]);

  const loadDetails = useCallback(async () => {
    if (Number.isNaN(communityId)) return;

    setLoading(true);

    try {
      const res = await communityApi.getById(communityId);

      if (res.success) {
        setDetails(res.data);

        const canLoadPosts =
          res.data.community.type === "public" ||
          user?.role === "admin" ||
          res.data.isModerator ||
          res.data.membership?.status === "active";

        if (canLoadPosts) {
          await loadPosts();
        } else {
          setPosts([]);
          setActiveTagIds([]);
          setPostsMessage("");
        }
      } else {
        setMessage(res.message || "Failed to load community.");
      }
    } finally {
      setLoading(false);
    }
  }, [communityId, loadPosts, user?.role]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDetails();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadDetails]);

  const handleDelete = async () => {
    setDeleting(true);

    const res = await communityApi.delete(communityId);

    setDeleting(false);

    if (!res.success) {
      setMessage(res.message || "Failed to delete community.");
      setShowDeleteConfirm(false);
      return;
    }

    navigate("/communities", {
      replace: true,
      state: {
        deletedCommunityId: communityId,
      },
    });
  };

  const handleJoin = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    const res = await communityApi.join(communityId);
    setMessage(res.message);
    await loadDetails();
  };

  const handleLeave = async () => {
    const res = await communityApi.leave(communityId);
    setMessage(res.message);
    await loadDetails();
  };

  const handleAccept = async (member: CommunityMemberDto) => {
    const res = await communityApi.updateMemberStatus(
      communityId,
      member.userId,
      "active",
    );

    setMessage(res.message);
    await loadDetails();
  };

  const handleReject = async (member: CommunityMemberDto) => {
    const res = await communityApi.updateMemberStatus(
      communityId,
      member.userId,
      "banned",
    );

    setMessage(res.message);
    await loadDetails();
  };

  const handleRemoveMember = async (userId: number) => {
    try {
      const res = await communityApi.removeMember(communityId, userId);
      setMessage(res.message);
      await loadDetails();
    } catch (error) {
      console.error("Failed to remove member:", error);
      setMessage("Failed to remove member.");
    }
  };

  const handleChangeMemberRole = async (
    member: CommunityMemberDto,
    role: CommunityRole,
  ) => {
    if (member.role === role) {
      return;
    }

    if (user?.id === member.userId) {
      setMessage("You cannot change your own community role.");
      return;
    }

    try {
      const res = await communityApi.updateMemberRole(
        communityId,
        member.userId,
        role,
      );

      setMessage(res.message);
      await loadDetails();
    } catch (error) {
      console.error("Failed to update member role:", error);
      setMessage("Failed to update member role.");
    }
  };

  const availablePostTags = useMemo(() => {
    const tagMap = new Map<number, string>();

    posts.forEach((post) => {
      post.tags.forEach((tag) => {
        tagMap.set(tag.id, tag.name);
      });
    });

    return Array.from(tagMap.entries())
      .map(([tagId, name]) => ({ id: tagId, name }))
      .sort((firstTag, secondTag) =>
        firstTag.name.localeCompare(secondTag.name),
      );
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (activeTagIds.length === 0) {
      return posts;
    }

    return posts.filter((post) =>
      post.tags.some((tag) => activeTagIds.includes(tag.id)),
    );
  }, [posts, activeTagIds]);

  const sortedFilteredPosts = useMemo(() => {
    const directionMultiplier = postSortDirection === "asc" ? 1 : -1;

    return [...filteredPosts].sort((firstPost, secondPost) => {
      let comparison = 0;

      if (postSortBy === "title") {
        comparison = firstPost.title.localeCompare(secondPost.title);
      }

      if (postSortBy === "likes") {
        comparison = firstPost.likeCount - secondPost.likeCount;
      }

      if (postSortBy === "comments") {
        comparison = firstPost.commentCount - secondPost.commentCount;
      }

      if (postSortBy === "createdAt") {
        comparison =
          new Date(firstPost.createdAt).getTime() -
          new Date(secondPost.createdAt).getTime();
      }

      if (comparison === 0) {
        comparison = firstPost.id - secondPost.id;
      }

      return comparison * directionMultiplier;
    });
  }, [filteredPosts, postSortBy, postSortDirection]);

  const toggleTagFilter = (tagId: number) => {
    setActiveTagIds((previousTags) =>
      previousTags.includes(tagId)
        ? previousTags.filter((activeTagId) => activeTagId !== tagId)
        : [...previousTags, tagId],
    );
  };

  const clearTagFilters = () => {
    setActiveTagIds([]);
  };

  const activeTags = availablePostTags.filter((tag) =>
    activeTagIds.includes(tag.id),
  );

  if (loading) {
    return <p className="text-white/40">Loading community...</p>;
  }

  if (!details) {
    return <p className="text-white/40">{message || "Community not found."}</p>;
  }

  const { community, membership, members, isModerator } = details;

  const isAdmin = user?.role === "admin";
  const isActiveMember = membership?.status === "active";
  const isPublicCommunity = community.type === "public";
  const canViewPosts =
    isPublicCommunity || isAdmin || isModerator || isActiveMember;
  const canCreatePost =
    isAuthenticated && (isAdmin || isModerator || isActiveMember);
  const isPending = membership?.status === "pending";
  const isNotMember =
    !membership || membership.communityId === 0 || membership.userId === 0;
  const canShowJoin = isNotMember && !isModerator && !isAdmin;

  const pendingMembers = members.filter(
    (member) => member.status === "pending",
  );

  const activeMembers = members.filter((member) => member.status === "active");

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-white">
                {community.name}
              </h1>

              <p className="mt-2 text-sm text-white/40">
                {community.description || "No description."}
              </p>

              <p className="mt-3 text-xs text-white/30">
                Type: {community.type}
              </p>
            </div>

            <div>
              {canShowJoin && isAuthenticated && (
                <button
                  onClick={handleJoin}
                  className="rounded-xl bg-white text-black px-4 py-2 text-sm font-medium"
                >
                  {community.type === "public" ? "Join" : "Request to join"}
                </button>
              )}

              {canShowJoin && !isAuthenticated && (
                <Link
                  to="/login"
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/60 transition hover:bg-white/5"
                >
                  Sign in to join
                </Link>
              )}

              {isPending && (
                <button
                  disabled
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/40"
                >
                  Request pending
                </button>
              )}

              {isActiveMember && !isModerator && (
                <div className="flex gap-2">
                  <Link
                    to={`/communities/${community.id}/posts/create`}
                    className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
                  >
                    Create post
                  </Link>

                  <button
                    onClick={handleLeave}
                    className="rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-300"
                  >
                    Leave
                  </button>
                </div>
              )}

              {isModerator && (
                <div className="flex gap-2">
                  <Link
                    to={`/communities/${community.id}/edit`}
                    className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10 cursor-pointer"
                  >
                    Delete
                  </button>

                  <span className="rounded-xl border border-yellow-500/30 px-4 py-2 text-sm text-yellow-300">
                    Moderator
                  </span>

                  {canCreatePost && (
                    <Link
                      to={`/communities/${community.id}/posts/create`}
                      className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black ml-2"
                    >
                      Create post
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {community.rules && (
            <div className="mt-6 rounded-xl border border-white/10 p-4">
              <h2 className="text-sm font-medium text-white">Rules</h2>
              <p className="mt-2 text-sm text-white/40">{community.rules}</p>
            </div>
          )}

          {message && <p className="mt-4 text-sm text-white/50">{message}</p>}

          {showDeleteConfirm && (
            <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
              <h3 className="text-sm font-semibold text-red-200">
                Delete community?
              </h3>

              <p className="mt-1 text-sm text-white/50">
                This action cannot be undone. All related community data will be
                removed.
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-400 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {canViewPosts && (
          <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-lg font-medium text-white">Posts</h2>
                <p className="mt-1 text-sm text-white/40">
                  Tag filter and sorting work over already loaded posts, without
                  a new request.
                </p>
              </div>

              {posts.length > 0 && (
                <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/40">
                  Showing {sortedFilteredPosts.length} of {posts.length}
                </span>
              )}
            </div>

            {postsMessage && (
              <p className="mt-4 text-sm text-red-300">{postsMessage}</p>
            )}

            {posts.length > 0 && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-white">
                      Sort posts
                    </h3>
                    <p className="mt-1 text-xs text-white/35">
                      Sorting is applied locally to the currently loaded posts.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      value={postSortBy}
                      onChange={(event) =>
                        setPostSortBy(event.target.value as PostSortBy)
                      }
                      className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none hover:bg-white/5"
                    >
                      <option value="createdAt">Date created</option>
                      <option value="title">Title</option>
                      <option value="likes">Likes</option>
                      <option value="comments">Comments</option>
                    </select>

                    <div className="flex rounded-xl border border-white/10 bg-black/30 p-1">
                      <button
                        type="button"
                        onClick={() => setPostSortDirection("asc")}
                        className={`rounded-lg px-3 py-1.5 text-xs transition cursor-pointer ${
                          postSortDirection === "asc"
                            ? "bg-white text-black"
                            : "text-white/50 hover:bg-white/5 hover:text-white/80"
                        }`}
                      >
                        ASC ↑
                      </button>

                      <button
                        type="button"
                        onClick={() => setPostSortDirection("desc")}
                        className={`rounded-lg px-3 py-1.5 text-xs transition cursor-pointer ${
                          postSortDirection === "desc"
                            ? "bg-white text-black"
                            : "text-white/50 hover:bg-white/5 hover:text-white/80"
                        }`}
                      >
                        DESC ↓
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {availablePostTags.length > 0 && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-white">
                      Filter by tags
                    </h3>
                    <p className="mt-1 text-xs text-white/35">
                      Click a tag to filter the posts already loaded on this
                      page.
                    </p>
                  </div>

                  {activeTagIds.length > 0 && (
                    <button
                      type="button"
                      onClick={clearTagFilters}
                      className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/5 cursor-pointer"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {availablePostTags.map((tag) => {
                    const isActive = activeTagIds.includes(tag.id);

                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTagFilter(tag.id)}
                        className={`rounded-full border px-3 py-1 text-xs transition cursor-pointer ${
                          isActive
                            ? "border-white bg-white text-black"
                            : "border-white/10 text-white/50 hover:bg-white/5 hover:text-white/80"
                        }`}
                      >
                        #{tag.name}
                      </button>
                    );
                  })}
                </div>

                {activeTags.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                    <span className="text-xs text-white/35">Active:</span>

                    {activeTags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleTagFilter(tag.id)}
                        className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 hover:bg-red-500/20 hover:text-red-200 cursor-pointer"
                      >
                        #{tag.name} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 space-y-3">
              {postsLoading && (
                <p className="text-sm text-white/40">Loading posts...</p>
              )}

              {!postsLoading && posts.length === 0 && (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
                  <p className="text-sm font-medium text-white/70">
                    No posts yet.
                  </p>
                  <p className="mt-1 text-sm text-white/35">
                    Create the first post in this community.
                  </p>
                </div>
              )}

              {!postsLoading &&
                posts.length > 0 &&
                filteredPosts.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
                    <p className="text-sm font-medium text-white/70">
                      No posts match selected tags.
                    </p>
                    <p className="mt-1 text-sm text-white/35">
                      Turn off the filter to see all loaded posts.
                    </p>
                    <button
                      type="button"
                      onClick={clearTagFilters}
                      className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-medium text-black cursor-pointer"
                    >
                      Clear tag filters
                    </button>
                  </div>
                )}

              {!postsLoading &&
                sortedFilteredPosts.map((post) => {
                  const postMediaUrl = getAssetUrl(post.mediaUrl);

                  return (
                    <Link
                      key={post.id}
                      to={`/posts/${post.id}`}
                      className="block rounded-2xl border border-white/10 bg-black/20 p-5 transition hover:bg-white/6"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <h3 className="text-base font-semibold text-white">
                            {post.title}
                          </h3>
                          <p className="mt-1 text-xs text-white/35">
                            @{post.authorUsername} ·{" "}
                            {new Date(post.createdAt).toLocaleString()}
                          </p>
                        </div>

                        <div className="flex shrink-0 gap-3 text-xs text-white/40">
                          <span>{post.likeCount} likes</span>
                          <span>{post.commentCount} comments</span>
                        </div>
                      </div>

                      {postMediaUrl && (
                        <img
                          src={postMediaUrl}
                          alt={post.title}
                          className="mt-4 max-h-56 w-full rounded-xl object-cover"
                        />
                      )}

                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-white/50">
                        {post.content}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {post.tags.length > 0 ? (
                          post.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/55"
                            >
                              #{tag.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-white/30">No tags</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        )}

        {isModerator && (
          <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
            <h2 className="text-lg font-medium text-white">
              Moderator options
            </h2>

            <p className="mt-1 text-sm text-white/40">
              Manage pending join requests.
            </p>

            {pendingMembers.length === 0 && (
              <p className="mt-4 text-sm text-white/30">No pending requests.</p>
            )}

            <div className="mt-4 space-y-3">
              {pendingMembers.map((member) => (
                <div
                  key={member.userId}
                  className="flex items-center justify-between rounded-xl border border-white/10 p-4"
                >
                  <div>
                    <p className="text-sm text-white">{getMemberDisplayName(member)}</p>

                    <p className="text-xs text-white/30">
                      {getMemberHandle(member)} · Status: {member.status}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAccept(member)}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs text-black"
                    >
                      Accept
                    </button>

                    <button
                      onClick={() => handleReject(member)}
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {isAuthenticated && (isAdmin || isModerator || isActiveMember) && (
          <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
            <h2 className="text-lg font-medium text-white">Members</h2>

            <p className="mt-1 text-sm text-white/40">
              Active members of this community.
            </p>

            <div className="mt-4 space-y-3">
              {activeMembers.length === 0 && (
                <p className="text-sm text-white/30">No active members.</p>
              )}

              {activeMembers.map((member) => {
                const isCurrentUserMember = user?.id === member.userId;

                return (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm text-white/70">
                        {getMemberDisplayName(member)} — {member.role}
                      </p>

                      <p className="text-xs text-white/30">
                        {getMemberHandle(member)} · Status: {member.status}
                      </p>
                    </div>

                    {isModerator && (
                      <div className="flex items-center gap-2">
                        <select
                          value={member.role}
                          disabled={isCurrentUserMember}
                          onChange={(event) =>
                            handleChangeMemberRole(
                              member,
                              event.target.value as CommunityRole,
                            )
                          }
                          className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-white outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="member">Member</option>
                          <option value="moderator">Moderator</option>
                        </select>

                        {member.role !== "moderator" &&
                          !isCurrentUserMember && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(member.userId)}
                              className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                            >
                              Remove
                            </button>
                          )}

                        {isCurrentUserMember && (
                          <span className="text-xs text-white/30">You</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
