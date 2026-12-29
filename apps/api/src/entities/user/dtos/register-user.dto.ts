import { Transform } from "class-transformer";
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
  NotContains,
} from "class-validator";
import { MaxByteLength } from "./max-byte-length.decorator";

const USERNAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 255;
const PASSWORD_MIN_LENGTH = 12;
const BCRYPT_MAX_BYTES = 72;

export class RegisterUserDTO {
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(USERNAME_MAX_LENGTH)
  @NotContains("@", { message: "username must not contain @" })
  username: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  @MaxByteLength(BCRYPT_MAX_BYTES)
  password: string;
}
