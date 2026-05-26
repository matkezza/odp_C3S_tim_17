import { useNavigate } from "react-router-dom";
//import { Layout } from "../../components/layout/Layout";
import { CommunityForm } from "../../components/communities/CommunityForm";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type { CommunityFormData } from "../../api_services/communities/CommunityAPIServices";

export default function CreateCommunityPage() {
  const navigate = useNavigate();

  const handleCreate = async (data: CommunityFormData) => {
    const res = await communityApi.create(data);

    if (!res.success) {
      throw new Error(res.message);
    }

    const createdCommunityId = res.data?.id ?? res.data?.communityId;

    if (createdCommunityId) {
      navigate(`/communities/${createdCommunityId}`);
    } else {
      navigate("/communities");
    }
  };

  return (
    <>
      <CommunityForm mode="create" onSubmit={handleCreate} />
    </>
  );
}
