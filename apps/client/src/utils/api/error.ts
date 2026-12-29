import { isAxiosError } from "axios";

const NETWORK_ERROR_MESSAGE =
  "Could not reach the server. Check your connection and try again.";
const UNEXPECTED_ERROR_MESSAGE =
  "Something went wrong. Please try again later.";
const THROTTLED_MESSAGE =
  "Too many attempts. Please wait a minute and try again.";

interface ApiErrorBody {
  message?: string | string[];
}

export const getErrorStatus = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined;

export const getErrorMessage = (error: unknown) => {
  if (!isAxiosError<ApiErrorBody>(error)) {
    return UNEXPECTED_ERROR_MESSAGE;
  }

  if (!error.response) {
    return NETWORK_ERROR_MESSAGE;
  }

  const { status, data } = error.response;

  if (status === 429) {
    return THROTTLED_MESSAGE;
  }

  if (status >= 500 || !data?.message) {
    return UNEXPECTED_ERROR_MESSAGE;
  }

  return Array.isArray(data.message) ? data.message.join(". ") : data.message;
};
