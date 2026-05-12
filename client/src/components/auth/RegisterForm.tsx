import { useState } from "react";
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
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [fileName, setFileName] = useState("No image selected");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [touched, setTouched] = useState<RegisterTouched>({});
  const set =
    (field: RegisterField) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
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
      "user",
      profileImage,
    );
    setLoading(false);

    console.log(res);
    if (!res.success || !res.data) {
      setError(res.message ?? "Registration failed");
      return;
    }

    login(res.data);
  };

  return (
    <div className="w-full h-dvh overflow-hidden max-w-[min(94vw,1150px)] flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-3 lg:gap-[clamp(2rem,4vw,4rem)] px-3 py-3 sm:px-5 sm:py-5">
      {/* LEVA KOLONA / BRANDING */}
      <div className="w-full lg:w-[45%] shrink-0 flex flex-col justify-center items-center lg:items-start text-center lg:text-left rounded-3xl lg:border lg:border-white/10 lg:bg-white/[0.03] px-3 py-2 lg:p-[clamp(1.5rem,4vw,3.5rem)]">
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

      {/* DESNA KOLONA / FORMA */}
      <div className="w-full lg:w-[55%] flex-1 min-h-0 flex items-center justify-center">
        <div className="w-full max-w-sm max-h-full overflow-y-auto pr-1 custom-scroll">
          <div className="text-center mb-10">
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
                  const file = e.currentTarget.files?.[0] ?? null;
                  const imageError = validateProfileImage(file);

                  setProfileImage(file);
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

              <div
                className={`rounded-xl p-[1px] transition-colors ${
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
                  className="w-full bg-[#101010] rounded-[11px] px-4 py-3 text-white text-sm cursor-pointer flex items-center justify-between gap-4 hover:bg-white/[0.06] transition-colors"
                >
                  <span className="text-white">Choose image</span>
                  <span className="text-white/40 truncate">{fileName}</span>
                </label>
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
              className="mt-2 bg-white hover:bg-white/90 disabled:opacity-50 text-black font-semibold rounded-xl py-3 text-sm transition-colors"
            >
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="text-center text-white/30 text-sm mt-6">
            Already have an account?{" "}
            <a
              href="/login"
              className="text-white/60 hover:text-white transition-colors"
            >
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
