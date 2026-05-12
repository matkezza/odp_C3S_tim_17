import type React from "react";

type ValidatedFieldProps = {
  id: string;
  label: string;
  type?: string;
  value: string;
  error?: string;
  touched?: boolean;
  placeholder?: string;
  multiline?: boolean;
  required?: boolean;
  onChange: React.ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  onBlur: React.FocusEventHandler<HTMLInputElement | HTMLTextAreaElement>;
};

const gradientStyle: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(135deg, #fff 0%, var(--primary-light, #ff7ad9) 45%, var(--secondary, #b86cff) 100%)",
};

export function ValidatedField({
  id,
  label,
  type = "text",
  value,
  error,
  touched,
  placeholder,
  multiline = false,
  required = false,
  onChange,
  onBlur,
}: ValidatedFieldProps) {
  const showError = Boolean(touched && error);
  const isValid = Boolean(touched && value.trim() !== "" && !error);

  const wrapperClass = showError
    ? "bg-red-500/70"
    : isValid
      ? ""
      : "bg-white/10";

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs text-white/40 mb-2 font-medium capitalize"
      >
        {label}
      </label>

      <div
        className={`rounded-xl p-[1px] transition-colors ${wrapperClass}`}
        style={isValid ? gradientStyle : undefined}
      >
        {multiline ? (
          <textarea
            id={id}
            value={value}
            required={required}
            placeholder={placeholder}
            onChange={onChange as React.ChangeEventHandler<HTMLTextAreaElement>}
            onBlur={onBlur as React.FocusEventHandler<HTMLTextAreaElement>}
            className="w-full min-h-24 resize-none bg-[#101010] rounded-[11px] px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none"
          />
        ) : (
          <input
            id={id}
            type={type}
            value={value}
            required={required}
            placeholder={placeholder}
            onChange={onChange as React.ChangeEventHandler<HTMLInputElement>}
            onBlur={onBlur as React.FocusEventHandler<HTMLInputElement>}
            className="w-full bg-[#101010] rounded-[11px] px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none"
          />
        )}
      </div>

      <p className="min-h-4 mt-1 text-xs text-red-300">
        {showError ? error : ""}
      </p>
    </div>
  );
}
