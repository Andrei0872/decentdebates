import { UserRoles, type PublicUser } from "@decentdebates/shared-types";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { describe, expect, it, vi } from "vitest";
import {
  BoardLists,
  CardLabels,
  ModeratorActivityArgument,
} from "@/dtos/moderator/get-activity.dto";
import { BoardCard } from "./BoardCard";

const moderator: PublicUser = {
  id: 7,
  username: "mod",
  email: "mod@example.com",
  role: UserRoles.MODERATOR,
};

const ticket: ModeratorActivityArgument = {
  ticketId: 1,
  ticketLabel: CardLabels.ARGUMENT,
  ticketTitle: "An argument",
  boardList: BoardLists.IN_REVIEW,
  moderatorId: 7,
  moderatorUsername: "mod",
  debateId: 2,
  debateTitle: "A debate",
  argumentId: 3,
  argumentType: "PRO",
  counterargumentTo: 0,
  username: "author",
};

const renderCard = (cardData: ModeratorActivityArgument) => {
  const onOpen = vi.fn();
  const onApprove = vi.fn();
  render(
    <DndProvider backend={HTML5Backend}>
      <ul>
        <BoardCard
          cardData={cardData}
          boardList={cardData.boardList}
          crtUser={moderator}
          isBusy={false}
          onOpen={onOpen}
          onApprove={onApprove}
        />
      </ul>
    </DndProvider>,
  );
  return { onOpen, onApprove };
};

describe("BoardCard", () => {
  it("opens once from the keyboard", async () => {
    const user = userEvent.setup();
    const { onOpen } = renderCard(ticket);

    screen.getByRole("button", { name: "An argument" }).focus();
    await user.keyboard("{Enter}");

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(ticket);
  });

  it("approves from the menu without opening the card", async () => {
    const user = userEvent.setup();
    const { onOpen, onApprove } = renderCard(ticket);

    await user.click(
      screen.getByRole("button", { name: "Actions for An argument" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Approve ticket" }),
    );

    expect(onApprove).toHaveBeenCalledExactlyOnceWith(ticket);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("offers no actions on another moderator's ticket", async () => {
    const user = userEvent.setup();
    const { onOpen } = renderCard({
      ...ticket,
      moderatorId: 8,
      moderatorUsername: "other",
    });

    await user.click(screen.getByText("An argument"));

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Assigned to other")).toBeInTheDocument();
    expect(onOpen).not.toHaveBeenCalled();
  });
});
