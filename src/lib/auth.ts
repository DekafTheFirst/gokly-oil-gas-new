import { apiFetch } from "./api";

const TOKEN_KEY = "gokly_token";

export const setAuthToken = (token) => {
  window.localStorage.setItem(TOKEN_KEY, token);
};

export const getAuthToken = () => {
  return window.localStorage.getItem(TOKEN_KEY);
};

export const clearAuthToken = () => {
  window.localStorage.removeItem(TOKEN_KEY);
};

export const register = async ({ first_name, middle_name, last_name, email, password }) => {
  return apiFetch("/auth/register", {
    method: "POST",
    body: { first_name, middle_name, last_name, email, password },
  });
};

export const registerPublicTrainee = async (values) => apiFetch("/auth/register", {
  method: "POST",
  body: values,
});

export const verifyEmail = async (token: string) => apiFetch("/auth/verify-email", {
  method: "POST",
  body: { token },
});

export const resendVerificationEmail = async (email: string) => apiFetch("/auth/resend-verification", {
  method: "POST",
  body: { email },
});

export const login = async ({ email, password }) => {
  const payload = await apiFetch("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (payload.token) {
    setAuthToken(payload.token);
  }
  return payload;
};

export const fetchProfile = async () => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Missing auth token.");
  }

  return apiFetch("/auth/profile", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Missing auth token.");
  }

  return apiFetch("/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

export const updateProfile = async ({ first_name, middle_name, last_name, phone, address, city, country }) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Missing auth token.");
  }

  return apiFetch("/auth/profile", {
    method: "PUT",
    body: { first_name, middle_name, last_name, phone, address, city, country },
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

export const fetchAccountInvite = async (token: string): Promise<{ name: string; email: string }> => {
  return apiFetch(`/auth/invite/${encodeURIComponent(token)}`);
};

export const acceptAccountInvite = async (token: string, password: string): Promise<{ message: string }> => {
  return apiFetch(`/auth/invite/${encodeURIComponent(token)}/accept`, {
    method: "POST",
    body: { password },
  });
};

export const requestPasswordReset = async (email: string): Promise<{ message: string }> => {
  return apiFetch("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
};

export const fetchPasswordReset = async (token: string): Promise<{ name: string; email: string }> => {
  return apiFetch(`/auth/reset-password/${encodeURIComponent(token)}`);
};

export const resetPassword = async (token: string, password: string): Promise<{ message: string }> => {
  return apiFetch(`/auth/reset-password/${encodeURIComponent(token)}`, {
    method: "POST",
    body: { password },
  });
};
