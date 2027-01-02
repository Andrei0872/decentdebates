import { screen, waitFor } from "@testing-library/react";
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
import NewArgument from "./page";

const router = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn() }));
const navigation = vi.hoisted(() => ({ search: "" }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "3" }),
  useSearchParams: () => new URLSearchParams(navigation.search),
}));
vi.mock("@/utils/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

const opponent = {
  argumentId: 9,
  title: "Dogs are loyal",
  argumentType: ArgumentType.PRO,
  username: "bob",
};
const buildDebateResponse = () => ({
  metadata: { debateId: 3, debateTitle: "Cats or dogs" },
  args: [{ ...opponent }],
});

const respondWith = (responses: Record<string, () => Promise<unknown>>) =>
  vi
    .mocked(api.get)
    .mockImplementation(
      (url) => responses[url]?.() ?? Promise.reject(createApiError(404)),
    );

const debateResponses = {
  "/debates/3": () =>
    Promise.resolve({ data: { data: buildDebateResponse() } }),
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  navigation.search = "";
});

describe("New argument page", () => {
  it("shows the form to a logged-in user after a refresh", async () => {
    respondWith(debateResponses);
    storeUserInBrowser(buildUser());

    renderApp(<NewArgument />);

    expect(
      await screen.findByRole("heading", { name: /Cats or dogs/ }),
    ).toBeVisible();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("redirects a guest without requesting anything", async () => {
    renderApp(<NewArgument />);

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(api.get).not.toHaveBeenCalled();
  });

  it("keeps the counterargument and the opposite side after a refresh", async () => {
    navigation.search = "counterargumentId=9";
    respondWith(debateResponses);
    storeUserInBrowser(buildUser());

    renderApp(<NewArgument />);

    expect(await screen.findByLabelText("Against")).toBeChecked();
    await waitFor(() =>
      expect(screen.getByLabelText("Counterargument to")).toHaveDisplayValue(
        "Dogs are loyal",
      ),
    );
  });

  it("prefills a draft with its side and counterargument", async () => {
    navigation.search = "draftId=5";
    respondWith({
      "/debates/3/draft/5?includeDebate=true": () =>
        Promise.resolve({
          data: {
            data: {
              debate: buildDebateResponse(),
              draft: {
                title: "Cats are quiet",
                content: createEditorContent("They sleep a lot."),
                argumentType: ArgumentType.CON,
                counterargumentTo: 9,
              },
            },
          },
        }),
    });
    storeUserInBrowser(buildUser());

    renderApp(<NewArgument />);

    expect(await screen.findByLabelText("Title")).toHaveValue("Cats are quiet");
    expect(screen.getByLabelText("Against")).toBeChecked();
    await waitFor(() =>
      expect(screen.getByLabelText("Counterargument to")).toHaveDisplayValue(
        "Dogs are loyal",
      ),
    );
  });

  it("drops the chosen counterargument when the side changes", async () => {
    const user = userEvent.setup();
    navigation.search = "counterargumentId=9";
    respondWith(debateResponses);
    storeUserInBrowser(buildUser());
    renderApp(<NewArgument />);

    await user.click(await screen.findByLabelText("For"));

    await waitFor(() =>
      expect(screen.getByLabelText("Counterargument to")).toHaveDisplayValue(
        "Select an argument",
      ),
    );
  });

  it("says when the counterargument could not be loaded and retries on reopening", async () => {
    const user = userEvent.setup();
    navigation.search = "counterargumentId=9";
    respondWith(debateResponses);
    storeUserInBrowser(buildUser());
    renderApp(<NewArgument />);
    const toggle = await screen.findByRole("button", {
      name: "Dogs are loyal",
    });

    await user.click(toggle);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The argument could not be loaded. Collapse it and expand it again to retry.",
    );

    respondWith({
      ...debateResponses,
      "debates/3/argument/9": () =>
        Promise.resolve({
          data: {
            data: {
              ...opponent,
              content: createEditorContent("They wait for you."),
            },
          },
        }),
    });
    await user.click(toggle);
    await user.click(toggle);

    expect(await screen.findByText("They wait for you.")).toBeVisible();
  });

  it.each([
    [
      "an unreachable server",
      createNetworkError(),
      "Could not reach the server. Check your connection and try again.",
    ],
    [
      "a rejected argument",
      createApiError(400, ["title must be a string"]),
      "title must be a string",
    ],
  ])("explains %s when submitting", async (_case, error, message) => {
    const user = userEvent.setup();
    respondWith(debateResponses);
    vi.mocked(api.post).mockRejectedValueOnce(error);
    storeUserInBrowser(buildUser());
    renderApp(<NewArgument />);
    await user.type(await screen.findByLabelText("Title"), "Cats are quiet");

    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("sends a user whose session expired to the login page", async () => {
    const user = userEvent.setup();
    respondWith(debateResponses);
    vi.mocked(api.post).mockRejectedValueOnce(createApiError(401));
    storeUserInBrowser(buildUser());
    renderApp(<NewArgument />);

    await user.click(await screen.findByRole("button", { name: "Submit" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });
});
