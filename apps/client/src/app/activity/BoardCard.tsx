import { CircleCheck } from "lucide-react";
import { Ref } from "react";
import { useDrag } from "react-dnd";
import { Menu } from "@/components/ui/Menu/Menu";
import {
  BoardLists,
  CardLabels,
  ModeratorActivity,
} from "@/dtos/moderator/get-activity.dto";
import type { User } from "@/store/slices/user.slice";
import styles from "./ModeratorActivity.module.scss";
import { TicketType } from "./TicketType";

export const CARD_ITEM_TYPE = "CARD";

export interface DragItem {
  fromBoardList: BoardLists;
  cardData: ModeratorActivity;
}

interface Props {
  cardData: ModeratorActivity;
  boardList: BoardLists;
  crtUser: User;
  isBusy: boolean;
  onOpen: (cardData: ModeratorActivity) => void;
  onApprove: (cardData: ModeratorActivity) => void;
}

export function BoardCard(props: Props) {
  const { cardData, boardList, crtUser, isBusy, onOpen, onApprove } = props;

  const isOwnTicket = cardData.moderatorId === crtUser?.id;
  const isTicketAvailable = cardData.moderatorId === null;
  const hasRightsOnTicket = isOwnTicket || isTicketAvailable;

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: CARD_ITEM_TYPE,
      item: (): DragItem => ({ cardData, fromBoardList: boardList }),
      canDrag: hasRightsOnTicket && !isBusy,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [cardData, boardList, hasRightsOnTicket, isBusy],
  );

  const detail =
    cardData.ticketLabel === CardLabels.DEBATE
      ? cardData.tags.map((t) => t.name).join(", ")
      : `In ${cardData.debateTitle}`;

  return (
    <li
      ref={drag as unknown as Ref<HTMLLIElement>}
      data-testid="activity-card"
      className={`${styles.card} ${hasRightsOnTicket ? styles.available : styles.unavailable} ${isDragging ? styles.dragging : ""}`}
      onClick={hasRightsOnTicket ? () => onOpen(cardData) : undefined}
    >
      <div className={styles.cardHeader}>
        <TicketType ticket={cardData} />
        {cardData.boardList === BoardLists.IN_REVIEW && hasRightsOnTicket ? (
          <div
            className={styles.cardActions}
            onClick={(ev) => ev.stopPropagation()}
          >
            <Menu
              label={`Actions for ${cardData.ticketTitle}`}
              triggerTestId="card-actions-trigger"
              items={[
                {
                  label: "Approve ticket",
                  icon: <CircleCheck aria-hidden size={18} />,
                  disabled: isBusy,
                  onSelect: () => onApprove(cardData),
                  testId: "approve-ticket",
                },
              ]}
            />
          </div>
        ) : null}
      </div>

      <h3 className={styles.cardTitle}>
        {hasRightsOnTicket ? (
          <button
            type="button"
            className={styles.cardButton}
            aria-haspopup="dialog"
          >
            {cardData.ticketTitle}
          </button>
        ) : (
          cardData.ticketTitle
        )}
      </h3>

      {detail ? <p className={styles.cardDetail}>{detail}</p> : null}
      <p className={styles.cardDetail}>
        {cardData.moderatorUsername
          ? `Assigned to ${cardData.moderatorUsername}`
          : "Unassigned"}
      </p>
    </li>
  );
}
