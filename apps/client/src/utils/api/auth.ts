import { PublicUser } from "@decentdebates/shared-types";
import { api } from ".";
import { getErrorMessage, getErrorStatus } from "./error";

const ROOT_PATH = "/auth";

export interface LoginData {
  emailOrUsername: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
}

export const login = (data: LoginData): Promise<PublicUser> => {
  return api.post(`${ROOT_PATH}/login`, data).then((r) => r.data.data);
};

export const registerUser = (data: RegisterData): Promise<PublicUser> => {
  return api.post(`${ROOT_PATH}/register`, data).then((r) => r.data.data);
};

export const logout = async (): Promise<void> => {
  await api.post(`${ROOT_PATH}/logout`);
};

export const getLoginErrorMessage = (error: unknown) =>
  getErrorStatus(error) === 401
    ? "Wrong email, username or password."
    : getErrorMessage(error);

export const getRegisterErrorMessage = (error: unknown) =>
  getErrorStatus(error) === 409
    ? "The username or email is already taken."
    : getErrorMessage(error);
