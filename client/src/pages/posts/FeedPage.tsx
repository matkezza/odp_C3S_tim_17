import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/UI";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostDto } from "../../models/posts/PostTypes";
import { getAssetUrl } from "../../helpers/assets";

type FeedMode = "personalized" | "explore";

type FeedPageProps = {
  mode?: FeedMode;
};

const EXPLORE_PAGE_SIZE = 20;

function PostCard({ post }: { post: PostDto }) {
  const postMediaUrl = getAssetUrl(post.mediaUrl);

  return (
    <Link
      to={`/posts/${post.id}`}
      className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:bg-white/[0.06]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">{post.title}</h2>

          <p className="mt-1 text-sm text-white/50">by {post.authorUsername}</p>

          <p className="mt-3 line-clamp-2 text-sm text-white/60">
            {post.content}
          </p>
        </div>

        <div className="whitespace-nowrap text-xs text-white/40">
          {new Date(post.createdAt).toLocaleString()}
        </div>
      </div>

      {postMediaUrl && (
        <img
          src={postMediaUrl}
          alt={post.title}
          className="mt-4 max-h-60 w-full rounded-xl object-cover"
        />
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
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

      <div className="mt-4 flex gap-3 text-xs text-white/40">
        <span>{post.likeCount} likes</span>
        <span>{post.commentCount} comments</span>
      </div>
    </Link>
  );
}

export default function FeedPage({ mode = "personalized" }: FeedPageProps) {
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [sortDirection, setSortDirection] = useState<"desc" | "asc">("desc");
  const [hasMore, setHasMore] = useState(mode === "explore");

  const isExplore = mode === "explore";

  const sortedPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();

      return sortDirection === "desc" ? dateB - dateA : dateA - dateB;
    });
  }, [posts, sortDirection]);

  useEffect(() => {
    let mounted = true;

    async function loadFeed() {
      await Promise.resolve();

      if (!mounted) {
        return;
      }

      setLoading(true);
      setError("");
      setPosts([]);
      setHasMore(isExplore);

      try {
        const response = isExplore
          ? await postApi.getExplore(EXPLORE_PAGE_SIZE, 0)
          : await postApi.getFeed();

        if (!mounted) return;

        if (!response.success) {
          setError(
            response.message ??
              (isExplore
                ? "Failed to load explore posts"
                : "Failed to load feed"),
          );
          return;
        }

        const loadedPosts = response.data ?? [];
        setPosts(loadedPosts);

        if (isExplore) {
          setHasMore(loadedPosts.length === EXPLORE_PAGE_SIZE);
        }
      } catch {
        if (mounted) {
          setError(
            isExplore ? "Failed to load explore posts" : "Failed to load feed",
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadFeed();

    return () => {
      mounted = false;
    };
  }, [isExplore]);

  const loadMoreExplorePosts = async () => {
    if (!isExplore || loadingMore || !hasMore) {
      return;
    }

    setLoadingMore(true);
    setError("");

    try {
      const response = await postApi.getExplore(
        EXPLORE_PAGE_SIZE,
        posts.length,
      );

      if (!response.success) {
        setError(response.message ?? "Failed to load more posts");
        return;
      }

      const newPosts = response.data ?? [];
      setPosts((currentPosts) => [...currentPosts, ...newPosts]);
      setHasMore(newPosts.length === EXPLORE_PAGE_SIZE);
    } catch {
      setError("Failed to load more posts");
    } finally {
      setLoadingMore(false);
    }
  };

  const emptyMessage = isExplore
    ? "No public posts are available yet."
    : "No posts in your feed.";

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <PageHeader
            eyebrow={isExplore ? "Explore" : "Personalized"}
            title={isExplore ? "All public posts" : "Feed"}
          />

          <p className="mt-1 text-sm text-white/50">
            {isExplore
              ? "Newest public posts from every public community."
              : "Posts from your communities and users you follow."}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setSortDirection((current) => (current === "desc" ? "asc" : "desc"))
          }
          className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white transition hover:bg-white/[0.08]"
        >
          {sortDirection === "desc" ? "Newest first" : "Oldest first"}
        </button>
      </div>

      {loading && (
        <p className="text-sm text-white/40">
          {isExplore ? "Loading public posts..." : "Loading feed..."}
        </p>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}

      {!loading && !error && posts.length === 0 && (
        <p className="text-sm text-white/40">{emptyMessage}</p>
      )}

      <div className="space-y-4">
        {sortedPosts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>

      {isExplore && !loading && posts.length > 0 && (
        <div className="mt-6 flex justify-center">
          {hasMore ? (
            <button
              type="button"
              onClick={loadMoreExplorePosts}
              disabled={loadingMore}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-2 text-sm text-white transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingMore ? "Loading..." : "Load more"}
            </button>
          ) : (
            <p className="text-xs text-white/30">You reached the end.</p>
          )}
        </div>
      )}
    </div>
  );
}
