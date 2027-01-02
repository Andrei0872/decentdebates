import { act, screen, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApiError, createNetworkError } from "@/test-utils/api-error";
import {
  buildUser,
  renderApp,
  storeUserInBrowser,
} from "@/test-utils/render-app";
import { api } from "@/utils/api";
import DebateReview from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));
const socketListeners = vi.hoisted(
  () => new Map<string, (payload: unknown) => void>(),
);

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "7" }),
}));
vi.mock("@/env", () => ({ env: {} }));
vi.mock("@/utils/api", () => ({ api: { get: vi.fn() } }));
vi.mock("socket.io-client", () => ({
  io: () => ({
    on: (event: string, listener: (payload: unknown) => void) =>
      socketListeners.set(event, listener),
    connect: () => {},
    disconnect: () => {},
  }),
}));
vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const debate = { id: 3, ticketId: 7, title: "Cats or dogs", tags: [] };

const respondWith = (responses: Record<string, () => Promise<unknown>>) =>
  vi
    .mocked(api.get)
    .mockImplementation(
      (url) => responses[url]?.() ?? Promise.reject(createApiError(404)),
    );

beforeEach(() => {
  vi.resetAllMocks();
  socketListeners.clear();
  localStorage.clear();
});

describe("Debate review page", () => {
  it("shows the debate to a logged-in user after a refresh", async () => {
    respondWith({
      "/review/user/debate/7": () => Promise.resolve({ data: { debate } }),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<DebateReview />);

    expect(
      await screen.findByRole("heading", { name: "Cats or dogs" }),
    ).toBeVisible();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("redirects a guest without requesting anything", async () => {
    renderApp(<DebateReview />);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(api.get).not.toHaveBeenCalled();
  });

  it("says when the comments could not be loaded", async () => {
    respondWith({
      "/review/user/debate/7": () => Promise.resolve({ data: { debate } }),
      "/comment/7": () => Promise.reject(createApiError(500)),
    });
    storeUserInBrowser(buildUser());

    renderApp(<DebateReview />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The comments could not be loaded. Refresh the page to try again.",
    );
  });

  it.each([
    ["the network fails", createNetworkError()],
    ["the server fails", createApiError(500)],
    ["access is denied", createApiError(403)],
  ])("keeps the user logged in when %s", async (_case, error) => {
    respondWith({
      "/review/user/debate/7": () => Promise.reject(error),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<DebateReview />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The debate could not be loaded. Refresh the page to try again.",
    );
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("logs the user out when the session has expired", async () => {
    respondWith({
      "/review/user/debate/7": () => Promise.reject(createApiError(401)),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<DebateReview />);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });

  it("leaves the page only when the server closes the connection", async () => {
    respondWith({
      "/review/user/debate/7": () => Promise.resolve({ data: { debate } }),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());
    renderApp(<DebateReview />);
    await screen.findByRole("heading", { name: "Cats or dogs" });

    act(() => socketListeners.get("disconnect")?.("transport close"));
    expect(router.push).not.toHaveBeenCalled();

    act(() => socketListeners.get("disconnect")?.("io server disconnect"));
    expect(router.push).toHaveBeenCalledWith("/");
  });
});
