import Link from "next/link";
import RichEditor from "@/components/RichEditor/RichEditor";
import { Dialog } from "@/components/ui/Dialog/Dialog";
import {
  BoardLists,
  CardLabels,
  ModeratorActivity,
} from "@/dtos/moderator/get-activity.dto";
import styles from "@/styles/ModeratorActivity.module.scss";
import buttonStyles from "@/styles/shared/button.module.scss";
import { reviewPath } from "./board";
import { TicketType } from "./TicketType";

interface Props {
  ticket: ModeratorActivity | null;
  onClose: () => void;
}

export function TicketPreview({ ticket, onClose }: Props) {
  const isDebate = ticket?.ticketLabel === CardLabels.DEBATE;

  return (
    <Dialog
      open={ticket !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={isDebate ? "Debate preview" : "Argument preview"}
    >
      {ticket ? (
        <div className={styles.preview}>
          <TicketType ticket={ticket} />
          <h3 className={styles.previewTitle}>
            {ticket.ticketLabel === CardLabels.DEBATE
              ? ticket.title
              : ticket.ticketTitle}
          </h3>
          <p className={styles.cardDetail}>Added by {ticket.username}</p>
          {ticket.ticketLabel === CardLabels.ARGUMENT ? (
            <RichEditor
              key={ticket.ticketId}
              containerClassName={styles.previewContent}
              configOptions={{ editable: false, editorState: ticket.content }}
            />
          ) : null}
          {ticket.boardList !== BoardLists.PENDING ? (
            <Link
              href={reviewPath(ticket)}
              className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained} ${styles.reviewLink}`}
            >
              Open review
            </Link>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
