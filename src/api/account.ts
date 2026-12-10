import type { AuthResponse } from "../types";
import { request } from "./http";

export interface ProfileUpdatePayload {
  name?: string;
  /** null removes the picture and brings back the initials. */
  avatarUrl?: string | null;
}

export const accountApi = {
  updateProfile(payload: ProfileUpdatePayload): Promise<AuthResponse> {
    return request<AuthResponse>("/api/account", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
};
