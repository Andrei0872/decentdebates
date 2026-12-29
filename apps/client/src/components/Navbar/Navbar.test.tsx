import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createNetworkError } from "@/test-utils/api-error";
import {
  buildUser,
  renderApp,
  storeUserInBrowser,
} from "@/test-utils/render-app";
import { api } from "@/utils/api";
import Navbar from "./Navbar";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/debates",
}));
vi.mock("@/utils/api", () => ({ api: { post: vi.fn() } }));
vi.mock("../Notification/NotificationWidget", () => ({ default: () => null }));

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

describe("Navbar", () => {
  it("ends the session on the server before logging out", async () => {
    const response = Promise.withResolvers<unknown>();
    vi.mocked(api.post).mockReturnValueOnce(response.promise);
    storeUserInBrowser(buildUser());
    const { unmount } = renderApp(<Navbar />);

    await userEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(api.post).toHaveBeenCalledWith("/auth/logout");
    expect(screen.getByRole("button", { name: "Log out" })).toBeDisabled();
    expect(router.push).not.toHaveBeenCalled();

    response.resolve({ status: 204 });

    expect(await screen.findByRole("button", { name: "Log in" })).toBeEnabled();
    expect(router.push).toHaveBeenCalledWith("/");

    unmount();
    renderApp(<Navbar />);
    expect(screen.getByRole("button", { name: "Log in" })).toBeVisible();
  });

  it("keeps the user logged in when logging out fails", async () => {
    vi.mocked(api.post).mockRejectedValueOnce(createNetworkError());
    storeUserInBrowser(buildUser());
    renderApp(<Navbar />);

    await userEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not log you out. Please try again.",
    );
    expect(screen.getByRole("button", { name: "Log out" })).toBeEnabled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("only navigates when a guest clicks log in", async () => {
    renderApp(<Navbar />);

    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(api.post).not.toHaveBeenCalled();
  });

  it.each(["{not json", "null", '{"id":1}'])(
    "treats the corrupt stored user %s as a guest",
    (stored) => {
      localStorage.setItem("@@user", stored);

      renderApp(<Navbar />);

      expect(screen.getByRole("button", { name: "Log in" })).toBeVisible();
    },
  );
});
