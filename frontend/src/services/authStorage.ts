import type { AuthUser, TokenData } from "./auth.service";

const authKeys = ["accessToken", "refreshToken", "user"] as const;
const rememberKey = "rememberMe";

export function storeAuthSession(
  user: AuthUser,
  tokens: TokenData,
  rememberMe: boolean,
) {
  const values = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: JSON.stringify(user),
  };

  for (const key of authKeys) {
    sessionStorage.setItem(key, values[key]);
    if (rememberMe) {
      localStorage.setItem(key, values[key]);
    } else {
      localStorage.removeItem(key);
    }
  }

  if (rememberMe) {
    localStorage.setItem(rememberKey, "true");
  } else {
    localStorage.removeItem(rememberKey);
  }
}

export function storeRefreshedTokens(tokens: TokenData) {
  sessionStorage.setItem("accessToken", tokens.accessToken);
  sessionStorage.setItem("refreshToken", tokens.refreshToken);

  if (localStorage.getItem(rememberKey) === "true") {
    localStorage.setItem("accessToken", tokens.accessToken);
    localStorage.setItem("refreshToken", tokens.refreshToken);
  }
}

export function getStoredRefreshToken() {
  return (
    sessionStorage.getItem("refreshToken") ||
    (localStorage.getItem(rememberKey) === "true"
      ? localStorage.getItem("refreshToken")
      : null)
  );
}

export function hydrateRememberedSession() {
  if (localStorage.getItem(rememberKey) !== "true") return;

  const entries = authKeys.map((key) => [key, localStorage.getItem(key)] as const);
  if (entries.some(([, value]) => value === null)) {
    clearAuthStorage();
    return;
  }

  entries.forEach(([key, value]) => {
    if (value !== null) sessionStorage.setItem(key, value);
  });
}

export function clearAuthStorage() {
  for (const key of authKeys) {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  }
  localStorage.removeItem(rememberKey);
}
