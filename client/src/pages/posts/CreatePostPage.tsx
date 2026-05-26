import { useNavigate, useParams } from "react-router-dom";
import { PostForm } from "../../components/posts/PostForm";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostFormData } from "../../api_services/post/PostAPIService";

export default function CreatePostPage() {
  const { communityId } = useParams();
  const parsedCommunityId = Number(communityId);
  const navigate = useNavigate();

  const handleCreate = async (
    data: PostFormData | Omit<PostFormData, "communityId">,
  ) => {
    const res = await postApi.create(data as PostFormData);

    if (!res.success) {
      throw new Error(res.message || "Failed to create post.");
    }

    if (res.data?.postId) {
      navigate(`/posts/${res.data.postId}`);
      return;
    }

    navigate(`/communities/${parsedCommunityId}`);
  };

  if (Number.isNaN(parsedCommunityId)) {
    return <p className="text-white/40">Invalid community.</p>;
  }

  return (
    <>
      <PostForm
        mode="create"
        communityId={parsedCommunityId}
        onSubmit={handleCreate}
      />
    </>
  );
}
