import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import { postApi } from "../../api_services/post/PostAPIService";
import { usersApi } from "../../api_services/users/UsersAPIService";
import { Empty, ErrorBox, PageHeader, Spinner } from "../../components/ui/UI";
import { useAuth } from "../../hooks/auth/useAuthHook";
import type { CommunityDto } from "../../models/community/CommunityTypes";
import type { PostDto } from "../../models/posts/PostTypes";
import type { UserDashboardStatsDto } from "../../api_services/users/IUsersAPIService";

type TopTag = {
  name: string;
  count: number;
};


export default function UserDashboard() {
  const { user } = useAuth();

  const [feedPosts, setFeedPosts] = useState<PostDto[]>([]);
  const [communities, setCommunities] = useState<CommunityDto[]>([]);
  const [dashboardStats, setDashboardStats] =
    useState<UserDashboardStatsDto | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [feedResponse, communitiesResponse, statsResponse] =
          await Promise.all([
            postApi.getFeed(),
            communityApi.getMine(),
            usersApi.getDashboardStats(),
          ]);

        if (!mounted) return;

        if (!feedResponse.success) {
          setError(feedResponse.message ?? "Failed to load dashboard feed.");
          return;
        }

        if (!communitiesResponse.success) {
          setError(
            communitiesResponse.message ?? "Failed to load your communities.",
          );
          return;
        }

        setFeedPosts(feedResponse.data);
        setCommunities(communitiesResponse.data);

        if (statsResponse.success && statsResponse.data) {
          setDashboardStats(statsResponse.data);
        } else {
          setDashboardStats(undefined);
        }
      } catch (err) {
        console.error("Failed to load dashboard:", err);

        if (mounted) {
          setError("Failed to load dashboard.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      mounted = false;
    };
  }, []);

  const sortedFeedPosts = useMemo(() => {
    return [...feedPosts].sort(
      (firstPost, secondPost) =>
        new Date(secondPost.createdAt).getTime() -
        new Date(firstPost.createdAt).getTime(),
    );
  }, [feedPosts]);

  const publishedPostsCount =
    dashboardStats?.publishedPostsCount ??
    feedPosts.filter((post) => post.authorId === user?.id).length;

  const joinedCommunitiesCount =
    dashboardStats?.joinedCommunitiesCount ?? communities.length;

  const topTags = useMemo<TopTag[]>(() => {
    const tagCounter = new Map<string, number>();

    const currentUserPosts = feedPosts.filter(
      (post) => post.authorId === user?.id,
    );

    currentUserPosts.forEach((post) => {
      post.tags.forEach((tag) => {
        const normalizedTagName = tag.name.trim();

        if (!normalizedTagName) {
          return;
        }

        tagCounter.set(
          normalizedTagName,
          (tagCounter.get(normalizedTagName) ?? 0) + 1,
        );
      });
    });

    return Array.from(tagCounter.entries())
      .map(([name, count]) => ({
        name,
        count,
      }))
      .sort((firstTag, secondTag) => {
        if (secondTag.count !== firstTag.count) {
          return secondTag.count - firstTag.count;
        }

        return firstTag.name.localeCompare(secondTag.name);
      })
      .slice(0, 5);
  }, [feedPosts, user?.id]);

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Overview" title={`Welcome, ${user?.username}`} />

        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-sm text-white/40">
          <Spinner />
          <span>Loading your dashboard...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="Overview" title={`Welcome, ${user?.username}`} />
        <ErrorBox message={error} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Overview" title={`Welcome, ${user?.username}`} />

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-xs uppercase tracking-widest text-white/25">
            My published posts
          </p>
          <p className="mt-2 text-3xl font-semibold text-white">
            {publishedPostsCount}
          </p>
          <p className="mt-1 text-sm text-white/35">
            Posts created by your account.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-xs uppercase tracking-widest text-white/25">
            My communities
          </p>
          <p className="mt-2 text-3xl font-semibold text-white">
            {joinedCommunitiesCount}
          </p>
          <p className="mt-1 text-sm text-white/35">
            Active community memberships.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-xs uppercase tracking-widest text-white/25">
            Top tags
          </p>
          <p className="mt-2 text-3xl font-semibold text-white">
            {topTags.length}
          </p>
          <p className="mt-1 text-sm text-white/35">
            Calculated from your posts.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Feed</h2>
              <p className="mt-1 text-sm text-white/40">
                Latest posts from your communities and users you follow.
              </p>
            </div>

            {feedPosts.length > 0 && (
              <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/40">
                Newest first
              </span>
            )}
          </div>

          {sortedFeedPosts.length === 0 ? (
            <Empty message="No posts in your feed yet." />
          ) : (
            <div className="space-y-4">
              {sortedFeedPosts.map((post) => (
                <Link
                  key={post.id}
                  to={`/posts/${post.id}`}
                  className="block rounded-2xl border border-white/10 bg-black/20 p-5 transition hover:bg-white/[0.06]"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="line-clamp-1 text-base font-semibold text-white">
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
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  My communities
                </h2>
                <p className="mt-1 text-sm text-white/40">
                  Communities you belong to.
                </p>
              </div>

              <Link
                to="/communities"
                className="text-xs text-white/35 transition hover:text-white/70"
              >
                View all →
              </Link>
            </div>

            {communities.length === 0 ? (
              <Empty message="You are not a member of any community yet." />
            ) : (
              <div className="space-y-3">
                {communities.slice(0, 5).map((community) => (
                  <Link
                    key={community.id}
                    to={`/communities/${community.id}`}
                    className="block rounded-xl border border-white/10 bg-black/20 p-4 transition hover:bg-white/[0.06]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
                        {community.avatarPicture ? (
                          <img
                            src={community.avatarPicture}
                            alt={community.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-semibold text-white/40">
                            {community.name[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-sm font-medium text-white">
                            {community.name}
                          </h3>

                          <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/35">
                            {community.type}
                          </span>
                        </div>

                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/35">
                          {community.description || "No description."}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">Top tags</h2>
              <p className="mt-1 text-sm text-white/40">
                Most used tags in your own posts.
              </p>
            </div>

            {topTags.length === 0 ? (
              <Empty message="No tags found in your posts yet." />
            ) : (
              <div className="space-y-3">
                {topTags.map((tag, index) => (
                  <div
                    key={tag.name}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs text-white/50">
                        {index + 1}
                      </span>

                      <span className="truncate text-sm font-medium text-white/80">
                        #{tag.name}
                      </span>
                    </div>

                    <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-white/40">
                      {tag.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
