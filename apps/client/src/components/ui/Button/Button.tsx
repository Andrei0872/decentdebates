import { ComponentPropsWithoutRef, forwardRef } from "react";
import { buttonClassName, ButtonVariant } from "./button-class-name";

interface Props extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant, className, type = "button", ...buttonProps },
  ref,
) {
  return (
    <button
      {...buttonProps}
      ref={ref}
      type={type}
      className={buttonClassName(variant, className)}
    />
  );
});
