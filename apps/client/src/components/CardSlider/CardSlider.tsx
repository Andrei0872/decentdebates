import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, ReactNode, useEffect, useRef, useState } from "react";
import styles from "./CardSlider.module.scss";

const EDGE_TOLERANCE_PX = 1;

interface Props {
  children: ReactNode;
  itemsLabel: string;
}

function CardSlider({ children, itemsLabel }: Props) {
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  const updateEdges = () => {
    const list = listRef.current;
    if (!list) {
      return;
    }

    const maxScroll = list.scrollWidth - list.clientWidth;
    setCanGoBack(list.scrollLeft > EDGE_TOLERANCE_PX);
    setCanGoForward(list.scrollLeft < maxScroll - EDGE_TOLERANCE_PX);
  };

  useEffect(() => {
    updateEdges();
    window.addEventListener("resize", updateEdges);

    return () => {
      window.removeEventListener("resize", updateEdges);
    };
  }, [children]);

  const scrollByPage = (direction: 1 | -1) => {
    const list = listRef.current;
    list?.scrollBy({ left: direction * list.clientWidth });
  };

  return (
    <div className={styles.slider}>
      <ul ref={listRef} className={styles.cards} onScroll={updateEdges}>
        {Children.map(children, (card) => (
          <li className={styles.card}>{card}</li>
        ))}
      </ul>

      {canGoBack || canGoForward ? (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.control}
            aria-label={`Previous ${itemsLabel}`}
            aria-disabled={!canGoBack}
            onClick={() => canGoBack && scrollByPage(-1)}
          >
            <ChevronLeft aria-hidden size={20} />
          </button>
          <button
            type="button"
            className={styles.control}
            aria-label={`Next ${itemsLabel}`}
            aria-disabled={!canGoForward}
            onClick={() => canGoForward && scrollByPage(1)}
          >
            <ChevronRight aria-hidden size={20} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default CardSlider;
