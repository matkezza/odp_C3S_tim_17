import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityDto } from "../../models/community/CommunityTypes";

export default function CommunitiesPage() {
  const [communities, setCommunities] = useState<CommunityDto[]>([]);
  const [loading, setLoading] = useState(true);
<<<<<<< HEAD
  const location = useLocation();

  const deletedCommunityId = (
    location.state as { deletedCommunityId?: number } | null
  )?.deletedCommunityId;

  const loadCommunities = async () => {
    setLoading(true);

    try {
      const res = await communityApi.getAll();

      if (res.success) {
        const filteredCommunities = deletedCommunityId
          ? res.data.filter((community) => community.id !== deletedCommunityId)
          : res.data;

        setCommunities(filteredCommunities);
      }
    } finally {
      setLoading(false);

      if (deletedCommunityId) {
        window.history.replaceState({}, "");
      }
    }
  };

  useEffect(() => {
    loadCommunities();
  }, [location.key, deletedCommunityId]);
=======
  
  useEffect(() => {
    communityApi
      .getMine()
      .then((res) => {
        if (res.success) {
          setCommunities(res.data);
        }
      })
      .finally(() => setLoading(false));
  }, []);
>>>>>>> main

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

          <Link
            to="/communities/create"
            className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
          >
            Create community
          </Link>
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
              className="block rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:bg-white/[0.06] transition"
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
