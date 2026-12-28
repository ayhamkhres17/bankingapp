import axios from "axios";

const settings = {
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: { "X-NovaBank": "1" },
};
const api = axios.create(settings);
const auth = axios.create(settings);
let pending: Promise<void> | undefined;
let signedOut = false;

// Serialize rotation across tabs. Another request may already have renewed the cookie.
async function restore() {
  if (signedOut) throw new Error("Signed out");
  try {
    await auth.get("/api/auth/session");
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error;
    await auth.post("/api/auth/refresh");
  }
}

function exclusive(fn: () => Promise<void>) {
  return navigator.locks ? navigator.locks.request("novabank-auth", fn) : fn();
}

api.interceptors.response.use(response => {
  if (["/api/auth/login", "/api/auth/verify"].includes(response.config.url || "")) signedOut = false;
  return response;
}, async error => {
  const config = error.config;
  // Only the authentication middleware emits this code, before a handler has run.
  if (!config || config.retried || signedOut || error.response?.status !== 401 ||
      error.response.data?.code !== "ACCESS_REQUIRED") throw error;
  config.retried = true;
  pending ??= exclusive(restore).finally(() => { pending = undefined; });
  try {
    await pending;
  } catch (failure) {
    if (axios.isAxiosError(failure) && failure.response?.status === 401) {
      signedOut = true;
      window.location.replace("/login");
    }
    throw failure;
  }
  if (signedOut) throw error;
  return api.request(config);
});

export async function logout() {
  signedOut = true;
  try {
    await exclusive(async () => { await auth.post("/api/auth/logout"); });
    window.location.replace("/login");
  } catch {
    signedOut = false;
    throw new Error("Sign out failed. Please retry.");
  }
}

export default api;
