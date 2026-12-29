import { ChevronDown } from "lucide-react";
import { ReactNode, useId, useState } from "react";
import styles from "./SimpleCollapse.module.scss";

interface Props {
  header: ReactNode;
  children: ReactNode;
  expandOnClick?: boolean;

  click?: () => void;
  expandChange?: (isExpanded: boolean) => void;
}

function SimpleCollapse(props: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const bodyId = useId();

  const toggle = () => {
    setIsOpen(!isOpen);
    props.expandChange?.(!isOpen);
    props.click?.();
  };

  return (
    <div className={styles.container}>
      <button
        className={styles.trigger}
        type="button"
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={toggle}
      >
        {props.header}
        <ChevronDown aria-hidden size={20} className={styles.chevron} />
      </button>

      <div
        id={bodyId}
        className={`${styles.body} ${isOpen ? "" : styles.isClosed}`}
      >
        {props.children}
      </div>
    </div>
  );
}

export default SimpleCollapse;
