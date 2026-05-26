import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Empty,
  ErrorBox,
  PageHeader,
  Spinner,
  SuccessBox,
  Table,
  TableHead,
} from "../../components/ui/UI";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityDto } from "../../models/community/CommunityTypes";
import { getAssetUrl } from "../../helpers/assets";

export default function AdminCommunitiesPage() {
  const [communities, setCommunities] = useState<CommunityDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingCommunityId, setDeletingCommunityId] = useState<number | undefined>(
    undefined,
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCommunities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await communityApi.getAllForAdmin();

      if (!response.success) {
        setError(response.message ?? "Failed to load communities");
        return;
      }

      setCommunities(response.data ?? []);
    } catch {
      setError("Failed to load communities");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCommunities();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [loadCommunities]);

  const handleDeleteCommunity = async (community: CommunityDto) => {
    const confirmed = window.confirm(
      `Delete community "${community.name}"? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    const previousCommunities = communities;

    try {
      setDeletingCommunityId(community.id);
      setError("");
      setSuccess("");

      setCommunities((currentCommunities) =>
        currentCommunities.filter((item) => item.id !== community.id),
      );

      const response = await communityApi.delete(community.id);

      if (!response.success) {
        setCommunities(previousCommunities);
        setError(response.message ?? "Failed to delete community");
        return;
      }

      setSuccess("Community deleted successfully");
    } catch {
      setCommunities(previousCommunities);
      setError("Failed to delete community");
    } finally {
      setDeletingCommunityId(undefined);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="All communities"
        action={
          <button
            type="button"
            onClick={loadCommunities}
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

      {loading ? (
        <div className="flex items-center gap-3 text-sm text-white/40">
          <Spinner /> Loading communities...
        </div>
      ) : communities.length === 0 ? (
        <Empty message="No communities found" />
      ) : (
        <Table>
          <TableHead
            columns={[
              "ID",
              "Name",
              "Type",
              "Description",
              "Created",
              "Actions",
            ]}
          />

          <tbody>
            {communities.map((community) => {
              const isDeleting = deletingCommunityId === community.id;
              const avatarUrl = getAssetUrl(community.avatarPicture);

              return (
                <tr
                  key={community.id}
                  className="border-t border-white/4 transition-colors hover:bg-white/2"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-white/30">
                    {community.id}
                  </td>

                  <td className="px-5 py-3.5 text-sm text-white/80">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/5">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={community.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-semibold text-white/40">
                            {community.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <span className="font-medium text-white/80">
                        {community.name}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-3.5">
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/50">
                      {community.type}
                    </span>
                  </td>

                  <td className="max-w-md px-5 py-3.5 text-sm text-white/40">
                    <span className="line-clamp-2">
                      {community.description || "No description."}
                    </span>
                  </td>

                  <td className="px-5 py-3.5 text-xs text-white/30">
                    {new Date(community.createdAt).toLocaleString()}
                  </td>

                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/communities/${community.id}`}
                        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:bg-white/5"
                      >
                        View
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDeleteCommunity(community)}
                        disabled={isDeleting}
                        className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDeleting ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
 