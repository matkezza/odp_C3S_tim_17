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

  const toggleTag = (tagName: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagName)
        ? prev.filter((tag) => tag !== tagName)
        : [...prev, tagName],
    );
  };

  const addCustomTag = () => {
    const normalized = customTag.trim().toLowerCase();

    if (!normalized) {
      return;
    }

    if (!selectedTags.includes(normalized)) {
      setSelectedTags((prev) => [...prev, normalized]);
    }

    setCustomTag("");
  };

  const removeSelectedTag = (tagName: string) => {
    setSelectedTags((prev) => prev.filter((tag) => tag !== tagName));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!title.trim()) {
      setMessage("Title is required.");
      return;
    }

    if (!content.trim()) {
      setMessage("Content is required.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "create") {
        if (!communityId) {
          setMessage("Community is required.");
          return;
        }

        await onSubmit({
          communityId,
          title: title.trim(),
          content: content.trim(),
          mediaUrl: mediaUrl.trim(),
          tags: selectedTags,
        });
      } else {
        await onSubmit({
          title: title.trim(),
          content: content.trim(),
          mediaUrl: mediaUrl.trim(),
          tags: selectedTags,
        });
      }
    } catch {
      setMessage("Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-5"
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
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Post title"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">
          Markdown content
        </label>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="Write your post using markdown..."
          className="min-h-40 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Media URL</label>
        <input
          value={mediaUrl}
          onChange={(event) => setMediaUrl(event.target.value)}
          placeholder="https://example.com/image.png"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm text-white/60">Tags</label>

        {availableTags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {availableTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.name)}
                className={`rounded-full border px-3 py-1 text-xs cursor-pointer ${
                  selectedTags.includes(tag.name)
                    ? "border-white bg-white text-black"
                    : "border-white/10 text-white/50 hover:bg-white/5"
                }`}
              >
                {tag.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            value={customTag}
            onChange={(event) => setCustomTag(event.target.value)}
            placeholder="Add custom tag"
            className="flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          />

          <button
            type="button"
            onClick={addCustomTag}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5 cursor-pointer"
          >
            Add
          </button>
        </div>

        {selectedTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => removeSelectedTag(tag)}
                className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/70 hover:bg-red-500/20 cursor-pointer"
              >
                {tag} ×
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
        className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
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
