import type { AuthResponse, PublicUser } from "../types";
import { request } from "./http";

export interface SignupPayload {
  email: string;
  password: string;
  name: string;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export interface SimpleMessageResponse {
  message: string;
}

export interface ResetTokenCheck {
  valid: boolean;
}

export const authApi = {
  me(): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/me");
  },

  login(payload: LoginPayload): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /** Exchanges the Google ID token from the browser button for a session. */
  google(credential: string): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
  },

  signup(payload: SignupPayload): Promise<AuthResponse> {
    return request<AuthResponse>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  forgotPassword(email: string): Promise<SimpleMessageResponse> {
    return request<SimpleMessageResponse>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  checkResetToken(token: string): Promise<ResetTokenCheck> {
    return request<ResetTokenCheck>(
      `/api/auth/reset-password/${encodeURIComponent(token)}`
    );
  },

  resetPassword(payload: ResetPasswordPayload): Promise<SimpleMessageResponse> {
    return request<SimpleMessageResponse>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<void> {
    return request<void>("/api/auth/logout", { method: "POST" });
  },
};

export { ApiError } from "./http";
export type { PublicUser };
