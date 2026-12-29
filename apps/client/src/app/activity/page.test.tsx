import { UserRoles, type PublicUser } from "@decentdebates/shared-types";
import { configureStore } from "@reduxjs/toolkit";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/Toast/Toaster";
import {
  BoardData,
  BoardLists,
  CardLabels,
  ModeratorActivityArgument,
} from "@/dtos/moderator/get-activity.dto";
import { debatesSlice } from "@/store/slices/debates.slice";
import { moderatorSlice } from "@/store/slices/moderator.slice";
import { setCurrentUser, userReducer } from "@/store/slices/user.slice";
import { api } from "@/utils/api";
import { approveArgument, fetchArgument } from "@/utils/api/moderator";
import Activity from "./page";

const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/utils/api", () => ({ api: { get: vi.fn(), patch: vi.fn() } }));

vi.mock("@/utils/api/moderator", () => ({
  approveArgument: vi.fn(),
  approveDebate: vi.fn(),
  fetchArgument: vi.fn(),
  fetchDebateByTicketId: vi.fn(),
}));

const moderator: PublicUser = {
  id: 7,
  username: "mod",
  email: "mod@example.com",
  role: UserRoles.MODERATOR,
};

const buildTicket = (
  ticketId: number,
  overrides: Partial<ModeratorActivityArgument> = {},
): ModeratorActivityArgument => ({
  ticketId,
  ticketLabel: CardLabels.ARGUMENT,
  ticketTitle: `Ticket ${ticketId}`,
  boardList: BoardLists.PENDING,
  moderatorId: null,
  moderatorUsername: null,
  debateId: 2,
  debateTitle: "A debate",
  argumentId: ticketId,
  argumentType: "PRO",
  counterargumentTo: 0,
  username: "author",
  ...overrides,
});

const buildBoards = (cards: ModeratorActivityArgument[]): BoardData[] =>
  Object.values(BoardLists).map((boardList) => ({
    boardList,
    cards: cards.filter((card) => card.boardList === boardList),
  }));

const networkError = new AxiosError("Network Error", "ERR_NETWORK");

const buildHttpError = (status: number) => {
  const config = { headers: new AxiosHeaders() };
  const response: AxiosResponse = {
    status,
    statusText: "",
    data: {},
    headers: {},
    config,
  };
  return new AxiosError("Failed", undefined, config, undefined, response);
};

const renderPage = () => {
  const store = configureStore({
    reducer: {
      user: userReducer,
      [debatesSlice.name]: debatesSlice.reducer,
      [moderatorSlice.name]: moderatorSlice.reducer,
    },
  });
  store.dispatch(setCurrentUser(moderator));
  render(
    <Provider store={store}>
      <Toaster>
        <Activity />
      </Toaster>
    </Provider>,
  );
};

const renderBoard = async (cards: ModeratorActivityArgument[]) => {
  vi.mocked(api.get).mockResolvedValueOnce({
    data: { data: buildBoards(cards) },
  });
  renderPage();
  await screen.findByRole("region", { name: /^Pending/ });
};

const getColumn = (title: string) =>
  screen.getByRole("region", { name: new RegExp(`^${title}`) });

const getTitles = (column: string) =>
  within(getColumn(column))
    .queryAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

const getCard = (title: string) => {
  const card = screen
    .getAllByTestId("activity-card")
    .find((element) => within(element).queryByText(title));
  if (!card) {
    throw new Error(`No card titled ${title}`);
  }
  return card;
};

const dragCard = (title: string, toColumn: string) => {
  const card = getCard(title);
  const column = getColumn(toColumn);
  const dataTransfer = {
    types: [],
    setData: vi.fn(),
    setDragImage: vi.fn(),
  };

  if (!fireEvent.dragStart(card, { dataTransfer })) {
    return;
  }
  fireEvent.dragEnter(column, { dataTransfer });
  fireEvent.dragOver(column, { dataTransfer });
  fireEvent.drop(column, { dataTransfer });
  fireEvent.dragEnd(card, { dataTransfer });
};

const approve = async (title: string) => {
  const user = userEvent.setup();
  await user.click(
    screen.getByRole("button", { name: `Actions for ${title}` }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: "Approve ticket" }),
  );
};

describe("Activity", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("moves a card to another list and assigns it to the moderator", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({});
    await renderBoard([buildTicket(1)]);

    dragCard("Ticket 1", "In review");

    await waitFor(() => expect(getTitles("In review")).toEqual(["Ticket 1"]));
    expect(getTitles("Pending")).toEqual([]);
    expect(
      within(getCard("Ticket 1")).getByText("Assigned to mod"),
    ).toBeInTheDocument();
  });

  it("returns only the card whose move failed to its place", async () => {
    let failMove: (error: Error) => void = () => {};
    vi.mocked(api.patch)
      .mockReturnValueOnce(
        new Promise((_, reject) => {
          failMove = reject;
        }),
      )
      .mockResolvedValueOnce({});
    await renderBoard([buildTicket(1), buildTicket(2), buildTicket(3)]);

    dragCard("Ticket 1", "In review");
    dragCard("Ticket 2", "In review");
    await waitFor(() =>
      expect(getTitles("In review")).toEqual(["Ticket 1", "Ticket 2"]),
    );
    failMove(networkError);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't move the ticket. Please try again.",
    );
    expect(getTitles("Pending")).toEqual(["Ticket 1", "Ticket 3"]);
    expect(getTitles("In review")).toEqual(["Ticket 2"]);
    expect(
      within(getCard("Ticket 1")).getByText("Unassigned"),
    ).toBeInTheDocument();
  });

  it("doesn't move a card again while its move is being saved", async () => {
    vi.mocked(api.patch).mockReturnValue(new Promise(() => {}));
    await renderBoard([buildTicket(1)]);

    dragCard("Ticket 1", "In review");
    await waitFor(() => expect(getTitles("In review")).toEqual(["Ticket 1"]));
    dragCard("Ticket 1", "Canceled");

    expect(getTitles("In review")).toEqual(["Ticket 1"]);
    expect(api.patch).toHaveBeenCalledOnce();
  });

  it("shows an error and keeps the card in review when the approval fails", async () => {
    vi.mocked(approveArgument).mockRejectedValueOnce(networkError);
    await renderBoard([
      buildTicket(1, {
        boardList: BoardLists.IN_REVIEW,
        moderatorId: 7,
        moderatorUsername: "mod",
      }),
    ]);

    await approve("Ticket 1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't approve the ticket. Please try again.",
    );
    expect(getTitles("In review")).toEqual(["Ticket 1"]);
    expect(getTitles("Accepted")).toEqual([]);
  });

  it("shows an error when the preview can't be loaded", async () => {
    vi.mocked(fetchArgument).mockRejectedValueOnce(networkError);
    await renderBoard([buildTicket(1)]);

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Ticket 1" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't open the ticket. Please try again.",
    );
    expect(screen.queryByText("Argument preview")).not.toBeInTheDocument();
  });

  it.each([
    ["the network fails", networkError],
    ["the server fails", buildHttpError(500)],
  ])("shows an error when %s during the initial load", async (_, error) => {
    vi.mocked(api.get).mockRejectedValueOnce(error);
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load the board. Please reload the page.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it.each([401, 403])("goes to the home page on a %i", async (status) => {
    vi.mocked(api.get).mockRejectedValueOnce(buildHttpError(status));
    renderPage();

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });
});
