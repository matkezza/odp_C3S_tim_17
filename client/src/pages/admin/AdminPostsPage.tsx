import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Empty,
  ErrorBox,
  PageHeader,
  Spinner,
  SuccessBox,
  Table,
  TableHead,
} from "../../components/ui/UI";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostDto } from "../../models/posts/PostTypes";

const ADMIN_POSTS_PAGE_SIZE = 50;

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState<number | undefined>(undefined);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const response = await postApi.getAllForAdmin(ADMIN_POSTS_PAGE_SIZE, 0);

      if (!response.success) {
        setError(response.message ?? "Failed to load posts");
        return;
      }

      const loadedPosts = response.data ?? [];
      setPosts(loadedPosts);
      setHasMore(loadedPosts.length === ADMIN_POSTS_PAGE_SIZE);
    } catch {
      setError("Failed to load posts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadPosts();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadPosts]);

  const loadMorePosts = async () => {
    if (loadingMore || !hasMore) {
      return;
    }

    try {
      setLoadingMore(true);
      setError("");

      const response = await postApi.getAllForAdmin(
        ADMIN_POSTS_PAGE_SIZE,
        posts.length,
      );

      if (!response.success) {
        setError(response.message ?? "Failed to load more posts");
        return;
      }

      const loadedPosts = response.data ?? [];
      setPosts((currentPosts) => [...currentPosts, ...loadedPosts]);
      setHasMore(loadedPosts.length === ADMIN_POSTS_PAGE_SIZE);
    } catch {
      setError("Failed to load more posts");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleDeletePost = async (post: PostDto) => {
    const confirmed = window.confirm(
      `Delete post "${post.title}"? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    const previousPosts = posts;

    try {
      setDeletingPostId(post.id);
      setError("");
      setSuccess("");

      setPosts((currentPosts) =>
        currentPosts.filter((currentPost) => currentPost.id !== post.id),
      );

      const response = await postApi.delete(post.id);

      if (!response.success) {
        setPosts(previousPosts);
        setError(response.message ?? "Failed to delete post");
        return;
      }

      setSuccess("Post deleted successfully");
    } catch {
      setPosts(previousPosts);
      setError("Failed to delete post");
    } finally {
      setDeletingPostId(undefined);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="All posts"
        action={
          <button
            type="button"
            onClick={loadPosts}
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
        }
      />

      <div className="mb-5 space-y-3">
        {error && <ErrorBox message={error} />}
        {success && <SuccessBox message={success} />}
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-sm text-white/40">
          <Spinner /> Loading posts...
        </div>
      ) : posts.length === 0 ? (
        <Empty message="No posts found" />
      ) : (
        <>
          <Table>
            <TableHead
              columns={[
                "ID",
                "Title",
                "Author",
                "Content",
                "Stats",
                "Created",
                "Actions",
              ]}
            />

            <tbody>
              {posts.map((post) => {
                const isDeleting = deletingPostId === post.id;

                return (
                  <tr
                    key={post.id}
                    className="border-t border-white/4 transition-colors hover:bg-white/2"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-white/30">
                      {post.id}
                    </td>

                    <td className="max-w-xs px-5 py-3.5 text-sm text-white/80">
                      <span className="line-clamp-2">{post.title}</span>
                    </td>

                    <td className="px-5 py-3.5 text-sm text-white/40">
                      @{post.authorUsername}
                    </td>

                    <td className="max-w-md px-5 py-3.5 text-sm text-white/40">
                      <span className="line-clamp-2">{post.content}</span>
                    </td>

                    <td className="px-5 py-3.5 text-xs text-white/30">
                      <div>{post.likeCount} likes</div>
                      <div>{post.commentCount} comments</div>
                    </td>

                    <td className="px-5 py-3.5 text-xs text-white/30">
                      {new Date(post.createdAt).toLocaleString()}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/posts/${post.id}`}
                          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/5"
                        >
                          View
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          disabled={isDeleting}
                          className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDeleting ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>

          <div className="mt-6 flex justify-center">
            {hasMore ? (
              <button
                type="button"
                onClick={loadMorePosts}
                disabled={loadingMore}
                className="rounded-xl border border-white/10 bg-white/4 px-5 py-2 text-sm text-white transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingMore ? "Loading..." : "Load more"}
              </button>
            ) : (
              <p className="text-xs text-white/30">You reached the end.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
 