import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityDto } from "../../models/community/CommunityTypes";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function CommunitiesPage() {
  const [communities, setCommunities] = useState<CommunityDto[]>([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const deletedCommunityId = (
    location.state as { deletedCommunityId?: number } | undefined
  )?.deletedCommunityId;

  const loadCommunities = useCallback(async () => {
    setLoading(true);

    try {
      const publicResponse = await communityApi.getAll();

      const mineResponse = isAuthenticated
        ? await communityApi.getMine()
        : { success: true, data: [] as CommunityDto[] };

      const mergedCommunities = new Map<number, CommunityDto>();

      if (publicResponse.success) {
        publicResponse.data.forEach((community) => {
          mergedCommunities.set(community.id, community);
        });
      }

      if (mineResponse.success) {
        mineResponse.data.forEach((community) => {
          mergedCommunities.set(community.id, community);
        });
      }

      const nextCommunities = Array.from(mergedCommunities.values())
        .filter((community) => community.id !== deletedCommunityId)
        .sort((first, second) =>
          first.name.localeCompare(second.name, undefined, {
            sensitivity: "base",
          }),
        );

      setCommunities(nextCommunities);
    } finally {
      setLoading(false);

      if (deletedCommunityId) {
        window.history.replaceState({}, "");
      }
    }
  }, [deletedCommunityId, isAuthenticated]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCommunities();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [location.key, loadCommunities]);

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-white">Communities</h1>
            <p className="text-sm text-white/40">
              Browse public communities and join discussions.
            </p>
          </div>

          {isAuthenticated ? (
            <Link
              to="/communities/create"
              className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
            >
              Create community
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/60 transition hover:bg-white/5"
            >
              Sign in to create
            </Link>
          )}
        </div>

        {loading && <p className="text-white/40">Loading communities...</p>}

        {!loading && communities.length === 0 && (
          <p className="text-white/40">No communities found.</p>
        )}

        <div className="grid gap-4">
          {communities.map((community) => (
            <Link
              key={community.id}
              to={`/communities/${community.id}`}
              className="block rounded-2xl border border-white/10 bg-white/3 p-5 hover:bg-white/6 transition"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium text-white">
                  {community.name}
                </h2>

                <span className="text-xs rounded-full border border-white/10 px-3 py-1 text-white/50">
                  {community.type}
                </span>
              </div>

              <p className="mt-2 text-sm text-white/40">
                {community.description || "No description."}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
