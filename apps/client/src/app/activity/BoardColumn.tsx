import { ReactNode, Ref, useId } from "react";
import { useDrop } from "react-dnd";
import { BoardLists } from "@/dtos/moderator/get-activity.dto";
import styles from "@/styles/ModeratorActivity.module.scss";
import { BOARD_TITLES, canMoveTicket } from "./board";
import { CARD_ITEM_TYPE, DragItem } from "./BoardCard";

interface Props {
  boardList: BoardLists;
  count: number;
  children: ReactNode;
  onItemDropped: (item: DragItem, toBoardList: BoardLists) => void;
}

export function BoardColumn(props: Props) {
  const { boardList, count, children, onItemDropped } = props;
  const titleId = useId();

  const [{ canReceive, isTarget }, drop] = useDrop(
    () => ({
      accept: CARD_ITEM_TYPE,
      canDrop: (item: DragItem) => canMoveTicket(item.fromBoardList, boardList),
      drop: (item: DragItem) => onItemDropped(item, boardList),
      collect: (monitor) => ({
        canReceive: monitor.canDrop(),
        isTarget: monitor.canDrop() && monitor.isOver(),
      }),
    }),
    [boardList, onItemDropped],
  );

  return (
    <section
      ref={drop as unknown as Ref<HTMLElement>}
      className={`${styles.column} ${canReceive ? styles.canReceive : ""} ${isTarget ? styles.target : ""}`}
      aria-labelledby={titleId}
      tabIndex={0}
    >
      <div className={styles.columnHeader}>
        <h2 id={titleId} className={styles.columnTitle}>
          {BOARD_TITLES[boardList]}{" "}
          <span className={styles.count}>{count}</span>
        </h2>
        {isTarget ? <p className={styles.dropHint}>Drop here</p> : null}
      </div>
      {count ? (
        <ul className={styles.cards}>{children}</ul>
      ) : (
        <p className={styles.empty}>No tickets.</p>
      )}
    </section>
  );
}
