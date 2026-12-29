import { UserRoles, type PublicUser } from "@decentdebates/shared-types";
import { describe, expect, it } from "vitest";
import {
  BoardData,
  BoardLists,
  CardLabels,
  ModeratorActivityArgument,
} from "@/dtos/moderator/get-activity.dto";
import { moveTicket, placeTicket } from "./board";

const moderator: PublicUser = {
  id: 7,
  username: "mod",
  email: "mod@example.com",
  role: UserRoles.MODERATOR,
};

const buildTicket = (
  overrides: Partial<ModeratorActivityArgument> = {},
): ModeratorActivityArgument => ({
  ticketId: 1,
  ticketLabel: CardLabels.ARGUMENT,
  ticketTitle: "An argument",
  boardList: BoardLists.PENDING,
  moderatorId: null,
  moderatorUsername: null,
  debateId: 2,
  debateTitle: "A debate",
  argumentId: 3,
  argumentType: "PRO",
  counterargumentTo: 0,
  username: "author",
  ...overrides,
});

describe("moveTicket", () => {
  it("assigns a pending ticket to the moderator who moves it", () => {
    expect(
      moveTicket(
        buildTicket(),
        BoardLists.PENDING,
        BoardLists.IN_REVIEW,
        moderator,
      ),
    ).toMatchObject({
      boardList: BoardLists.IN_REVIEW,
      moderatorId: 7,
      moderatorUsername: "mod",
    });
  });

  it("doesn't take a pending ticket without a moderator", () => {
    expect(
      moveTicket(buildTicket(), BoardLists.PENDING, BoardLists.IN_REVIEW, null),
    ).toBeNull();
  });

  it("unassigns a ticket that goes back to pending", () => {
    const ticket = buildTicket({ moderatorId: 7, moderatorUsername: "mod" });

    expect(
      moveTicket(ticket, BoardLists.IN_REVIEW, BoardLists.PENDING, moderator),
    ).toMatchObject({
      boardList: BoardLists.PENDING,
      moderatorId: null,
      moderatorUsername: null,
    });
  });

  it.each([BoardLists.ACCEPTED, BoardLists.IN_REVIEW])(
    "refuses a move from IN REVIEW to %s",
    (to) => {
      expect(
        moveTicket(buildTicket(), BoardLists.IN_REVIEW, to, moderator),
      ).toBeNull();
    },
  );
});

describe("placeTicket", () => {
  it("moves the ticket to the end of its list without changing the input", () => {
    const moved = buildTicket({ boardList: BoardLists.IN_REVIEW });
    const other = buildTicket({ ticketId: 9 });
    const boards: BoardData[] = [
      { boardList: BoardLists.PENDING, cards: [buildTicket()] },
      { boardList: BoardLists.IN_REVIEW, cards: [other] },
    ];

    const result = placeTicket(boards, moved);

    expect(result.map((b) => b.cards.map((c) => c.ticketId))).toEqual([
      [],
      [9, 1],
    ]);
    expect(boards[0].cards).toHaveLength(1);
  });
});
