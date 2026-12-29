import styles from "./Button.module.scss";

export type ButtonVariant = "primary" | "danger";

export const buttonClassName = (variant?: ButtonVariant, className?: string) =>
  [styles.button, variant && styles[variant], className]
    .filter(Boolean)
    .join(" ");
