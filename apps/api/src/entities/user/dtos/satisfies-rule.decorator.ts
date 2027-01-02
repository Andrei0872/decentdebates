import { ValidateBy } from "class-validator";

export function SatisfiesRule<TError extends string>(
  name: string,
  rule: (value: string) => TError | null,
  messages: Record<TError, string>,
) {
  return ValidateBy({
    name,
    validator: {
      validate: (value) => typeof value !== "string" || rule(value) === null,
      defaultMessage: ({ value }) => messages[rule(value)],
    },
  });
}
