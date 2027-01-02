import { AxiosError, AxiosHeaders } from "axios";

export const createApiError = (status: number, message?: string | string[]) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("Request failed", undefined, config, undefined, {
    status,
    statusText: "",
    headers: {},
    config,
    data: { statusCode: status, message },
  });
};

export const createNetworkError = () =>
  new AxiosError("Network Error", AxiosError.ERR_NETWORK);
