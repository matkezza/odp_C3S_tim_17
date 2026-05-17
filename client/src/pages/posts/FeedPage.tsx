import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/UI";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostDto } from "../../models/posts/PostTypes";

export default function FeedPage() {
  const [posts, setPosts] = useState<PostDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortDirection, setSortDirection] = useState<"desc" | "asc">("desc");

  const sortedPosts = [...posts].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();

    return sortDirection === "desc" ? dateB - dateA : dateA - dateB;
  });

  useEffect(() => {
    let mounted = true;

    async function loadFeed() {
      try {
        const response = await postApi.getFeed();

        if (!mounted) return;

        if (!response.success) {
          setError(response.message ?? "Failed to load feed");
          return;
        }

        setPosts(response.data);
      } catch {
        if (mounted) {
          setError("Failed to load feed");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadFeed();

    return () => {
      mounted = false;
    };
  }, []);

  //   author_username
  // created_at
  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <PageHeader eyebrow="Personalized" title="Feed" />

          <p className="text-white/50 text-sm mt-1">
            Posts from your communities and users you follow.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setSortDirection((current) => (current === "desc" ? "asc" : "desc"))
          }
          className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white hover:bg-white/[0.08] transition"
        >
          {sortDirection === "desc" ? "Newest first" : "Oldest first"}
        </button>
      </div>

      {loading && <p className="text-white/40 text-sm">Loading feed...</p>}

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {!loading && !error && posts.length === 0 && (
        <p className="text-white/40 text-sm">No posts in your feed.</p>
      )}

      <div className="space-y-4">
        {sortedPosts.map((post) => (
          <Link
            key={post.id}
            to={`/posts/${post.id}`}
            className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:bg-white/[0.06] transition"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-white text-xl font-semibold">
                  {post.title}
                </h2>

                <p className="text-white/50 text-sm mt-1">
                  by {post.authorUsername}
                </p>

                <p className="text-white/60 text-sm mt-3 line-clamp-2">
                  {post.content}
                </p>
              </div>

              <div className="text-white/40 text-xs whitespace-nowrap">
                {new Date(post.createdAt).toLocaleString()}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
