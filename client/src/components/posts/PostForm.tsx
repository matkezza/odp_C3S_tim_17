import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, ClipboardEvent, FormEvent } from "react";
import type { PostFormData } from "../../api_services/post/PostAPIService";
import { tagApi, type TagDto } from "../../api_services/tags/TagAPIService";
import { resolveAssetUrl } from "../../helpers/assets";

interface PostFormProps {
  mode: "create" | "edit";
  initialData?: Omit<PostFormData, "communityId">;
  communityId?: number;
  onSubmit: (
    data: PostFormData | Omit<PostFormData, "communityId">,
  ) => Promise<void>;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/gif"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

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

const TAG_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{N}_-]{2,50}$/u;

function isValidTag(tag: string): boolean {
  const normalized = normalizeTag(tag);

  return TAG_NAME_PATTERN.test(normalized);
}

function getImageFromFiles(files: FileList): File | undefined {
  return Array.from(files).find((file) => file.type.startsWith("image/"));
}

function isAllowedImageFile(file: File): boolean {
  return ALLOWED_IMAGE_TYPES.includes(file.type) && file.size <= MAX_IMAGE_SIZE_BYTES;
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
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [imageName, setImageName] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialData?.tags ?? [],
  );
  const [availableTags, setAvailableTags] = useState<TagDto[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const availableTagNameSet = useMemo(() => {
    return new Set(availableTags.map((tag) => normalizeTag(tag.name)));
  }, [availableTags]);

  const previewImageUrl = imagePreviewUrl || resolveAssetUrl(mediaUrl);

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

    if (cleanContent.length < 10 || cleanContent.length > 10000) {
      return "Content must be between 10 and 10000 characters.";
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

    if (imageFile && !isAllowedImageFile(imageFile)) {
      return "Image must be jpeg, jpg, png or gif and up to 5 MB.";
    }

    const invalidTag = selectedTags.find((tag) => !isValidTag(tag));

    if (invalidTag) {
      return "Tags must be 2-50 characters, contain at least one letter, and use only letters, numbers, _ or -.";
    }

    const tagOutsideGlobalList = selectedTags.find(
      (tag) => !availableTagNameSet.has(normalizeTag(tag)),
    );

    if (tagOutsideGlobalList) {
      return "Only global tags created by admins can be selected.";
    }

    return undefined;
  };

  const selectImageFile = (file: File) => {
    setMessage("");

    if (!isAllowedImageFile(file)) {
      setMessage("Image must be jpeg, jpg, png or gif and up to 5 MB.");
      return;
    }

    const reader = new FileReader();

    reader.addEventListener("load", () => {
      const result = reader.result;

      if (typeof result === "string") {
        setImagePreviewUrl(result);
      }
    });

    reader.readAsDataURL(file);
    setImageFile(file);
    setImageName(file.name);
  };

  const handleImageInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.currentTarget.files;
    const selectedFile = files ? getImageFromFiles(files) : undefined;

    if (selectedFile) {
      selectImageFile(selectedFile);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLFormElement>) => {
    const pastedImage = getImageFromFiles(event.clipboardData.files);

    if (pastedImage) {
      event.preventDefault();
      selectImageFile(pastedImage);
    }
  };

  const clearSelectedImage = () => {
    setImageFile(undefined);
    setImagePreviewUrl("");
    setImageName("");
    setMessage("");
  };

  const toggleTag = (tagName: string) => {
    const normalized = normalizeTag(tagName);

    setMessage("");

    setSelectedTags((prev) => {
      if (prev.includes(normalized)) {
        return prev.filter((tag) => tag !== normalized);
      }

      if (prev.length >= 10) {
        setMessage("You can select up to 10 tags.");
        return prev;
      }

      return [...prev, normalized];
    });
  };

  const removeSelectedTag = (tagName: string) => {
    setMessage("");
    setSelectedTags((prev) => prev.filter((tag) => tag !== tagName));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    const validationMessage = validateForm();

    if (validationMessage) {
      setMessage(validationMessage);
      return;
    }

    const cleanTags = Array.from(
      new Set(selectedTags.map((tag) => normalizeTag(tag))),
    );

    const baseData = {
      title: title.trim(),
      content: content.trim(),
      mediaUrl: mediaUrl.trim(),
      tags: cleanTags,
      imageFile,
    };

    setLoading(true);

    try {
      if (mode === "create") {
        const createCommunityId = communityId;

        if (!createCommunityId || createCommunityId <= 0) {
          setMessage("Community is required.");
          return;
        }

        await onSubmit({
          communityId: createCommunityId,
          ...baseData,
        });
      } else {
        await onSubmit(baseData);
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
      onPaste={handlePaste}
      className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6"
    >
      <div>
        <h1 className="text-2xl font-semibold text-white">
          {mode === "create" ? "Create post" : "Edit post"}
        </h1>

        <p className="mt-1 text-sm text-white/40">
          Write markdown content, add an image by file, paste or URL, and choose tags.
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
          maxLength={10000}
          placeholder="Write your post using markdown..."
          className="min-h-40 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        />

        <p className="mt-1 text-xs text-white/30">
          {content.trim().length}/10000 characters. Minimum 10 characters.
        </p>
      </div>

      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
        <label className="mb-2 block text-sm text-white/60">Post image</label>

        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-sm text-white transition-colors hover:bg-white/15">
            Choose image
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif"
              onChange={handleImageInputChange}
              className="hidden"
            />
          </label>

          {imageName && (
            <button
              type="button"
              onClick={clearSelectedImage}
              className="cursor-pointer rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white/60 transition-colors hover:text-white"
            >
              Remove selected image
            </button>
          )}
        </div>

        <p className="mt-2 text-xs text-white/30">
          Optional. You can choose an image file or paste an image directly into this form.
          Allowed: jpeg, jpg, png or gif up to 5 MB.
        </p>

        {imageName && (
          <p className="mt-2 text-xs text-white/45">Selected: {imageName}</p>
        )}

        {previewImageUrl && (
          <img
            src={previewImageUrl}
            alt="Post image preview"
            className="mt-4 max-h-72 w-full rounded-2xl object-cover"
          />
        )}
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
          Optional. Allowed: http://, https:// or /uploads/. Uploaded or pasted image has priority.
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

        {availableTags.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/40">
            No global tags are available yet. Admins create tags in the admin panel.
          </p>
        )}

        <p className="mt-1 text-xs text-white/30">
          Up to 10 tags. Users can only choose global tags created by admins.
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
