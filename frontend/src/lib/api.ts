export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

// Debug: Log the API base URL in development
if (import.meta.env.DEV) {
  console.log("API_BASE_URL:", API_BASE_URL);
  console.log("VITE_API_BASE_URL:", import.meta.env.VITE_API_BASE_URL);
}

type RequestOptions = RequestInit & {
  token?: string | null;
};

function buildHeaders(options: RequestOptions): HeadersInit {
  const headers = new Headers(options.headers ?? {});
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  const hasBody = options.body !== undefined && options.body !== null;
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  if (hasBody && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return headers;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = buildHeaders(options);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof payload === "string" ? payload : payload?.detail ?? payload?.message ?? "Request failed";
    throw new Error(message);
  }

  return payload as T;
}
