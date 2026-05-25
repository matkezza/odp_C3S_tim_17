import { useEffect, useState } from "react";
import type { PostFormData } from "../../api_services/post/PostAPIService";
import { tagApi, type TagDto } from "../../api_services/tags/TagAPIService";

interface PostFormProps {
  mode: "create" | "edit";
  initialData?: Omit<PostFormData, "communityId">;
  communityId?: number;
  onSubmit: (
    data: PostFormData | Omit<PostFormData, "communityId">,
  ) => Promise<void>;
}

function isValidMediaUrl(value: string): boolean {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return true;
  }

  return (
    trimmedValue.startsWith("http://") ||
    trimmedValue.startsWith("https://") ||
    trimmedValue.startsWith("/uploads/")
  );
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/^#/, "");
}

function isValidTag(tag: string): boolean {
  const normalized = normalizeTag(tag);

  return (
    normalized.length >= 2 &&
    normalized.length <= 50 &&
    /^[a-zA-Z0-9_-]+$/.test(normalized)
  );
}

export function PostForm({
  mode,
  initialData,
  communityId,
  onSubmit,
}: PostFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [content, setContent] = useState(initialData?.content ?? "");
  const [mediaUrl, setMediaUrl] = useState(initialData?.mediaUrl ?? "");
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialData?.tags ?? [],
  );
  const [availableTags, setAvailableTags] = useState<TagDto[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    tagApi.getAll().then((res) => {
      if (res.success) {
        setAvailableTags(res.data ?? []);
      }
    });
  }, []);

  const validateForm = (): string | undefined => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    const cleanMediaUrl = mediaUrl.trim();

    if (mode === "create" && (!communityId || communityId <= 0)) {
      return "Community is required.";
    }

    if (cleanTitle.length < 3 || cleanTitle.length > 200) {
      return "Title must be between 3 and 200 characters.";
    }

    if (cleanContent.length < 1 || cleanContent.length > 2000) {
      return "Content must be between 1 and 2000 characters.";
    }

    if (cleanMediaUrl.length > 500) {
      return "Media URL must be 500 characters or less.";
    }

    if (!isValidMediaUrl(cleanMediaUrl)) {
      return "Media URL must start with http://, https:// or /uploads/.";
    }

    if (selectedTags.length > 10) {
      return "You can select up to 10 tags.";
    }

    const invalidTag = selectedTags.find((tag) => !isValidTag(tag));

    if (invalidTag) {
      return "Tags must be 2-50 characters and can contain letters, numbers, _ or -.";
    }

    return undefined;
  };

  const toggleTag = (tagName: string) => {
    const normalized = normalizeTag(tagName);

    setMessage("");

    setSelectedTags((prev) =>
      prev.includes(normalized)
        ? prev.filter((tag) => tag !== normalized)
        : [...prev, normalized],
    );
  };

  const addCustomTag = () => {
    const normalized = normalizeTag(customTag);

    setMessage("");

    if (!normalized) {
      return;
    }

    if (!isValidTag(normalized)) {
      setMessage(
        "Tags must be 2-50 characters and can contain letters, numbers, _ or -.",
      );
      return;
    }

    if (selectedTags.length >= 10) {
      setMessage("You can select up to 10 tags.");
      return;
    }

    if (!selectedTags.includes(normalized)) {
      setSelectedTags((prev) => [...prev, normalized]);
    }

    setCustomTag("");
  };

  const removeSelectedTag = (tagName: string) => {
    setMessage("");
    setSelectedTags((prev) => prev.filter((tag) => tag !== tagName));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    const validationMessage = validateForm();

    if (validationMessage) {
      setMessage(validationMessage);
      return;
    }

    setLoading(true);

    const cleanTags = Array.from(
      new Set(selectedTags.map((tag) => normalizeTag(tag))),
    );

    try {
      if (mode === "create") {
        await onSubmit({
          communityId: communityId!,
          title: title.trim(),
          content: content.trim(),
          mediaUrl: mediaUrl.trim(),
          tags: cleanTags,
        });
      } else {
        await onSubmit({
          title: title.trim(),
          content: content.trim(),
          mediaUrl: mediaUrl.trim(),
          tags: cleanTags,
        });
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
    >
      <div>
        <h1 className="text-2xl font-semibold text-white">
          {mode === "create" ? "Create post" : "Edit post"}
        </h1>

        <p className="mt-1 text-sm text-white/40">
          Write markdown content, add media URL and choose tags.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Title</label>

        <input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setMessage("");
          }}
          maxLength={200}
          placeholder="Post title"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />

        <p className="mt-1 text-xs text-white/30">
          {title.trim().length}/200 characters. Minimum 3 characters.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">
          Markdown content
        </label>

        <textarea
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setMessage("");
          }}
          maxLength={2000}
          placeholder="Write your post using markdown..."
          className="min-h-40 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />

        <p className="mt-1 text-xs text-white/30">
          {content.trim().length}/2000 characters.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Media URL</label>

        <input
          value={mediaUrl}
          onChange={(event) => {
            setMediaUrl(event.target.value);
            setMessage("");
          }}
          maxLength={500}
          placeholder="https://example.com/image.png or /uploads/image.png"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />

        <p className="mt-1 text-xs text-white/30">
          Optional. Allowed: http://, https:// or /uploads/.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm text-white/60">Tags</label>

        {availableTags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {availableTags.map((tag) => {
              const normalized = normalizeTag(tag.name);

              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(normalized)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${
                    selectedTags.includes(normalized)
                      ? "border-white bg-white text-black"
                      : "border-white/10 text-white/50 hover:bg-white/5"
                  }`}
                >
                  #{normalized}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex gap-2">
          <input
            value={customTag}
            onChange={(event) => {
              setCustomTag(event.target.value);
              setMessage("");
            }}
            maxLength={50}
            placeholder="Add custom tag"
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          />

          <button
            type="button"
            onClick={addCustomTag}
            className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
          >
            Add
          </button>
        </div>

        <p className="mt-1 text-xs text-white/30">
          Up to 10 tags. Each tag must be 2-50 characters.
        </p>

        {selectedTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => removeSelectedTag(tag)}
                className="cursor-pointer rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 hover:bg-red-500/20"
              >
                #{tag} ×
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <h2 className="text-sm font-medium text-white">Markdown preview</h2>

        <div className="mt-3 space-y-2 text-sm text-white/60">
          {content ? (
            content.split("\n").map((line, index) => {
              if (line.startsWith("# ")) {
                return (
                  <h1 key={index} className="text-xl font-bold text-white">
                    {line.replace("# ", "")}
                  </h1>
                );
              }

              if (line.startsWith("## ")) {
                return (
                  <h2 key={index} className="text-lg font-semibold text-white">
                    {line.replace("## ", "")}
                  </h2>
                );
              }

              return <p key={index}>{line || "\u00A0"}</p>;
            })
          ) : (
            <p className="text-white/30">Preview will appear here.</p>
          )}
        </div>
      </div>

      {message && <p className="text-sm text-red-300">{message}</p>}

      <button
        type="submit"
        disabled={loading}
        className="cursor-pointer rounded-xl bg-white px-4 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading
          ? "Saving..."
          : mode === "create"
            ? "Create post"
            : "Save changes"}
      </button>
    </form>
  );
}
