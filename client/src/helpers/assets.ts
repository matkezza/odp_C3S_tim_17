const API_URL = import.meta.env.VITE_API_URL ?? "";
const SERVER_URL = API_URL.replace(/\/api\/v1\/?$/, "");

export function getAssetUrl(pathOrUrl: string | undefined): string {
  if (!pathOrUrl) {
    return "";
  }

  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }

  return `${SERVER_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
