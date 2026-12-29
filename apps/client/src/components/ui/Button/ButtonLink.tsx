import Link from "next/link";
import { ComponentPropsWithoutRef } from "react";
import { buttonClassName, ButtonVariant } from "./button-class-name";

interface Props extends ComponentPropsWithoutRef<typeof Link> {
  variant?: ButtonVariant;
}

export function ButtonLink({ variant, className, ...linkProps }: Props) {
  return (
    <Link {...linkProps} className={buttonClassName(variant, className)} />
  );
}
