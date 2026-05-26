const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BACKEND_ASSET_BASE = API_URL.replace(/\/api(?:\/v\d+)?$/i, "");

export function resolveAssetUrl(value: string | undefined): string {
  const cleanValue = value?.trim() || "";

  if (!cleanValue) {
    return "";
  }

  if (cleanValue.startsWith("http://") || cleanValue.startsWith("https://")) {
    return cleanValue;
  }

  if (cleanValue.startsWith("/uploads/")) {
    return BACKEND_ASSET_BASE ? `${BACKEND_ASSET_BASE}${cleanValue}` : cleanValue;
  }

  return cleanValue;
}

export function getAssetUrl(value: string | undefined): string {
  return resolveAssetUrl(value);
}