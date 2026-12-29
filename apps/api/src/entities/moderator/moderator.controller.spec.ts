import { expect, it, jest } from "@jest/globals";
import type { Response } from "express";
import { lastValueFrom } from "rxjs";
import { ModeratorController } from "./moderator.controller";

it("groups debate and argument cards by board list, keeping empty lists", async () => {
  const moderatorService = {
    getDebateCards: async () => [
      { ticketId: 1, boardList: "PENDING", tags: "a,b", tagsIds: "10,20" },
      { ticketId: null, boardList: "CANCELED" },
    ],
    getArgumentCards: async () => [{ ticketId: 2, boardList: "PENDING" }],
  };
  const controller = new ModeratorController(
    moderatorService as never,
    null,
    null,
    null,
  );
  const json = jest.fn();
  const res = { status: () => ({ json }) } as unknown as Response;

  await lastValueFrom(controller.getActivity(res));

  expect(json).toHaveBeenCalledWith({
    data: [
      {
        boardList: "PENDING",
        cards: [
          {
            ticketId: 1,
            boardList: "PENDING",
            tags: [
              { id: "10", name: "a" },
              { id: "20", name: "b" },
            ],
          },
          { ticketId: 2, boardList: "PENDING" },
        ],
      },
      { boardList: "CANCELED", cards: [] },
    ],
  });
});
