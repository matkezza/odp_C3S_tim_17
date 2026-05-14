import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostDetailsDto, PostCommentDto } from "../../models/posts/PostTypes";

function CommentCard({ comment }: { comment: PostCommentDto }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-white">
          @{comment.authorUsername}
        </p>

        <span className="text-xs text-white/40">
          {new Date(comment.createdAt).toLocaleString()}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/70">
        {comment.content}
      </p>

      <p className="mt-2 text-xs text-white/40">
        Likes: {comment.likeCount}
      </p>

      {comment.replies.length > 0 && (
        <div className="mt-4 space-y-3 border-l border-white/10 pl-4">
          {comment.replies.map((reply) => (
            <CommentCard key={reply.id} comment={reply} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function PostDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState<PostDetailsDto | null>(null);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const postId = Number(id);

  const loadPost = async () => {
    try {
      setLoading(true);
      setError("");

      if (!Number.isInteger(postId) || postId <= 0) {
        setError("Invalid post id");
        return;
      }

      const response = await postApi.getById(postId);

      if (!response.success) {
        setError(response.message ?? "Failed to load post");
        return;
      }

      setPost(response.data);
    } catch {
      setError("Failed to load post");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPost();
  }, [postId]);

  const handleDelete = async () => {
    if (!post) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this post?",
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await postApi.delete(post.id);

      if (!response.success) {
        setError(response.message ?? "Failed to delete post");
        return;
      }

      navigate(`/communities/${post.communityId}`);
    } catch {
      setError("Failed to delete post");
    }
  };

  const handleAddComment = async () => {
    if (!post) {
      return;
    }

    const trimmedComment = commentText.trim();

    if (trimmedComment.length === 0) {
      setError("Comment cannot be empty");
      return;
    }

    try {
      const response = await postApi.addComment(post.id, trimmedComment, null);

      if (!response.success) {
        setError(response.message ?? "Failed to add comment");
        return;
      }

      setCommentText("");
      await loadPost();
    } catch {
      setError("Failed to add comment");
    }
  };

  if (loading) {
    return (
      <main className="p-6 text-white">
        Loading post...
      </main>
    );
  }

  if (error && !post) {
    return (
      <main className="p-6 text-white">
        <p className="text-red-400">{error}</p>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="p-6 text-white">
        Post not found.
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl p-6 text-white">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm text-white/50">
              Community: {post.communityName}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {post.title}
            </h1>

            <p className="mt-2 text-sm text-white/50">
              Posted by @{post.authorUsername} ·{" "}
              {new Date(post.createdAt).toLocaleString()}
            </p>
          </div>

          {(post.canEdit || post.canDelete) && (
            <div className="flex gap-2">
              {post.canEdit && (
                <Link
                  to={`/posts/${post.id}/edit`}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10"
                >
                  Edit
                </Link>
              )}

              {post.canDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-lg bg-red-500/80 px-4 py-2 text-sm text-white hover:bg-red-500"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>

        {post.mediaUrl && (
          <img
            src={post.mediaUrl}
            alt={post.title}
            className="mt-6 max-h-[420px] w-full rounded-2xl object-cover"
          />
        )}

        <div className="mt-6 whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/20 p-5 text-sm leading-7 text-white/65">
          {post.content}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {post.tags.length > 0 ? (
            post.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70"
              >
                #{tag.name}
              </span>
            ))
          ) : (
            <span className="text-sm text-white/40">
              No tags
            </span>
          )}
        </div>

        <div className="mt-5 flex gap-4 text-sm text-white/50">
          <span>Likes: {post.likeCount}</span>
          <span>Comments: {post.commentCount}</span>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-xl font-semibold">
          Comments
        </h2>

        {error && (
          <p className="mt-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="mt-4">
          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder="Write a comment..."
            className="min-h-28 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/30"
          />

          <button
            type="button"
            onClick={handleAddComment}
            className="mt-3 rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600"
          >
            Add comment
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {post.comments.length > 0 ? (
            post.comments.map((comment) => (
              <CommentCard key={comment.id} comment={comment} />
            ))
          ) : (
            <p className="text-sm text-white/40">
              No comments yet.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}