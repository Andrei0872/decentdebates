import { ReactNode } from "react";
import styles from "./ErrorMessage.module.scss";

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className={styles.error}>
      {children}
    </p>
  );
}
