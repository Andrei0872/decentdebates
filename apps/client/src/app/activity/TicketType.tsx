import { StatusLabel } from "@/components/ui/StatusLabel/StatusLabel";
import {
  CardLabels,
  ModeratorActivity,
} from "@/dtos/moderator/get-activity.dto";
import { ArgumentType } from "@/store/slices/debates.slice";
import styles from "@/styles/ModeratorActivity.module.scss";

interface Props {
  ticket: ModeratorActivity;
}

export function TicketType({ ticket }: Props) {
  if (ticket.ticketLabel === CardLabels.DEBATE) {
    return (
      <div className={styles.labels}>
        <StatusLabel>Debate</StatusLabel>
      </div>
    );
  }

  return (
    <div className={styles.labels}>
      <StatusLabel>Argument</StatusLabel>
      {ticket.argumentType === ArgumentType.PRO ? (
        <StatusLabel tone="for">For</StatusLabel>
      ) : null}
      {ticket.argumentType === ArgumentType.CON ? (
        <StatusLabel tone="against">Against</StatusLabel>
      ) : null}
    </div>
  );
}
