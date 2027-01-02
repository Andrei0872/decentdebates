import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { UserRoles, type PublicUser } from "@decentdebates/shared-types";
import { setCurrentUser, userReducer } from "@/store/slices/user.slice";
import { debatesSlice } from "@/store/slices/debates.slice";
import { moderatorSlice } from "@/store/slices/moderator.slice";
import type { Debate } from "@/store/slices/debates.slice";

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/utils/api/debate", () => ({
  fetchDebatesWithFilters: vi.fn(),
  createDebate: vi.fn(),
}));

import { DebatesClient } from "./DebatesClient";
import { Toaster } from "@/components/ui/Toast/Toaster";
import { createDebate, fetchDebatesWithFilters } from "@/utils/api/debate";

const mockedFetch = fetchDebatesWithFilters as unknown as ReturnType<
  typeof vi.fn
>;

const buildDebate = (id: number, overrides: Partial<Debate> = {}): Debate => ({
  id,
  title: `Debate ${id}`,
  createdAt: "2024-01-01T00:00:00Z",
  modifiedAt: "2024-01-01T00:00:00Z",
  username: "foo.bar",
  userId: 1,
  tags: [{ id, name: `tag-${id}` }],
  ...overrides,
});

const currentUser: PublicUser = {
  id: 1,
  username: "foo.bar",
  email: "foo.bar@example.com",
  role: UserRoles.USER,
};

const renderWithStore = (
  ui: React.ReactElement,
  { currentUser = null }: { currentUser?: PublicUser | null } = {},
) => {
  const store = configureStore({
    reducer: {
      user: userReducer,
      [debatesSlice.name]: debatesSlice.reducer,
      [moderatorSlice.name]: moderatorSlice.reducer,
    },
  });
  store.dispatch(setCurrentUser(currentUser));
  return render(<Provider store={store}>{ui}</Provider>);
};

describe("DebatesClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders debates passed from the server component", () => {
    const debates = [buildDebate(1), buildDebate(2), buildDebate(3)];
    renderWithStore(<DebatesClient debates={debates} />);
    expect(screen.getAllByTestId("debate-card")).toHaveLength(3);
    expect(screen.getByText("Debate 1")).toBeInTheDocument();
  });

  it("links each title to its debate", () => {
    renderWithStore(<DebatesClient debates={[buildDebate(7)]} />);
    expect(screen.getByRole("link", { name: "Debate 7" })).toHaveAttribute(
      "href",
      "/debates/7",
    );
  });

  it('renders a "No Debates found." empty state when the list is empty', () => {
    renderWithStore(<DebatesClient debates={[]} />);
    expect(screen.getByText("No Debates found.")).toBeInTheDocument();
  });

  it('hides the "Start a debate" button when no user is logged in', () => {
    renderWithStore(<DebatesClient debates={[buildDebate(1)]} />);
    expect(
      screen.queryByRole("button", { name: "Start a debate" }),
    ).not.toBeInTheDocument();
  });

  it('shows the "Start a debate" button when a user is logged in', () => {
    renderWithStore(<DebatesClient debates={[buildDebate(1)]} />, {
      currentUser,
    });
    expect(
      screen.getByRole("button", { name: "Start a debate" }),
    ).toBeInTheDocument();
  });

  it("calls fetchDebatesWithFilters with the typed query and swaps the list", async () => {
    const user = userEvent.setup();
    mockedFetch.mockResolvedValueOnce([
      buildDebate(42, { title: "Only match" }),
    ]);

    renderWithStore(
      <DebatesClient debates={[buildDebate(1), buildDebate(2)]} />,
    );

    await user.type(screen.getByLabelText("Search by title"), "only");

    await waitFor(() => {
      expect(mockedFetch).toHaveBeenCalledWith({ query: "only" });
    });

    await waitFor(() => {
      expect(screen.getAllByTestId("debate-card")).toHaveLength(1);
      expect(screen.getByText("Only match")).toBeInTheDocument();
    });
  });

  it("submits a new debate from the dialog and confirms it", async () => {
    const user = userEvent.setup();
    vi.mocked(createDebate).mockResolvedValueOnce({ message: "Submitted" });

    renderWithStore(
      <Toaster>
        <DebatesClient debates={[buildDebate(1)]} />
      </Toaster>,
      { currentUser },
    );

    await user.click(screen.getByRole("button", { name: "Start a debate" }));
    await user.type(await screen.findByLabelText("Debate title"), "New one");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(createDebate).toHaveBeenCalledWith({
        title: "New one",
        createdTags: [],
        tagsIds: [],
      });
    });
    expect(await screen.findByText("Submitted")).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Start a debate" }),
      ).not.toBeInTheDocument();
    });
  });

  it("keeps the current list and shows an error when filtering fails", async () => {
    const user = userEvent.setup();
    mockedFetch.mockRejectedValueOnce(new Error("Failed"));
    renderWithStore(
      <Toaster>
        <DebatesClient debates={[buildDebate(1), buildDebate(2)]} />
      </Toaster>,
    );

    await user.type(screen.getByLabelText("Search by title"), "only");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't filter the debates. Please try again.",
    );
    expect(screen.getAllByTestId("debate-card")).toHaveLength(2);
  });

  describe("when a proposal is submitted", () => {
    const submitProposal = async () => {
      const user = userEvent.setup();
      renderWithStore(
        <Toaster>
          <DebatesClient debates={[buildDebate(1)]} />
        </Toaster>,
        { currentUser },
      );

      await user.click(screen.getByRole("button", { name: "Start a debate" }));
      await user.type(await screen.findByLabelText("Debate title"), "New one");
      await user.type(screen.getByRole("combobox", { name: "Tags" }), "tag-1");
      await user.click(await screen.findByRole("option", { name: "tag-1" }));
      await user.keyboard("{Escape}");
      await user.click(screen.getByRole("button", { name: "Submit" }));
      return user;
    };

    it("keeps the title and tags when the request fails, so it can be sent again", async () => {
      vi.mocked(createDebate)
        .mockRejectedValueOnce(new Error("Failed"))
        .mockResolvedValueOnce({ message: "Submitted" });
      const user = await submitProposal();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Couldn't submit the debate. Please try again.",
      );
      expect(screen.getByLabelText("Debate title")).toHaveValue("New one");

      await user.click(screen.getByRole("button", { name: "Submit" }));

      expect(await screen.findByText("Submitted")).toBeInTheDocument();
      expect(createDebate).toHaveBeenLastCalledWith({
        title: "New one",
        createdTags: [],
        tagsIds: [1],
      });
    });

    it("can't be submitted twice or closed until the request ends", async () => {
      let succeed: (response: { message: string }) => void = () => {};
      vi.mocked(createDebate).mockReturnValueOnce(
        new Promise((resolve) => {
          succeed = resolve;
        }),
      );
      const user = await submitProposal();

      expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
      await user.type(screen.getByLabelText("Debate title"), "{Enter}");
      await user.click(screen.getByRole("button", { name: "Close" }));
      expect(screen.getByLabelText("Debate title")).toHaveValue("New one");
      expect(createDebate).toHaveBeenCalledOnce();

      succeed({ message: "Submitted" });
      await waitFor(() => {
        expect(
          screen.queryByRole("dialog", { name: "Start a debate" }),
        ).not.toBeInTheDocument();
      });

      await user.click(screen.getByRole("button", { name: "Start a debate" }));
      expect(await screen.findByLabelText("Debate title")).toHaveValue("");
    });
  });
});
