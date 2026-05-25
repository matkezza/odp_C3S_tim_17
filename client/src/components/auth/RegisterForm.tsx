import { useEffect, useState } from "react";
import type { ChangeEvent, FocusEvent, FormEvent } from "react";
import { useAuth } from "../../hooks/auth/useAuthHook";
import type { IAuthAPIService } from "../../api_services/auth/IAuthAPIService";
import {
  type RegisterErrors,
  type RegisterField,
  type RegisterTouched,
  validateField,
  validateProfileImage,
  validateRegisterForm,
  hasErrors,
} from "./register/validation";

import { ValidatedField } from "./register/ValidatedField";

export function RegisterForm({ authApi }: { authApi: IAuthAPIService }) {
  const { login } = useAuth();
  const [form, setForm] = useState({
    username: "",
    full_name: "",
    email: "",
    password: "",
    biography: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [profileImage, setProfileImage] = useState<File | undefined>(undefined);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState("");
  const [fileName, setFileName] = useState("No image selected");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [touched, setTouched] = useState<RegisterTouched>({});

  useEffect(() => {
    return () => {
      if (profilePreviewUrl) {
        URL.revokeObjectURL(profilePreviewUrl);
      }
    };
  }, [profilePreviewUrl]);

  const set =
    (field: RegisterField) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const rawValue = e.currentTarget.value;

      const value =
        field === "full_name" ? rawValue.replace(/ {2,}/g, " ") : rawValue;

      setForm((prev) => ({
        ...prev,
        [field]: value,
      }));

      setTouched((prev) => ({
        ...prev,
        [field]: true,
      }));

      setErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value),
      }));
    };

  const blur =
    (field: RegisterField) =>
    (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = e.currentTarget.value;

      setTouched((prev) => ({
        ...prev,
        [field]: true,
      }));

      setErrors((prev) => ({
        ...prev,
        [field]: validateField(field, value),
      }));
    };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const nextErrors = validateRegisterForm(form, profileImage);

    setTouched({
      username: true,
      full_name: true,
      email: true,
      password: true,
      biography: true,
      profileImage: true,
    });

    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      return;
    }

    setLoading(true);

    const res = await authApi.register(
      form.username,
      form.full_name,
      form.email,
      form.password,
      form.biography,
      profileImage,
    );

    setLoading(false);

    if (!res.success || !res.data) {
      setError(res.message ?? "Registration failed");
      return;
    }

    login(res.data);
  };

  return (
    <div className="w-full max-w-[min(96vw,1180px)] flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-4 lg:gap-[clamp(2rem,4vw,4rem)] px-3 py-6 sm:px-6 sm:py-8">
      <div className="w-full lg:w-[45%] shrink-0 flex flex-col justify-center items-center lg:items-start text-center lg:text-left rounded-3xl border border-white/10 bg-white/[0.035] px-5 py-6 shadow-2xl shadow-black/20 lg:p-[clamp(1.5rem,4vw,3.5rem)]">
        <div className="w-11 h-11 sm:w-12 sm:h-12 lg:w-[clamp(4rem,6vw,5.5rem)] lg:h-[clamp(4rem,6vw,5.5rem)] rounded-2xl lg:rounded-3xl bg-white/8 border border-white/12 flex items-center justify-center mb-2 lg:mb-8">
          <span className="text-white/70 text-xl lg:text-[clamp(1.8rem,3vw,2.8rem)]">
            ◈
          </span>
        </div>

        <h1 className="text-white font-bold leading-none tracking-tight text-[clamp(1.7rem,8vw,2.4rem)] lg:text-[clamp(3.2rem,6vw,5.4rem)]">
          Join{" "}
          <span
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(135deg, #fff 0%, var(--primary-light, #ff7ad9) 45%, var(--secondary, #b86cff) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            PulseNet
          </span>
        </h1>

        <p className="hidden lg:block text-white/40 mt-8 text-[clamp(1rem,1.35vw,1.2rem)] leading-relaxed max-w-md">
          Create your account and connect with communities, posts, comments and
          people who share your interests.
        </p>

        <div className="hidden lg:flex mt-10 flex-col gap-4 text-white/35 text-sm">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-white/40" />
            <span>Follow users and communities</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-white/40" />
            <span>Share posts and comments</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-white/40" />
            <span>Build your profile</span>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-[55%] flex-1 min-h-0 flex items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-black/20 p-5 shadow-2xl shadow-black/20 backdrop-blur-xl sm:p-7">
          <div className="text-center mb-7">
            <h1 className="text-[clamp(1.25rem,2vw,1.7rem)] font-semibold text-white">
              Create account
            </h1>
            <p className="text-sm text-white/35 mt-1">
              Register to get started
            </p>
          </div>

          {error && (
            <div className="mb-5 bg-red-500/10 border border-red-500/20 text-red-300 text-sm px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            {(["username", "full_name", "email", "password"] as const).map(
              (field) => (
                <ValidatedField
                  key={field}
                  id={field}
                  label={field === "full_name" ? "Full name" : field}
                  type={
                    field === "password"
                      ? "password"
                      : field === "email"
                        ? "email"
                        : "text"
                  }
                  value={form[field]}
                  error={errors[field]}
                  touched={touched[field]}
                  onChange={set(field)}
                  onBlur={blur(field)}
                  required
                  placeholder={
                    field === "username"
                      ? "username"
                      : field === "full_name"
                        ? "John Jones"
                        : field === "email"
                          ? "email@gmail.com"
                          : "Min 8 chars, 1 uppercase, 1 number, 1 special"
                  }
                />
              ),
            )}

            <ValidatedField
              id="biography"
              label="Biography"
              value={form.biography}
              error={errors.biography}
              touched={touched.biography}
              onChange={set("biography")}
              onBlur={blur("biography")}
              multiline
              placeholder="Tell us something about yourself"
            />

            <div>
              <label className="block text-xs text-white/40 mb-2 font-medium capitalize">
                Profile image
              </label>

              <input
                id="fileupload"
                name="profileImage"
                type="file"
                accept=".jpeg,.jpg,.png,.gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0] ?? undefined;
                  const imageError = validateProfileImage(file);
                  const nextPreviewUrl = file ? URL.createObjectURL(file) : "";

                  setProfileImage(file);
                  setProfilePreviewUrl(nextPreviewUrl);
                  setFileName(file ? file.name : "No image selected");

                  setTouched((prev) => ({
                    ...prev,
                    profileImage: true,
                  }));

                  setErrors((prev) => ({
                    ...prev,
                    profileImage: imageError,
                  }));
                }}
              />

              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/10">
                  {profilePreviewUrl ? (
                    <img
                      src={profilePreviewUrl}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-lg text-white/55">◈</span>
                  )}
                </div>

                <div
                  className={`flex-1 rounded-xl p-[1px] transition-colors ${
                    touched.profileImage && errors.profileImage
                      ? "bg-red-500/70"
                      : touched.profileImage &&
                          profileImage &&
                          !errors.profileImage
                        ? ""
                        : "bg-white/10"
                  }`}
                  style={
                    touched.profileImage && profileImage && !errors.profileImage
                      ? {
                          backgroundImage:
                            "linear-gradient(135deg, #fff 0%, var(--primary-light, #ff7ad9) 45%, var(--secondary, #b86cff) 100%)",
                        }
                      : undefined
                  }
                >
                  <label
                    htmlFor="fileupload"
                    className="flex w-full cursor-pointer flex-col gap-1 rounded-[11px] bg-[#101010] px-4 py-3 text-sm text-white transition-colors hover:bg-white/[0.06] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <span className="font-medium text-white">Choose image</span>
                    <span className="truncate text-white/40">{fileName}</span>
                  </label>
                </div>
              </div>

              <p className="min-h-4 mt-1 text-xs text-red-300">
                {touched.profileImage && errors.profileImage
                  ? errors.profileImage
                  : ""}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 cursor-pointer rounded-xl bg-white py-3 text-sm font-semibold text-black shadow-lg shadow-white/10 transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="text-center text-white/30 text-sm mt-6">
            Already have an account?{" "}
            <a
              href="/login"
              className="cursor-pointer text-white/60 transition-colors hover:text-white"
            >
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}