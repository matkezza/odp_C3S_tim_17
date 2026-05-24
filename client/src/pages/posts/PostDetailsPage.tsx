import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { postApi } from "../../api_services/post/PostAPIService";
import { commentApi } from "../../api_services/comment/CommentAPIService";
import { tagApi, type TagDto } from "../../api_services/tags/TagAPIService";
import { useAuth } from "../../hooks/auth/useAuthHook";
import type {
  PostCommentDto,
  PostDetailsDto,
} from "../../models/posts/PostTypes";

type CommentSort =
  | "newest"
  | "popular"
  | "alphabetical"
  | "reverse-alphabetical";

interface CommentCardProps {
  comment: PostCommentDto;
  depth: number;
  onReply: (parentId: number, content: string) => Promise<void>;
  onDelete: (commentId: number) => Promise<void>;
  onEdit: (commentId: number, content: string) => Promise<void>;
  onToggleProblematic: (comment: PostCommentDto) => Promise<void>;
  onToggleLike: (comment: PostCommentDto) => Promise<void>;
  isAuthenticated: boolean;
}

function sortComments(
  comments: PostCommentDto[],
  sort: CommentSort,
): PostCommentDto[] {
  const sorted = [...comments].sort((left, right) => {
    if (sort === "popular") {
      const likeDifference = (right.likeCount ?? 0) - (left.likeCount ?? 0);

      if (likeDifference !== 0) {
        return likeDifference;
      }

      return (
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      );
    }

    if (sort === "alphabetical") {
      const textCompare = (left.content ?? "").localeCompare(
        right.content ?? "",
        undefined,
        { sensitivity: "base" },
      );

      if (textCompare !== 0) {
        return textCompare;
      }

      return (
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      );
    }

    if (sort === "reverse-alphabetical") {
      const textCompare = (right.content ?? "").localeCompare(
        left.content ?? "",
        undefined,
        { sensitivity: "base" },
      );

      if (textCompare !== 0) {
        return textCompare;
      }

      return (
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      );
    }

    return (
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    );
  });

  return sorted.map(
    (comment): PostCommentDto => ({
      ...comment,
      replies: sortComments(comment.replies ?? [], sort),
    }),
  );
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
      replies: updateCommentTree(comment.replies ?? [], commentId, updater),
    };
  });
}

function CommentCard({
  comment,
  depth,
  onReply,
  onDelete,
  onEdit,
  onToggleProblematic,
  onToggleLike,
  isAuthenticated,
}: CommentCardProps) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [busy, setBusy] = useState(false);

  const canReply = isAuthenticated && depth === 0 && !comment.isDeleted;

  const submitReply = async () => {
    const trimmed = replyText.trim();

    if (trimmed.length < 3 || trimmed.length > 1000) {
      return;
    }

    setBusy(true);
    try {
      await onReply(comment.id, trimmed);
      setReplyText("");
      setReplyOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const submitEdit = async () => {
    const trimmed = editText.trim();

    if (trimmed.length < 3 || trimmed.length > 1000) {
      return;
    }

    setBusy(true);
    try {
      await onEdit(comment.id, trimmed);
      setEditOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">
            @{comment.authorUsername}
          </p>
          <p className="mt-1 text-xs text-white/35">
            {new Date(comment.createdAt).toLocaleString()}
          </p>
        </div>

        {comment.isProblematic && !comment.isDeleted && (
          <span className="w-fit rounded-full border border-amber-300/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
            Problematičan komentar
          </span>
        )}
      </div>

      {editOpen ? (
        <div className="mt-4 space-y-3">
          <textarea
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            className="min-h-24 w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-white outline-none placeholder:text-white/25"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={submitEdit}
              disabled={
                busy ||
                editText.trim().length < 3 ||
                editText.trim().length > 1000
              }
              className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black disabled:opacity-50"
            >
              Sačuvaj
            </button>
            <button
              type="button"
              onClick={() => {
                setEditOpen(false);
                setEditText(comment.content);
              }}
              disabled={busy}
              className="rounded-lg border border-white/10 px-3 py-2 text-xs text-white/60 hover:bg-white/10 disabled:opacity-50"
            >
              Odustani
            </button>
          </div>
        </div>
      ) : (
        <p
          className={`mt-4 whitespace-pre-wrap text-sm leading-6 ${
            comment.isDeleted ? "text-white/35 italic" : "text-white/70"
          }`}
        >
          {comment.content}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/40">
        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => runAction(() => onToggleLike(comment))}
            disabled={busy || comment.isDeleted}
            className={`rounded-lg border px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 ${
              comment.isLiked
                ? "border-blue-300/30 bg-blue-500/15 text-blue-100 hover:bg-blue-500/25"
                : "border-white/10 hover:bg-white/10"
            }`}
          >
            {comment.isLiked ? "Unlike" : "Like"} · {comment.likeCount}
          </button>
        ) : (
          <span className="rounded-lg border border-white/10 px-3 py-1.5 text-white/35">
            Likes · {comment.likeCount}
          </span>
        )}

        {canReply && (
          <button
            type="button"
            onClick={() => setReplyOpen((current) => !current)}
            disabled={busy}
            className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/10 disabled:opacity-50"
          >
            Reply
          </button>
        )}

        {comment.canEdit && !editOpen && (
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            disabled={busy}
            className="rounded-lg border border-white/10 px-3 py-1.5 hover:bg-white/10 disabled:opacity-50"
          >
            Edit
          </button>
        )}

        {comment.canDelete && (
          <button
            type="button"
            onClick={() => runAction(() => onDelete(comment.id))}
            disabled={busy}
            className="rounded-lg border border-red-400/20 px-3 py-1.5 text-red-200 hover:bg-red-500/10 disabled:opacity-50"
          >
            Delete
          </button>
        )}

        {comment.canMarkProblematic && (
          <button
            type="button"
            onClick={() => runAction(() => onToggleProblematic(comment))}
            disabled={busy}
            className={`rounded-lg border px-3 py-1.5 disabled:opacity-50 ${
              comment.isProblematic
                ? "border-emerald-300/20 text-emerald-100 hover:bg-emerald-500/10"
                : "border-amber-300/20 text-amber-100 hover:bg-amber-500/10"
            }`}
          >
            {comment.isProblematic ? "Unmark problematic" : "Mark problematic"}
          </button>
        )}
      </div>

      {replyOpen && (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <textarea
            value={replyText}
            onChange={(event) => setReplyText(event.target.value)}
            placeholder={`Reply to @${comment.authorUsername}`}
            className="min-h-20 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/25"
          />
          <button
            type="button"
            onClick={submitReply}
            disabled={
              busy ||
              replyText.trim().length < 3 ||
              replyText.trim().length > 1000
            }
            className="mt-2 rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add reply
          </button>
        </div>
      )}

      {(comment.replies ?? []).length > 0 && (
        <div className="mt-4 space-y-3 border-l border-white/10 pl-4">
          {(comment.replies ?? []).map((reply) => (
            <CommentCard
              key={reply.id}
              comment={reply}
              depth={depth + 1}
              onReply={onReply}
              onDelete={onDelete}
              onEdit={onEdit}
              onToggleProblematic={onToggleProblematic}
              onToggleLike={onToggleLike}
              isAuthenticated={isAuthenticated}
            />
          ))}
        </div>
      )}
    </article>
  );
}

export default function PostDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [post, setPost] = useState<PostDetailsDto | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commentSort, setCommentSort] = useState<CommentSort>("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [availableTags, setAvailableTags] = useState<TagDto[]>([]);
  const [selectedTagId, setSelectedTagId] = useState("");
  const [likeLoading, setLikeLoading] = useState(false);
  const [tagLoading, setTagLoading] = useState(false);

  const postId = Number(id);

  const setCommentsOnPost = (comments: PostCommentDto[]) => {
    setPost((currentPost) => {
      if (!currentPost) {
        return currentPost;
      }

      return {
        ...currentPost,
        comments,
        commentCount: comments.reduce(
          (count, comment) => count + 1 + (comment.replies?.length ?? 0),
          0,
        ),
      };
    });
  };

  const loadComments = async (idForPost = postId) => {
    if (!Number.isInteger(idForPost) || idForPost <= 0) {
      return;
    }

    const response = await commentApi.getByPost(idForPost);

    if (response.success && response.data) {
      setCommentsOnPost(response.data);
    }
  };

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

      const commentsResponse = await commentApi.getByPost(postId);
      if (commentsResponse.success && commentsResponse.data) {
        setPost({
          ...response.data,
          comments: commentsResponse.data,
          commentCount: commentsResponse.data.reduce(
            (count, comment) => count + 1 + (comment.replies?.length ?? 0),
            0,
          ),
        });
      }
    } catch {
      setError("Failed to load post");
    } finally {
      setLoading(false);
    }
  };

  const loadTags = async () => {
    try {
      const response = await tagApi.getAll();

      if (response.success && response.data) {
        setAvailableTags(response.data);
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

  const comments = useMemo(
    () => sortComments(post?.comments ?? [], commentSort),
    [post?.comments, commentSort],
  );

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

    if (!isAuthenticated) {
      setError("Sign in to comment.");
      return;
    }

    const trimmedComment = commentText.trim();

    if (trimmedComment.length < 3) {
      setError("Comment must be at least 3 characters.");
      return;
    }

    if (trimmedComment.length > 1000) {
      setError("Comment must be 1000 characters or less.");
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

  const handleAddReply = async (parentId: number, content: string) => {
    if (!post) {
      return;
    }

    if (!isAuthenticated) {
      setError("Sign in to reply.");
      return;
    }

    try {
      setError("");
      const response = await commentApi.add(post.id, content, parentId);

      if (!response.success) {
        setError(response.message ?? "Failed to add reply");
        return;
      }

      await loadComments(post.id);
    } catch {
      setError("Failed to add reply");
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!post) {
      return;
    }

    const confirmed = window.confirm(
      "Komentar će biti soft-delete i reply-jevi ostaju vidljivi. Nastaviti?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      const response = await commentApi.delete(commentId);

      if (!response.success) {
        setError(response.message ?? "Failed to delete comment");
        return;
      }

      await loadComments(post.id);
    } catch {
      setError("Failed to delete comment");
    }
  };

  const handleEditComment = async (commentId: number, content: string) => {
    if (!post) {
      return;
    }

    try {
      setError("");
      const response = await commentApi.updateContent(commentId, content);

      if (!response.success) {
        setError(response.message ?? "Failed to update comment");
        return;
      }

      await loadComments(post.id);
    } catch {
      setError("Failed to update comment");
    }
  };

  const handleToggleProblematic = async (comment: PostCommentDto) => {
    if (!post) {
      return;
    }

    try {
      setError("");
      const response = comment.isProblematic
        ? await commentApi.unmarkProblematic(comment.id)
        : await commentApi.markProblematic(comment.id);

      if (!response.success) {
        setError(response.message ?? "Failed to update comment status");
        return;
      }

      setPost((currentPost) => {
        if (!currentPost) {
          return currentPost;
        }

        return {
          ...currentPost,
          comments: updateCommentTree(
            currentPost.comments ?? [],
            comment.id,
            (currentComment) => ({
              ...currentComment,
              isProblematic: !currentComment.isProblematic,
            }),
          ),
        };
      });

      await loadComments(post.id);
    } catch {
      setError("Failed to update comment status");
    }
  };

  const handleToggleCommentLike = async (comment: PostCommentDto) => {
    if (!post) {
      return;
    }

    if (!isAuthenticated) {
      setError("Sign in to like comments.");
      return;
    }

    try {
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
            currentPost.comments ?? [],
            comment.id,
            (currentComment) => {
              const wasLiked = currentComment.isLiked;

              return {
                ...currentComment,
                isLiked: !wasLiked,
                likeCount: wasLiked
                  ? Math.max(0, currentComment.likeCount - 1)
                  : currentComment.likeCount + 1,
              };
            },
          ),
        };
      });

      await loadComments(post.id);
    } catch {
      setError("Failed to update comment like");
    }
  };

  const handleLikeToggle = async () => {
    if (!post) {
      return;
    }

    if (!isAuthenticated) {
      setError("Sign in to like posts.");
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

    if (!isAuthenticated) {
      setError("Sign in to manage tags.");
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
      await loadTags();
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

    if (!isAuthenticated) {
      setError("Sign in to manage tags.");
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
      await loadTags();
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
                  className="cursor-pointer rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/10"
                >
                  Edit
                </Link>
              )}

              {post.canDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="cursor-pointer rounded-lg bg-red-500/80 px-4 py-2 text-sm text-white hover:bg-red-500"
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
                  className="cursor-pointer rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                  title={
                    post.canEdit
                      ? "Remove tag"
                      : "Only author, moderator or admin can remove tags"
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
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
              <label className="mb-2 block text-sm font-medium text-white/70">
                Add existing global tag
              </label>

              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={selectedTagId}
                  onChange={(event) => setSelectedTagId(event.target.value)}
                  disabled={tagLoading || tagsForSelect.length === 0}
                  className="rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white outline-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">
                    {tagsForSelect.length === 0
                      ? "No available tags"
                      : "Select tag"}
                  </option>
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
                  className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {tagLoading ? "Saving..." : "Add tag"}
                </button>
              </div>

              {availableTags.length === 0 && (
                <p className="mt-2 text-xs text-amber-200/80">
                  Ako i dalje vidiš ovu poruku, pokreni novi DB_Upiti.sql ili
                  napravi tag u Admin &gt; Tags. Repository sada sam dodaje
                  osnovne tagove ako je tabela prazna.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/50">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLikeToggle}
              disabled={likeLoading}
              className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {likeLoading ? "Saving..." : post.isLiked ? "Unlike" : "Like"}
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 transition hover:bg-white/5"
            >
              Sign in to like
            </Link>
          )}

          <span>Likes: {post.likeCount}</span>
          <span>Comments: {post.commentCount}</span>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Comments</h2>
            <p className="mt-1 text-sm text-white/40">
              Root komentar + jedan nivo reply-ja. Dublje od toga nije
              dozvoljeno.
            </p>
          </div>

          <select
            value={commentSort}
            onChange={(event) =>
              setCommentSort(event.target.value as CommentSort)
            }
            className="rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none"
          >
            <option value="newest">Newest</option>
            <option value="popular">Most liked</option>
            <option value="alphabetical">A-Z</option>
            <option value="reverse-alphabetical">Z-A</option>
          </select>
        </div>

        {isAuthenticated ? (
          <div className="mt-4">
            <textarea
              value={commentText}
              maxLength={1000}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="Write a root comment..."
              className="min-h-28 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none placeholder:text-white/30"
            />

            <button
              type="button"
              onClick={handleAddComment}
              disabled={commentText.trim().length < 3}
              className="mt-3 cursor-pointer rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add comment
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
            <p className="text-sm text-white/45">
              Guests can read comments, but must sign in to comment or reply.
            </p>
            <Link
              to="/login"
              className="mt-3 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90"
            >
              Sign in to comment
            </Link>
          </div>
        )}

        <div className="mt-6 space-y-4">
          {comments.length > 0 ? (
            comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                depth={0}
                onReply={handleAddReply}
                onDelete={handleDeleteComment}
                onEdit={handleEditComment}
                onToggleProblematic={handleToggleProblematic}
                onToggleLike={handleToggleCommentLike}
                isAuthenticated={isAuthenticated}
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
