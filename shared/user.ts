/** Customers shop; admins can change stock and cancel orders. */
export type UserRole = "customer" | "admin";

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  /**
   * The picture shown beside the name in the header. Either an https image URL
   * or a data URL the browser made from the file the customer picked, and null
   * until they add one.
   */
  avatarUrl: string | null;
}

export interface AuthResponse {
  user: PublicUser;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: string;
  fields?: FieldError[];
}
