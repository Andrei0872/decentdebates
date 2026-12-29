import { ReactNode } from "react";
import styles from "./PageHeader.module.scss";

interface Props {
  title: ReactNode;
  back?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, back, meta, actions }: Props) {
  return (
    <div className={styles.header}>
      {back ? <div className={styles.back}>{back}</div> : null}
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{title}</h1>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {meta ? <div className={styles.meta}>{meta}</div> : null}
    </div>
  );
}
