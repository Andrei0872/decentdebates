import {
  StatusLabel,
  StatusTone,
} from "@/components/ui/StatusLabel/StatusLabel";
import { BoardLists } from "@/dtos/moderator/get-activity.dto";
import Link from "next/link";
import { ReactNode } from "react";
import styles from "./ActivityCard.module.scss";

const statuses: Record<string, { label: string; tone: StatusTone }> = {
  [BoardLists.PENDING]: { label: "Pending", tone: "pending" },
  [BoardLists.IN_REVIEW]: { label: "In review", tone: "pending" },
  [BoardLists.ACCEPTED]: { label: "Accepted", tone: "neutral" },
  [BoardLists.CANCELED]: { label: "Canceled", tone: "neutral" },
};

interface Props {
  kind: string;
  title: string;
  href: string;
  boardList: string | null;
  isDraft?: boolean;
  moderatorUsername: string | null;
  labels?: ReactNode;
  children?: ReactNode;
}

function ActivityCard(props: Props) {
  const { kind, title, href, boardList, isDraft, moderatorUsername } = props;
  const status = boardList
    ? (statuses[boardList] ?? { label: boardList, tone: "neutral" })
    : null;

  return (
    <article className={styles.card}>
      <p className={styles.detail}>{kind}</p>
      <h3 className={styles.heading}>
        <Link href={href} className={styles.link}>
          {title}
        </Link>
      </h3>
      {props.children ? (
        <p className={styles.detail}>{props.children}</p>
      ) : null}

      <div className={styles.footer}>
        <div className={styles.labels}>
          {status ? (
            <StatusLabel tone={status.tone}>{status.label}</StatusLabel>
          ) : isDraft ? (
            <StatusLabel>Draft</StatusLabel>
          ) : null}
          {props.labels}
        </div>
        {isDraft ? null : (
          <p className={styles.detail}>
            Moderator: {moderatorUsername ?? "unassigned"}
          </p>
        )}
      </div>
    </article>
  );
}

export default ActivityCard;
