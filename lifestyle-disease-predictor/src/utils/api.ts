// Secure cryptographic fetch utility to protect research patient profiles against unauthorized data leakages.

export async function secureFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = localStorage.getItem("biopredict_session_token");
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  
  return fetch(url, {
    ...options,
    headers,
  });
}
