import { useNavigate } from "react-router-dom";
import { Layout } from "../../components/layout/Layout";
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

    if (res.data?.id) {
      navigate(`/communities/${res.data.id}`);
    } else {
      navigate("/communities");
    }
  };

  return (
    <Layout>
      <CommunityForm mode="create" onSubmit={handleCreate} />
    </Layout>
  );
}