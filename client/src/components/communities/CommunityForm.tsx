import { useState } from "react";
import type { CommunityFormData } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityType } from "../../models/community/CommunityTypes";

interface CommunityFormProps {
  mode: "create" | "edit";
  initialData?: CommunityFormData;
  onSubmit: (data: CommunityFormData) => Promise<void>;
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim()) {
      setMessage("Name is required.");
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
          {mode === "create" ? "Create community" : "Edit community"}
        </h1>
        <p className="mt-1 text-sm text-white/40">
          Add name, description, rules, avatar and visibility.
        </p>
      </div>

      <div>
        <label className="block text-sm text-white/60 mb-1">Name</label>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community name"
        />
      </div>

      <div>
        <label className="block text-sm text-white/60 mb-1">
          Description
        </label>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community description"
        />
      </div>

      <div>
        <label className="block text-sm text-white/60 mb-1">Rules</label>
        <textarea
          value={rules}
          onChange={(event) => setRules(event.target.value)}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="Community rules"
        />
      </div>

      <div>
        <label className="block text-sm text-white/60 mb-1">Avatar URL</label>
        <input
          value={avatarPicture}
          onChange={(event) => setAvatarPicture(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white outline-none focus:border-white/30"
          placeholder="https://example.com/avatar.png"
        />
      </div>

      <div>
        <label className="block text-sm text-white/60 mb-1">Visibility</label>
        <select
          value={type}
          onChange={(event) => setType(event.target.value as CommunityType)}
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
        className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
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