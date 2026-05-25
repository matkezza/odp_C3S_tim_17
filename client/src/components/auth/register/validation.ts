export type RegisterFormState = {
  username: string;
  full_name: string;
  email: string;
  password: string;
  biography: string;
};

export type RegisterField = keyof RegisterFormState;

export type RegisterErrors = Partial<
  Record<RegisterField | "profileImage", string>
>;

export type RegisterTouched = Partial<
  Record<RegisterField | "profileImage", boolean>
>;

export function validateUsername(value: string): string {
  const username = value.trim();

  if (username.length === 0) return "Username is required.";

  if (username.startsWith(".") || username.endsWith(".")) {
    return "Username cannot start or end with a dot.";
  }

  if (username.includes(" ")) {
    return "Username must not contain spaces.";
  }

  if (username.length > 20) {
    return "Username cannot contain more than 20 characters.";
  }

  if (!/^[A-Za-z0-9._%+-]+$/.test(username)) {
    return "Username can contain only letters, numbers, dots, underscores, percent signs, plus signs and hyphens.";
  }

  return "";
}

export function validateFullName(value: string): string {
  const fullName = value.replace(/ {2,}/g, " ").trim();

  if (fullName.length === 0) return "Full name is required.";

  const parts = fullName.split(" ").filter(Boolean);

  if (parts.length < 2) {
    return "Please enter both first name and last name.";
  }

  const [firstName, lastName] = parts;
  const nameRegex = /^[\p{L} '-]+$/u;

  if (firstName.length < 2) {
    return "First name must contain at least 2 characters.";
  }

  if (firstName.length > 30) {
    return "First name cannot contain more than 30 characters.";
  }

  if (lastName.length < 2) {
    return "Last name must contain at least 2 characters.";
  }

  if (lastName.length > 30) {
    return "Last name cannot contain more than 30 characters.";
  }

  if (!/^\p{Lu}/u.test(firstName) || !/^\p{Lu}/u.test(lastName)) {
    return "Name and surname must begin with a capital letter.";
  }

  if (!nameRegex.test(firstName)) {
    return "First name must not contain special characters.";
  }

  if (!nameRegex.test(lastName)) {
    return "Last name must not contain special characters.";
  }

  return "";
}

export function validateEmail(value: string): string {
  const email = value.trim();

  if (email === "") return "Email is required.";

  if (email.includes(" ")) return "Email must not contain spaces.";

  if (/[A-Z]/.test(email)) return "Email must not contain uppercase letters.";

  const atCount = [...email].filter((c) => c === "@").length;

  if (atCount === 0) return "Email must contain @.";
  if (atCount > 1) return "Email can contain only one @.";

  const [localPart, domainPart] = email.split("@");

  if (!localPart) return "Email must have a part before @.";
  if (!domainPart) return "Email must have a domain.";

  if (!domainPart.includes(".")) return "Email domain must contain a dot.";

  if (email.startsWith(".") || email.endsWith(".")) {
    return "Email cannot start or end with a dot.";
  }

  if (email.includes("..")) {
    return "Email cannot contain consecutive dots.";
  }

  const domainParts = domainPart.split(".");

  if (domainParts.some((part) => part === "")) {
    return "Email domain is not valid.";
  }

  const lastDomainPart = domainParts[domainParts.length - 1];

  if (lastDomainPart.length < 2) {
    return "Top-level domain must contain at least 2 characters.";
  }

  return "";
}

export function validatePassword(value: string): string {
  if (value === "") return "Password is required.";

  if (value.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (!/[A-Z]/.test(value)) {
    return "Password must contain at least 1 uppercase letter.";
  }

  if (!/[a-z]/.test(value)) {
    return "Password must contain at least 1 lowercase letter.";
  }

  if (!/[0-9]/.test(value)) {
    return "Password must contain at least 1 number.";
  }

  if (!/[^a-zA-Z0-9]/.test(value)) {
    return "Password must contain at least 1 special character.";
  }

  return "";
}

export function validateBiography(value: string): string {
  if (value.length > 300) {
    return "Biography cannot contain more than 300 characters.";
  }

  return "";
}

export function validateProfileImage(file: File | undefined): string {
  if (!file) return "";

  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif"];

  if (!allowedTypes.includes(file.type)) {
    return "Profile image must be jpeg, jpg, png or gif.";
  }

  if (file.size > 5 * 1024 * 1024) {
    return "Profile image cannot be larger than 5MB.";
  }

  return "";
}

export function validateField(field: RegisterField, value: string): string {
  switch (field) {
    case "username":
      return validateUsername(value);
    case "full_name":
      return validateFullName(value);
    case "email":
      return validateEmail(value);
    case "password":
      return validatePassword(value);
    case "biography":
      return validateBiography(value);
    default:
      return "";
  }
}

export function validateRegisterForm(
  form: RegisterFormState,
  profileImage: File | undefined,
): RegisterErrors {
  return {
    username: validateUsername(form.username),
    full_name: validateFullName(form.full_name),
    email: validateEmail(form.email),
    password: validatePassword(form.password),
    biography: validateBiography(form.biography),
    profileImage: validateProfileImage(profileImage),
  };
}

export function hasErrors(errors: RegisterErrors): boolean {
  return Object.values(errors).some(Boolean);
}
