import { ValidateBy, ValidationOptions } from "class-validator";

export function MaxByteLength(max: number, options?: ValidationOptions) {
  return ValidateBy(
    {
      name: "maxByteLength",
      constraints: [max],
      validator: {
        validate: (value) =>
          typeof value === "string" && Buffer.byteLength(value) <= max,
        defaultMessage: () => "$property must be at most $constraint1 bytes",
      },
    },
    options,
  );
}
