import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ArgumentType } from "@/store/slices/debates.slice";
import { createApiError, createNetworkError } from "@/test-utils/api-error";
import { createEditorContent } from "@/test-utils/editor-content";
import {
  buildUser,
  renderApp,
  storeUserInBrowser,
} from "@/test-utils/render-app";
import { api } from "@/utils/api";
import ArgumentReview from "./page";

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

const argument = {
  ticketId: 7,
  debateId: 3,
  debateTitle: "Cats or dogs",
  argumentTitle: "Cats are quiet",
  argumentContent: createEditorContent("They sleep a lot."),
  argumentType: ArgumentType.PRO,
  counterargumentToId: 9,
  counterargumentToTitle: "Dogs are loyal",
};

const respondWith = (responses: Record<string, () => Promise<unknown>>) =>
  vi
    .mocked(api.get)
    .mockImplementation(
      (url) => responses[url]?.() ?? Promise.reject(createApiError(404)),
    );

const reviewResponses = {
  "/review/user/argument/7": () =>
    Promise.resolve({ data: { data: argument } }),
  "/comment/7": () => Promise.resolve({ data: { data: [] } }),
};

beforeEach(() => {
  vi.resetAllMocks();
  socketListeners.clear();
  localStorage.clear();
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

describe("Argument review page", () => {
  it("shows the argument to a logged-in user after a refresh", async () => {
    respondWith(reviewResponses);
    storeUserInBrowser(buildUser());

    renderApp(<ArgumentReview />);

    expect(
      await screen.findByRole("heading", { name: "Cats are quiet" }),
    ).toBeVisible();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("redirects a guest without requesting anything", async () => {
    renderApp(<ArgumentReview />);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(api.get).not.toHaveBeenCalled();
  });

  it("says when the counterargument could not be loaded and retries on reopening", async () => {
    const user = userEvent.setup();
    respondWith(reviewResponses);
    storeUserInBrowser(buildUser());
    renderApp(<ArgumentReview />);
    const trigger = await screen.findByRole("button", {
      name: "Dogs are loyal",
    });

    await user.click(trigger);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The argument could not be loaded. Close this panel and open it again to retry.",
    );

    respondWith({
      ...reviewResponses,
      "debates/3/argument/9": () =>
        Promise.resolve({
          data: {
            data: { content: createEditorContent("They wait for you.") },
          },
        }),
    });
    await user.click(trigger);
    await user.click(trigger);

    expect(await screen.findByText("They wait for you.")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["the network fails", createNetworkError()],
    ["the server fails", createApiError(500)],
    ["access is denied", createApiError(403)],
  ])("keeps the user logged in when %s", async (_case, error) => {
    respondWith({
      "/review/user/argument/7": () => Promise.reject(error),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<ArgumentReview />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The argument could not be loaded. Refresh the page to try again.",
    );
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("logs the user out when the session has expired", async () => {
    respondWith({
      "/review/user/argument/7": () => Promise.reject(createApiError(401)),
      "/comment/7": () => Promise.resolve({ data: { data: [] } }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<ArgumentReview />);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });

  it("leaves the page only when the server closes the connection", async () => {
    respondWith(reviewResponses);
    storeUserInBrowser(buildUser());
    renderApp(<ArgumentReview />);
    await screen.findByRole("heading", { name: "Cats are quiet" });

    act(() => socketListeners.get("disconnect")?.("transport close"));
    expect(router.push).not.toHaveBeenCalled();

    act(() => socketListeners.get("disconnect")?.("io server disconnect"));
    expect(router.push).toHaveBeenCalledWith("/");
  });
});
