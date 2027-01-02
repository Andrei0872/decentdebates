import {
  BoardData,
  BoardLists,
  CardLabels,
  ModeratorActivity,
} from "@/dtos/moderator/get-activity.dto";
import type { User } from "@/store/slices/user.slice";

export const BOARD_TITLES: Record<BoardLists, string> = {
  [BoardLists.PENDING]: "Pending",
  [BoardLists.IN_REVIEW]: "In review",
  [BoardLists.ACCEPTED]: "Accepted",
  [BoardLists.CANCELED]: "Canceled",
};

export const canMoveTicket = (from: BoardLists, to: BoardLists) =>
  to !== BoardLists.ACCEPTED && from !== to;

export const moveTicket = (
  ticket: ModeratorActivity,
  from: BoardLists,
  to: BoardLists,
  moderator: User,
): ModeratorActivity | null => {
  if (!canMoveTicket(from, to)) {
    return null;
  }

  if (to === BoardLists.PENDING) {
    return {
      ...ticket,
      boardList: to,
      moderatorId: null,
      moderatorUsername: null,
    };
  }

  if (from !== BoardLists.PENDING) {
    return { ...ticket, boardList: to };
  }

  if (!moderator) {
    return null;
  }

  return {
    ...ticket,
    boardList: to,
    moderatorId: moderator.id,
    moderatorUsername: moderator.username,
  };
};

export const placeTicket = (
  boards: BoardData[],
  ticket: ModeratorActivity,
  position = Infinity,
): BoardData[] =>
  boards.map((board) => {
    const otherCards = board.cards.filter(
      (c) => c.ticketId !== ticket.ticketId,
    );

    return {
      ...board,
      cards:
        board.boardList === ticket.boardList
          ? [
              ...otherCards.slice(0, position),
              ticket,
              ...otherCards.slice(position),
            ]
          : otherCards,
    };
  });

export const reviewPath = (ticket: ModeratorActivity) =>
  ticket.ticketLabel === CardLabels.DEBATE
    ? `/review/debate/${ticket.ticketId}`
    : `/review/argument/${ticket.ticketId}`;
