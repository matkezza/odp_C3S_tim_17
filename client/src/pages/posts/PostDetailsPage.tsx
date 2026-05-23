import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { postApi } from "../../api_services/post/PostAPIService";
import { commentApi } from "../../api_services/comment/CommentAPIService";
import { tagApi, type TagDto } from "../../api_services/tags/TagAPIService";
import type {
  PostDetailsDto,
  PostCommentDto,
} from "../../models/posts/PostTypes";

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

      <p className="mt-2 text-xs text-white/40">Likes: {comment.likeCount}</p>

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

  const [availableTags, setAvailableTags] = useState<TagDto[]>([]);
  const [selectedTagId, setSelectedTagId] = useState("");
  const [likeLoading, setLikeLoading] = useState(false);
  const [tagLoading, setTagLoading] = useState(false);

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

      if (!response.success || !response.data) {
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

  const loadTags = async () => {
    try {
      const response = await tagApi.getAll();

      if (response.success) {
        setAvailableTags(response.data ?? []);
      }
    } catch {
      // Tagovi nisu kritični za prikaz posta.
    }
  };

  useEffect(() => {
    void loadPost();
  }, [postId]);

  useEffect(() => {
    void loadTags();
  }, []);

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
      const response = await commentApi.add(post.id, trimmedComment, null);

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

  const handleLikeToggle = async () => {
    if (!post) {
      return;
    }

    try {
      setLikeLoading(true);
      setError("");

      const response =
        post.isLiked === true
          ? await postApi.unlike(post.id)
          : await postApi.like(post.id);

      if (!response.success) {
        setError(response.message ?? "Failed to update like.");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        const wasLiked = currentPost.isLiked === true;

        return {
          ...currentPost,
          isLiked: !wasLiked,
          likeCount: wasLiked
            ? Math.max(0, currentPost.likeCount - 1)
            : currentPost.likeCount + 1,
        };
      });
    } catch {
      setError("Failed to update like.");
    } finally {
      setLikeLoading(false);
    }
  };

  const handleAddTag = async () => {
    if (!post) {
      return;
    }

    const tagId = Number(selectedTagId);

    if (!Number.isInteger(tagId) || tagId <= 0) {
      setError("Please select a tag.");
      return;
    }

    try {
      setTagLoading(true);
      setError("");

      const response = await postApi.addTag(post.id, tagId);

      if (!response.success) {
        setError(response.message ?? "Failed to add tag.");
        return;
      }

      setSelectedTagId("");
      await loadPost();
    } catch {
      setError("Failed to add tag.");
    } finally {
      setTagLoading(false);
    }
  };

  const handleRemoveTag = async (tagId: number) => {
    if (!post) {
      return;
    }

    try {
      setTagLoading(true);
      setError("");

      const response = await postApi.removeTag(post.id, tagId);

      if (!response.success) {
        setError(response.message ?? "Failed to remove tag.");
        return;
      }

      await loadPost();
    } catch {
      setError("Failed to remove tag.");
    } finally {
      setTagLoading(false);
    }
  };

  if (loading) {
    return <main className="p-6 text-white">Loading post...</main>;
  }

  if (error && !post) {
    return (
      <main className="p-6 text-white">
        <p className="text-red-400">{error}</p>
      </main>
    );
  }

  if (!post) {
    return <main className="p-6 text-white">Post not found.</main>;
  }

  const visibleTags = post.tags ?? [];
  const tagsForSelect = availableTags.filter(
    (tag) => !visibleTags.some((postTag) => postTag.id === tag.id),
  );

  return (
    <main className="mx-auto max-w-4xl p-6 text-white">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm text-white/50">
              Community: {post.communityName}
            </p>

            <h1 className="mt-2 text-3xl font-bold">{post.title}</h1>

            <p className="mt-2 text-sm text-white/50">
              Posted by @{post.authorUsername} ·{" "}
              {new Date(post.createdAt).toLocaleString()}
            </p>
          </div>

          {(post.canEdit || post.canDelete) && (
            <div className="flex gap-3">
              {post.canEdit && (
                <Link
                  to={`/posts/${post.id}/edit`}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10 cursor-pointer"
                >
                  Edit
                </Link>
              )}

              {post.canDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-lg bg-red-500/80 px-4 py-2 text-sm text-white hover:bg-red-500 cursor-pointer"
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

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-5">
          <div className="flex flex-wrap gap-2">
            {visibleTags.length > 0 ? (
              visibleTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleRemoveTag(tag.id)}
                  disabled={tagLoading || !post.canEdit}
                  className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  title={
                    post.canEdit
                      ? "Remove tag"
                      : "Only author or moderator can remove tags"
                  }
                >
                  #{tag.name} {post.canEdit ? "×" : ""}
                </button>
              ))
            ) : (
              <span className="text-sm text-white/40">No tags</span>
            )}
          </div>

          {post.canEdit && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <select
                value={selectedTagId}
                onChange={(event) => setSelectedTagId(event.target.value)}
                disabled={tagLoading}
                className="rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-white outline-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Select tag</option>
                {tagsForSelect.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    #{tag.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddTag}
                disabled={tagLoading || selectedTagId === ""}
                className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {tagLoading ? "Saving..." : "Add tag"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/50">
          <button
            type="button"
            onClick={handleLikeToggle}
            disabled={likeLoading}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {likeLoading ? "Saving..." : post.isLiked ? "Unlike" : "Like"}
          </button>

          <span>Likes: {post.likeCount}</span>
          <span>Comments: {post.commentCount}</span>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-xl font-semibold">Comments</h2>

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
            className="mt-3 rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 cursor-pointer"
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
            <p className="text-sm text-white/40">No comments yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
