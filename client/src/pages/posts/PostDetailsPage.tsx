import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { postApi } from "../../api_services/post/PostAPIService";
import { commentApi } from "../../api_services/comment/CommentAPIService";
import type {
  PostDetailsDto,
  PostCommentDto,
} from "../../models/posts/PostTypes";

type CommentSortOption = "oldest" | "newest" | "likes";

type CommentCardProps = {
  comment: PostCommentDto;
  depth: number;
  replyingToId: number | null;
  replyText: string;
  editingCommentId: number | null;
  editText: string;
  actionLoadingId: number | null;
  onStartReply: (commentId: number) => void;
  onCancelReply: () => void;
  onReplyTextChange: (value: string) => void;
  onSubmitReply: (commentId: number) => Promise<void>;
  onStartEdit: (comment: PostCommentDto) => void;
  onCancelEdit: () => void;
  onEditTextChange: (value: string) => void;
  onSubmitEdit: (commentId: number) => Promise<void>;
  onDelete: (commentId: number) => Promise<void>;
  onMarkProblematic: (commentId: number) => Promise<void>;
  onToggleLike: (comment: PostCommentDto) => Promise<void>;
};

function CommentCard({
  comment,
  depth,
  replyingToId,
  replyText,
  editingCommentId,
  editText,
  actionLoadingId,
  onStartReply,
  onCancelReply,
  onReplyTextChange,
  onSubmitReply,
  onStartEdit,
  onCancelEdit,
  onEditTextChange,
  onSubmitEdit,
  onDelete,
  onMarkProblematic,
  onToggleLike,
}: CommentCardProps) {
  const isReplyFormOpen = replyingToId === comment.id;
  const isEditFormOpen = editingCommentId === comment.id;
  const isLoading = actionLoadingId === comment.id;
  const canReply = !comment.isDeleted;
  const canEdit = !comment.isDeleted && Boolean(comment.canEdit);

  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-white">
              @{comment.authorUsername}
            </p>

            {comment.isDeleted && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/45">
                deleted
              </span>
            )}

            {comment.isProblematic && (
              <span className="rounded-full border border-orange-400/30 bg-orange-500/10 px-2 py-0.5 text-[11px] text-orange-200">
                problematic
              </span>
            )}
          </div>

          <span className="mt-1 block text-xs text-white/40">
            {new Date(comment.createdAt).toLocaleString()}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => onToggleLike(comment)}
            disabled={isLoading || comment.isDeleted}
            className={`rounded-lg border px-3 py-1 disabled:cursor-not-allowed disabled:opacity-50 ${
              comment.isLiked
                ? "border-pink-500/40 bg-pink-500/10 text-pink-200 hover:bg-pink-500/20"
                : "border-white/10 text-white/60 hover:bg-white/10"
            }`}
          >
            {comment.isLiked ? "Unlike" : "Like"} · {comment.likeCount}
          </button>

          {canReply && depth === 0 && (
            <button
              type="button"
              onClick={() => onStartReply(comment.id)}
              disabled={isLoading}
              className="rounded-lg border border-white/10 px-3 py-1 text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reply
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={() => onStartEdit(comment)}
              disabled={isLoading}
              className="rounded-lg border border-white/10 px-3 py-1 text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Edit
            </button>
          )}

          {comment.canDelete && (
            <button
              type="button"
              onClick={() => onDelete(comment.id)}
              disabled={isLoading}
              className="rounded-lg border border-red-500/30 px-3 py-1 text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Delete
            </button>
          )}

          {comment.canMarkProblematic && (
            <button
              type="button"
              onClick={() => onMarkProblematic(comment.id)}
              disabled={isLoading}
              className="rounded-lg border border-orange-500/30 px-3 py-1 text-orange-200 hover:bg-orange-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Mark problematic
            </button>
          )}
        </div>
      </div>

      {isEditFormOpen ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <textarea
            value={editText}
            onChange={(event) => onEditTextChange(event.target.value)}
            placeholder="Edit comment..."
            className="min-h-20 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/30"
          />

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onSubmitEdit(comment.id)}
              disabled={isLoading}
              className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save
            </button>

            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isLoading}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p
          className={`mt-3 whitespace-pre-wrap text-sm leading-6 ${
            comment.isDeleted ? "italic text-white/40" : "text-white/70"
          }`}
        >
          {comment.content}
        </p>
      )}

      {isReplyFormOpen && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
          <textarea
            value={replyText}
            onChange={(event) => onReplyTextChange(event.target.value)}
            placeholder="Write a reply..."
            className="min-h-20 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/30"
          />

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onSubmitReply(comment.id)}
              disabled={isLoading}
              className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add reply
            </button>

            <button
              type="button"
              onClick={onCancelReply}
              disabled={isLoading}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {comment.replies.length > 0 && (
        <div className="mt-4 space-y-3 border-l border-white/10 pl-4">
          {comment.replies.map((reply) => (
            <CommentCard
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              replyingToId={replyingToId}
              replyText={replyText}
              editingCommentId={editingCommentId}
              editText={editText}
              actionLoadingId={actionLoadingId}
              onStartReply={onStartReply}
              onCancelReply={onCancelReply}
              onReplyTextChange={onReplyTextChange}
              onSubmitReply={onSubmitReply}
              onStartEdit={onStartEdit}
              onCancelEdit={onCancelEdit}
              onEditTextChange={onEditTextChange}
              onSubmitEdit={onSubmitEdit}
              onDelete={onDelete}
              onMarkProblematic={onMarkProblematic}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function countComments(comments: PostCommentDto[]): number {
  return comments.reduce((total, comment) => {
    return total + 1 + countComments(comment.replies);
  }, 0);
}

function sortCommentTree(
  comments: PostCommentDto[],
  sortOption: CommentSortOption,
): PostCommentDto[] {
  const sortedComments = [...comments].sort((firstComment, secondComment) => {
    const firstCreatedAt = new Date(firstComment.createdAt).getTime();
    const secondCreatedAt = new Date(secondComment.createdAt).getTime();

    if (sortOption === "newest") {
      return (
        secondCreatedAt - firstCreatedAt || secondComment.id - firstComment.id
      );
    }

    if (sortOption === "likes") {
      return (
        secondComment.likeCount - firstComment.likeCount ||
        secondCreatedAt - firstCreatedAt ||
        secondComment.id - firstComment.id
      );
    }

    return firstCreatedAt - secondCreatedAt || firstComment.id - secondComment.id;
  });

  return sortedComments.map((comment) => ({
    ...comment,
    replies: sortCommentTree(comment.replies, sortOption),
  }));
}

function updateCommentTree(
  comments: PostCommentDto[],
  commentId: number,
  updater: (comment: PostCommentDto) => PostCommentDto,
): PostCommentDto[] {
  return comments.map((comment) => {
    if (comment.id === commentId) {
      return updater(comment);
    }

    return {
      ...comment,
      replies: updateCommentTree(comment.replies, commentId, updater),
    };
  });
}

export default function PostDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState<PostDetailsDto | null>(null);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [commentSort, setCommentSort] = useState<CommentSortOption>("oldest");

  const postId = Number(id);

  const loadPost = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) {
        setLoading(true);
      }

      setError("");

      if (!Number.isInteger(postId) || postId <= 0) {
        setError("Invalid post id");
        return;
      }

      const [postResponse, commentsResponse] = await Promise.all([
        postApi.getById(postId),
        commentApi.getByPost(postId),
      ]);

      if (!postResponse.success) {
        setError(postResponse.message ?? "Failed to load post");
        return;
      }

      if (!commentsResponse.success) {
        setError(commentsResponse.message ?? "Failed to load comments");
        return;
      }

      setPost({
        ...postResponse.data,
        comments: commentsResponse.data,
        commentCount: countComments(commentsResponse.data),
      });
    } catch {
      setError("Failed to load post");
    } finally {
      if (showSpinner) {
        setLoading(false);
      }
    }
  }, [postId]);

  useEffect(() => 
    {
      const timeoutId = window.setTimeout(() => {
      void loadPost();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadPost]);

  const handleDelete = async () => {
    if (!post || post.id === 0) {
      return;
    }

    try {
      setDeleting(true);
      setError("");

      const response = await postApi.delete(post.id);

      if (!response.success) {
        setError(response.message ?? "Failed to delete post");
        setShowDeleteConfirm(false);
        return;
      }

      navigate(`/communities/${post.communityId}`);
    } catch {
      setError("Failed to delete post");
      setShowDeleteConfirm(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddComment = async () => {
    if (!post || post.id === 0) {
      return;
    }

    const trimmedComment = commentText.trim();

    if (trimmedComment.length === 0) {
      setError("Comment cannot be empty");
      return;
    }

    try {
      setError("");

      const response = await commentApi.add(post.id, trimmedComment, null);

      if (!response.success) {
        setError(response.message ?? "Failed to add comment");
        return;
      }

      setCommentText("");
      await loadPost(false);
    } catch {
      setError("Failed to add comment");
    }
  };

  const handleSubmitReply = async (commentId: number) => {
    if (!post) {
      return;
    }

    const trimmedReply = replyText.trim();

    if (trimmedReply.length === 0) {
      setError("Reply cannot be empty");
      return;
    }

    try {
      setActionLoadingId(commentId);
      setError("");

      const response = await commentApi.add(post.id, trimmedReply, commentId);

      if (!response.success) {
        setError(response.message ?? "Failed to add reply");
        return;
      }

      setReplyText("");
      setReplyingToId(null);
      await loadPost(false);
    } catch {
      setError("Failed to add reply");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!post) {
      return;
    }

    const confirmed = window.confirm("Delete this comment?");

    if (!confirmed) {
      return;
    }

    try {
      setActionLoadingId(commentId);
      setError("");

      const response = await commentApi.delete(commentId);

      if (!response.success) {
        setError(response.message ?? "Failed to delete comment");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        return {
          ...currentPost,
          comments: updateCommentTree(
            currentPost.comments,
            commentId,
            (currentComment) => ({
              ...currentComment,
              content: "[komentar obrisan]",
              isDeleted: true,
              canDelete: false,
              canMarkProblematic: false,
            }),
          ),
        };
      });
    } catch {
      setError("Failed to delete comment");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSubmitEditComment = async (commentId: number) => {
    if (!post) {
      return;
    }

    const trimmedContent = editText.trim();

    if (trimmedContent.length === 0) {
      setError("Comment cannot be empty");
      return;
    }

    try {
      setActionLoadingId(commentId);
      setError("");

      const response = await commentApi.updateContent(commentId, trimmedContent);

      if (!response.success) {
        setError(response.message ?? "Failed to update comment");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        return {
          ...currentPost,
          comments: updateCommentTree(
            currentPost.comments,
            commentId,
            (currentComment) => ({
              ...currentComment,
              content: trimmedContent,
            }),
          ),
        };
      });

      setEditingCommentId(null);
      setEditText("");
    } catch {
      setError("Failed to update comment");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleMarkProblematic = async (commentId: number) => {
    if (!post) {
      return;
    }

    try {
      setActionLoadingId(commentId);
      setError("");

      const response = await commentApi.markProblematic(commentId);

      if (!response.success) {
        setError(response.message ?? "Failed to mark comment");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        return {
          ...currentPost,
          comments: updateCommentTree(
            currentPost.comments,
            commentId,
            (currentComment) => ({
              ...currentComment,
              isProblematic: true,
              canMarkProblematic: false,
            }),
          ),
        };
      });
    } catch {
      setError("Failed to mark comment");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleCommentLike = async (comment: PostCommentDto) => {
    if (!post || comment.isDeleted) {
      return;
    }

    try {
      setActionLoadingId(comment.id);
      setError("");

      const response = comment.isLiked
        ? await commentApi.unlike(comment.id)
        : await commentApi.like(comment.id);

      if (!response.success) {
        setError(response.message ?? "Failed to update comment like");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        return {
          ...currentPost,
          comments: updateCommentTree(
            currentPost.comments,
            comment.id,
            (currentComment) => ({
              ...currentComment,
              isLiked: !comment.isLiked,
              likeCount: comment.isLiked
                ? Math.max(0, currentComment.likeCount - 1)
                : currentComment.likeCount + 1,
            }),
          ),
        };
      });
    } catch {
      setError("Failed to update comment like");
    } finally {
      setActionLoadingId(null);
    }
  };

  const sortedComments = useMemo(() => {
    if (!post) {
      return [];
    }

    return sortCommentTree(post.comments, commentSort);
  }, [post, commentSort]);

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

  if (!post || post.id === 0) {
    return <main className="p-6 text-white">Post not found.</main>;
  }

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
                  onClick={() => setShowDeleteConfirm(true)}
                  className="cursor-pointer rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10"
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
            className="mt-6 max-h-105 w-full rounded-2xl object-cover"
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
            <span className="text-sm text-white/40">No tags</span>
          )}
        </div>

        <div className="mt-5 flex gap-4 text-sm text-white/50">
          <span>Likes: {post.likeCount}</span>
          <span>Comments: {post.commentCount}</span>
        </div>

        {showDeleteConfirm && (
          <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
            <h3 className="text-sm font-semibold text-red-200">Delete post?</h3>

            <p className="mt-1 text-sm text-white/50">
              This action cannot be undone. The post, its comments, likes and
              tag connections will be removed.
            </p>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="cursor-pointer rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Yes, delete"}
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Comments</h2>
            <p className="mt-1 text-sm text-white/45">
              {post.commentCount} total
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-white/60">
            Sort
            <select
              value={commentSort}
              onChange={(event) =>
                setCommentSort(event.target.value as CommentSortOption)
              }
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none hover:bg-zinc-900"
            >
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
              <option value="likes">Most liked</option>
            </select>
          </label>
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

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
          {sortedComments.length > 0 ? (
            sortedComments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                depth={0}
                replyingToId={replyingToId}
                replyText={replyText}
                editingCommentId={editingCommentId}
                editText={editText}
                actionLoadingId={actionLoadingId}
                onStartReply={(commentId) => {
                  setReplyingToId(commentId);
                  setReplyText("");
                  setEditingCommentId(null);
                  setEditText("");
                }}
                onCancelReply={() => {
                  setReplyingToId(null);
                  setReplyText("");
                }}
                onReplyTextChange={setReplyText}
                onSubmitReply={handleSubmitReply}
                onStartEdit={(comment) => {
                  setEditingCommentId(comment.id);
                  setEditText(comment.content);
                  setReplyingToId(null);
                  setReplyText("");
                }}
                onCancelEdit={() => {
                  setEditingCommentId(null);
                  setEditText("");
                }}
                onEditTextChange={setEditText}
                onSubmitEdit={handleSubmitEditComment}
                onDelete={handleDeleteComment}
                onMarkProblematic={handleMarkProblematic}
                onToggleLike={handleToggleCommentLike}
              />
            ))
          ) : (
            <p className="text-sm text-white/40">No comments yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}