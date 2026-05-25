import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
//import { Layout } from "../../components/layout/Layout";
import { CommunityForm } from "../../components/communities/CommunityForm";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityFormData } from "../../api_services/communities/CommunityAPIServices";

export default function EditCommunityPage() {
  const { id } = useParams();
  const communityId = Number(id);
  const navigate = useNavigate();

  const [initialData, setInitialData] = useState<CommunityFormData | undefined>(
    undefined,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (Number.isNaN(communityId)) {
      navigate("/communities");
      return;
    }

    communityApi
      .getById(communityId)
      .then((res) => {
        if (!res.success) {
          navigate("/communities");
          return;
        }

        setInitialData({
          name: res.data.community.name,
          description: res.data.community.description ?? "",
          rules: res.data.community.rules ?? "",
          type: res.data.community.type,
          avatarPicture: res.data.community.avatarPicture ?? "",
        });
      })
      .finally(() => setLoading(false));
  }, [communityId, navigate]);

  const handleUpdate = async (data: CommunityFormData) => {
    const res = await communityApi.update(communityId, data);

    if (!res.success) {
      throw new Error(res.message);
    }

    navigate(`/communities/${communityId}`);
  };

  if (loading) {
    return (
      <>
        <p className="text-white/40">Loading community...</p>
      </>
    );
  }

  if (!initialData) {
    return (
      <>
        <p className="text-white/40">Community not found.</p>
      </>
    );
  }

  return (
    <>
      <CommunityForm
        mode="edit"
        initialData={initialData}
        onSubmit={handleUpdate}
      />
    </>
  );
}
