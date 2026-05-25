import { useCallback, useEffect, useState } from "react";
import {
  Empty,
  ErrorBox,
  PageHeader,
  Spinner,
  SuccessBox,
  Table,
  TableHead,
} from "../../components/ui/UI";
import { tagApi, type TagDto } from "../../api_services/tags/TagAPIService";

const TAG_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{N}_-]{2,50}$/u;

function validateTagName(name: string): string {
  const normalizedName = name.trim().toLowerCase();

  if (!normalizedName) {
    return "Tag name is required.";
  }

  if (!TAG_NAME_PATTERN.test(normalizedName)) {
    return "Tag must be 2-50 characters, contain at least one letter, and use only letters, numbers, _ or -.";
  }

  return "";
}

export default function AdminTagsPage() {
  const [tags, setTags] = useState<TagDto[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | undefined>(undefined);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTags = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await tagApi.getAll();

      if (!response.success) {
        setError(response.message ?? "Failed to load tags");
        return;
      }

      setTags(response.data ?? []);
    } catch {
      setError("Failed to load tags");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadTags();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadTags]);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedName = name.trim().toLowerCase();

    const validationError = validateTagName(normalizedName);

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await tagApi.create(normalizedName);

      if (!response.success || !response.data) {
        setError(response.message ?? "Failed to create tag");
        return;
      }

      setTags((currentTags) =>
        response.data === undefined
          ? currentTags
          : [...currentTags, response.data].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
      );

      setName("");
      setSuccess("Tag created successfully.");
    } catch {
      setError("Failed to create tag");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tag: TagDto) => {
    const confirmed = window.confirm(`Delete tag "${tag.name}"?`);

    if (!confirmed) {
      return;
    }

    const previousTags = tags;

    try {
      setDeletingId(tag.id);
      setError("");
      setSuccess("");

      setTags((currentTags) =>
        currentTags.filter((currentTag) => currentTag.id !== tag.id),
      );

      const response = await tagApi.delete(tag.id);

      if (!response.success) {
        setTags(previousTags);
        setError(response.message ?? "Failed to delete tag");
        return;
      }

      setSuccess("Tag deleted successfully.");
    } catch {
      setTags(previousTags);
      setError("Failed to delete tag");
    } finally {
      setDeletingId(undefined);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Global tags"
        action={
          <button
            type="button"
            onClick={loadTags}
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
        }
      />

      <div className="mb-5 space-y-3">
        {error && <ErrorBox message={error} />}
        {success && <SuccessBox message={success} />}
      </div>

      <form
        onSubmit={handleCreate}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
      >
        <label className="block text-sm font-medium text-white">
          Add new tag
        </label>

        <p className="mt-1 text-sm text-white/35">Tag name must be unique, contain letters, and use only letters, numbers, _ or -.</p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. typescript"
            className="flex-1 rounded-xl border border-white/10 bg-zinc-950 px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/25"
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add tag"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="flex items-center gap-3 text-sm text-white/40">
          <Spinner /> Loading tags...
        </div>
      ) : tags.length === 0 ? (
        <Empty message="No tags found" />
      ) : (
        <Table>
          <TableHead columns={["ID", "Name", "Actions"]} />

          <tbody>
            {tags.map((tag) => (
              <tr
                key={tag.id}
                className="border-t border-white/4 transition-colors hover:bg-white/2"
              >
                <td className="px-5 py-3.5 font-mono text-xs text-white/30">
                  {tag.id}
                </td>

                <td className="px-5 py-3.5 text-sm text-white/80">
                  #{tag.name}
                </td>

                <td className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleDelete(tag)}
                    disabled={deletingId === tag.id}
                    className="rounded-xl border border-red-500/20 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === tag.id ? "Deleting..." : "Delete"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
