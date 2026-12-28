import Link from "next/link";
import { Tag } from "@/types/tag";
import { formatDate } from "./format-date";
import styles from "./DebateCard.module.scss";

export interface DebateCardData {
  id: number;
  title: string;
  createdAt: string;
  username: string;
  tags: Tag[];
}

interface Props {
  cardData: DebateCardData;
}

function DebateCard({ cardData }: Props) {
  const { id, title, createdAt, username, tags } = cardData;

  return (
    <div data-testid="debate-card" className={styles.container}>
      <Link
        href={`/debates/${id}`}
        data-testid="debate-card-title"
        className={styles.title}
      >
        {title}
      </Link>

      <p className={styles.meta}>
        {tags.length ? (
          <span className={styles.metaItem}>
            {tags.map((t) => t.name).join(", ")}
          </span>
        ) : null}
        <span className={styles.metaItem}>by {username}</span>
        <time className={styles.metaItem} dateTime={createdAt}>
          {formatDate(createdAt)}
        </time>
      </p>
    </div>
  );
}

export default DebateCard;
