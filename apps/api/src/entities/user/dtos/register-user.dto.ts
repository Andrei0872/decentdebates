import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  validatePassword,
  validateUsername,
} from "@decentdebates/shared-types";
import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength } from "class-validator";
import { SatisfiesRule } from "./satisfies-rule.decorator";

const EMAIL_MAX_LENGTH = 255;

export class RegisterUserDTO {
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @SatisfiesRule("username", validateUsername, {
    REQUIRED: "username should not be empty",
    TOO_LONG: `username must be at most ${USERNAME_MAX_LENGTH} characters`,
    CONTAINS_AT: "username must not contain @",
  })
  username: string;

  @IsString()
  @SatisfiesRule("password", validatePassword, {
    TOO_SHORT: `password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    TOO_LONG: `password must be at most ${PASSWORD_MAX_BYTES} bytes`,
  })
  password: string;
}
