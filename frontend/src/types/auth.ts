export type UserRole = "USER" | "ADMIN";
export type UserStatus = "ACTIVE" | "BLOCKED";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
};

export type LoginData = {
  email: string;
  password: string;
  rememberMe?: boolean;
};

export type RegisterData = {
  name: string;
  email: string;
  password: string;
};
