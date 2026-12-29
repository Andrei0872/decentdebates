import { ValidationPipe } from "@nestjs/common";
import { LoginUserDTO } from "./login-user.dto";
import { RegisterUserDTO } from "./register-user.dto";

const VALID_USER = {
  username: "new-user",
  email: "new-user@example.com",
  password: "a-long-password",
};

const pipe = new ValidationPipe({ whitelist: true });

function validate(metatype: new () => unknown, body: unknown) {
  return pipe.transform(body, { type: "body", metatype });
}

async function getRegisterErrors(overrides: Record<string, unknown>) {
  try {
    await validate(RegisterUserDTO, { ...VALID_USER, ...overrides });
    return [];
  } catch (err) {
    return err.getResponse().message as string[];
  }
}

describe("RegisterUserDTO", () => {
  it("accepts a typical user", async () => {
    expect(await getRegisterErrors({})).toEqual([]);
  });

  it("trims the username", async () => {
    expect(
      await validate(RegisterUserDTO, { ...VALID_USER, username: "  foo  " }),
    ).toEqual({ ...VALID_USER, username: "foo" });
  });

  it.each([
    [
      "a username that breaks the shared rules",
      { username: "foo@bar.com" },
      ["username must not contain @"],
    ],
    [
      "a password that breaks the shared rules",
      { password: "short" },
      ["password must be at least 12 characters"],
    ],
    ["a non-string username", { username: 42 }, ["username must be a string"]],
    [
      "a non-string password",
      { password: 123456789012 },
      ["password must be a string"],
    ],
    [
      "a malformed email",
      { email: "not-an-email" },
      ["email must be an email"],
    ],
  ])("rejects %s", async (_case, overrides, errors) => {
    expect(await getRegisterErrors(overrides)).toEqual(errors);
  });

  it("rejects an email over 255 characters", async () => {
    const errors = await getRegisterErrors({
      email: `foo@${"a".repeat(250)}.com`,
    });

    expect(errors).toContain(
      "email must be shorter than or equal to 255 characters",
    );
  });
});

describe("LoginUserDTO", () => {
  it("accepts a password shorter than the registration minimum", async () => {
    const credentials = { emailOrUsername: "foo.bar", password: "pas123" };

    expect(await validate(LoginUserDTO, credentials)).toEqual(credentials);
  });
});
