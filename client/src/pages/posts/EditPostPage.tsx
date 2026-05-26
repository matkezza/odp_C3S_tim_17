import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PostForm } from "../../components/posts/PostForm";
import { postApi } from "../../api_services/post/PostAPIService";
import type { PostFormData } from "../../api_services/post/PostAPIService";

type EditPostFormData = Omit<PostFormData, "communityId">;

export default function EditPostPage() {
  const { id } = useParams();
  const postId = Number(id);
  const navigate = useNavigate();

  const [initialData, setInitialData] = useState<EditPostFormData | undefined>(
    undefined,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (Number.isNaN(postId)) {
      navigate("/dashboard");
      return;
    }

    postApi
      .getById(postId)
      .then((res) => {
        if (!res.success || !res.data) {
          navigate("/dashboard");
          return;
        }

        if (!res.data.canEdit) {
          navigate(`/posts/${postId}`);
          return;
        }

        setInitialData({
          title: res.data.title,
          content: res.data.content,
          mediaUrl: res.data.mediaUrl ?? "",
          tags: res.data.tags.map((tag) => tag.name),
        });
      })
      .finally(() => setLoading(false));
  }, [postId, navigate]);

  const handleUpdate = async (
    data: PostFormData | Omit<PostFormData, "communityId">,
  ) => {
    const editData: EditPostFormData = {
      title: data.title,
      content: data.content,
      mediaUrl: data.mediaUrl,
      tags: data.tags,
      imageFile: data.imageFile,
    };

    const res = await postApi.update(postId, editData);

    if (!res.success) {
      throw new Error(res.message || "Failed to update post.");
    }

    navigate(`/posts/${postId}`);
  };

  if (loading) {
    return <p className="text-white/40">Loading post...</p>;
  }

  if (!initialData) {
    return <p className="text-white/40">Post not found.</p>;
  }

  return (
    <PostForm mode="edit" initialData={initialData} onSubmit={handleUpdate} />
  );
}