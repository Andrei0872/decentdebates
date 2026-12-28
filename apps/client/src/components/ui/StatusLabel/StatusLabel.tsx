import { ReactNode } from "react";
import styles from "./StatusLabel.module.scss";

export type StatusTone = "neutral" | "for" | "against" | "pending";

interface Props {
  children: ReactNode;
  tone?: StatusTone;
}

export function StatusLabel({ children, tone = "neutral" }: Props) {
  return <span className={`${styles.label} ${styles[tone]}`}>{children}</span>;
}
