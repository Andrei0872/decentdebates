import { Toast } from "@base-ui/react/toast";

const ERROR_TIMEOUT_MS = 10_000;

export const toastManager = Toast.createToastManager();

export const toast = {
  success(message: string) {
    toastManager.add({ title: message, type: "success" });
  },
  info(message: string) {
    toastManager.add({ title: message, type: "info" });
  },
  error(message: string) {
    toastManager.add({
      title: message,
      type: "error",
      priority: "high",
      timeout: ERROR_TIMEOUT_MS,
    });
  },
};
