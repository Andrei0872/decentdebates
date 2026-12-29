import { UserRoles } from "@decentdebates/shared-types";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApiError, createNetworkError } from "@/test-utils/api-error";
import { buildUser, renderApp } from "@/test-utils/render-app";
import { api } from "@/utils/api";
import Login from "./Login";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/utils/api", () => ({ api: { post: vi.fn() } }));

const submitCredentials = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email or username"), "ana");
  await user.type(screen.getByLabelText("Password"), "some password");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  return user;
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

describe("Login", () => {
  it.each([
    [
      "a wrong password",
      createApiError(401, "Invalid credentials."),
      "Wrong email, username or password.",
    ],
    [
      "too many attempts",
      createApiError(429),
      "Too many attempts. Please wait a minute and try again.",
    ],
    [
      "an unreachable server",
      createNetworkError(),
      "Could not reach the server. Check your connection and try again.",
    ],
    [
      "a server failure",
      createApiError(500, "Internal server error"),
      "Something went wrong. Please try again later.",
    ],
  ])("explains %s", async (_case, error, message) => {
    vi.mocked(api.post).mockRejectedValueOnce(error);
    renderApp(<Login />);

    await submitCredentials();

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("clears the error and blocks a second submit while logging in", async () => {
    const response = Promise.withResolvers<unknown>();
    vi.mocked(api.post)
      .mockRejectedValueOnce(createApiError(401))
      .mockReturnValueOnce(response.promise);
    renderApp(<Login />);
    const user = await submitCredentials();
    await screen.findByRole("alert");
    const submit = screen.getByRole("button", { name: "Log in" });

    await user.click(submit);

    await waitFor(() => expect(submit).toBeDisabled());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    response.resolve({ data: { data: buildUser() } });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/debates"));
  });

  it("requires both fields", async () => {
    renderApp(<Login />);

    await userEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByText("Enter your email or username."),
    ).toBeVisible();
    expect(screen.getByText("Enter your password.")).toBeVisible();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends moderators to their activity board", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { data: buildUser({ role: UserRoles.MODERATOR }) },
    });
    renderApp(<Login />);

    await submitCredentials();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/activity"));
  });
});
