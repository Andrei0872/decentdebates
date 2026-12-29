import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import Home from "@/app/page";
import Navbar from "@/components/Navbar/Navbar";
import { createApiError, createNetworkError } from "@/test-utils/api-error";
import { buildUser, renderApp } from "@/test-utils/render-app";
import { api } from "@/utils/api";
import Register from "./Register";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/",
}));

vi.mock("@/utils/api", () => ({ api: { post: vi.fn() } }));

vi.mock("@/components/Notification/NotificationWidget", () => ({
  default: () => null,
}));

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const validData = {
  email: "ana@example.com",
  username: "ana",
  password: "a long password",
};

const submitForm = async (overrides: Partial<typeof validData> = {}) => {
  const user = userEvent.setup();
  const { email, username, password } = { ...validData, ...overrides };
  await user.click(screen.getByLabelText("Email"));
  await user.paste(email);
  await user.click(screen.getByLabelText("Username"));
  await user.paste(username);
  await user.click(screen.getByLabelText("Password"));
  await user.paste(password);
  await user.click(screen.getByRole("button", { name: "Register" }));
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

it("switches between the login and registration forms", async () => {
  const user = userEvent.setup();
  renderApp(<Home />);

  await user.click(screen.getByRole("button", { name: "Register" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Register" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByLabelText("Username")).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Log in" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Email or username")).toBeInTheDocument();
});

it("leaves the new user logged in, also after a refresh", async () => {
  vi.mocked(api.post).mockResolvedValueOnce({ data: { data: buildUser() } });
  const { unmount } = renderApp(
    <>
      <Navbar />
      <Register />
    </>,
  );

  await submitForm();

  expect(await screen.findByRole("button", { name: "Log out" })).toBeVisible();
  expect(router.push).toHaveBeenCalledWith("/debates");

  unmount();
  renderApp(<Navbar />);

  expect(await screen.findByRole("button", { name: "Log out" })).toBeVisible();
});

it.each([
  [
    "a taken username or email",
    createApiError(409, "Conflict"),
    "The username or email is already taken.",
  ],
  [
    "one validation message",
    createApiError(400, "email must be an email"),
    "email must be an email",
  ],
  [
    "several validation messages",
    createApiError(400, ["email must be an email", "username is too long"]),
    "email must be an email. username is too long",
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
])("explains %s", async (_case, error, message) => {
  vi.mocked(api.post).mockRejectedValueOnce(error);
  renderApp(<Register />);

  await submitForm();

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(router.push).not.toHaveBeenCalled();
});

it.each([
  ["a missing email", { email: " " }, "Enter your email."],
  ["a malformed email", { email: "ana" }, "Enter a valid email address."],
  ["a missing username", { username: " " }, "Enter a username."],
  [
    "a username with @",
    { username: "ana@home" },
    "The username can't contain @.",
  ],
  [
    "a long username",
    { username: "a".repeat(81) },
    "The username can have at most 80 characters.",
  ],
  [
    "a short password",
    { password: "a".repeat(11) },
    "The password needs at least 12 characters.",
  ],
  [
    "a password over 72 bytes",
    { password: "é".repeat(37) },
    "The password is too long: use at most 72 bytes.",
  ],
])("rejects %s without a request", async (_case, overrides, message) => {
  renderApp(<Register />);

  await submitForm(overrides);

  expect(await screen.findByRole("alert")).toHaveTextContent(message);
  expect(api.post).not.toHaveBeenCalled();
});

it("accepts a password of exactly 72 bytes", async () => {
  vi.mocked(api.post).mockResolvedValueOnce({ data: { data: buildUser() } });
  renderApp(<Register />);

  await submitForm({ password: "é".repeat(36) });

  await waitFor(() => expect(router.push).toHaveBeenCalledWith("/debates"));
});

it("describes the password rule before submitting", () => {
  renderApp(<Register />);

  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription(
    "At least 12 characters.",
  );
});
