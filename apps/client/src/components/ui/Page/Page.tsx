import { ReactNode } from "react";
import styles from "./Page.module.scss";

interface Props {
  children: ReactNode;
  width?: "narrow" | "normal" | "wide";
}

export function Page({ children, width = "normal" }: Props) {
  return <div className={`${styles.page} ${styles[width]}`}>{children}</div>;
}
