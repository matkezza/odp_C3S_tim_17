import { useState } from "react";
import type { CommunityFormData } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityType } from "../../models/community/CommunityTypes";

interface CommunityFormProps {
  mode: "create" | "edit";
  initialData?: CommunityFormData;
  onSubmit: (data: CommunityFormData) => Promise<void>;
}

function isValidAvatarUrl(value: string): boolean {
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

export function CommunityForm({
  mode,
  initialData,
  onSubmit,
}: CommunityFormProps) {
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [rules, setRules] = useState(initialData?.rules ?? "");
  const [avatarPicture, setAvatarPicture] = useState(
    initialData?.avatarPicture ?? "",
  );
  const [type, setType] = useState<CommunityType>(
    initialData?.type ?? "public",
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const validateForm = (): string | undefined => {
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    const cleanRules = rules.trim();
    const cleanAvatarPicture = avatarPicture.trim();

    if (cleanName.length < 3 || cleanName.length > 80) {
      return "Community name must contain between 3 and 80 characters.";
    }

    if (cleanDescription.length > 500) {
      return "Community description must be 500 characters or less.";
    }

    if (cleanRules.length > 1000) {
      return "Community rules must be 1000 characters or less.";
    }

    if (cleanAvatarPicture.length > 500) {
      return "Community avatar picture must be 500 characters or less.";
    }

    if (!isValidAvatarUrl(cleanAvatarPicture)) {
      return "Community avatar picture must be a valid URL or uploaded image path.";
    }

    if (type !== "public" && type !== "private") {
      return "Community visibility must be public or private.";
    }

    return undefined;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationMessage = validateForm();

    if (validationMessage) {
      setMessage(validationMessage);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        rules: rules.trim(),
        type,
        avatarPicture: avatarPicture.trim(),
      });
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
          {mode === "create" ? "Create community" : "Edit community"}
        </h1>

        <p className="mt-1 text-sm text-white/40">
          Add name, description, rules, avatar and visibility.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Name</label>

        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setMessage("");
          }}
          maxLength={80}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community name"
        />

        <p className="mt-1 text-xs text-white/30">
          {name.trim().length}/80 characters. Minimum 3 characters.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Description</label>

        <textarea
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setMessage("");
          }}
          maxLength={500}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community description"
        />

        <p className="mt-1 text-xs text-white/30">
          {description.trim().length}/500 characters.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Rules</label>

        <textarea
          value={rules}
          onChange={(event) => {
            setRules(event.target.value);
            setMessage("");
          }}
          maxLength={1000}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community rules"
        />

        <p className="mt-1 text-xs text-white/30">
          {rules.trim().length}/1000 characters.
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Avatar URL</label>

        <input
          value={avatarPicture}
          onChange={(event) => {
            setAvatarPicture(event.target.value);
            setMessage("");
          }}
          maxLength={500}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="https://example.com/avatar.png or /uploads/image.png"
        />

        <p className="mt-1 text-xs text-white/30">
          Allowed: http://, https:// or /uploads/
        </p>
      </div>

      <div>
        <label className="mb-1 block text-sm text-white/60">Visibility</label>

        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value as CommunityType);
            setMessage("");
          }}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
        >
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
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
            ? "Create community"
            : "Save changes"}
      </button>
    </form>
  );
}
