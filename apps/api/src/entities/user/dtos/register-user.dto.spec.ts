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
  it.each([
    ["a typical user", {}],
    ["an 80-character username", { username: "u".repeat(80) }],
    ["a 12-character password", { password: "p".repeat(12) }],
    ["a 72-byte password", { password: "é".repeat(36) }],
  ])("accepts %s", async (_case, overrides) => {
    expect(await getRegisterErrors(overrides)).toEqual([]);
  });

  it("trims the username", async () => {
    expect(
      await validate(RegisterUserDTO, { ...VALID_USER, username: "  foo  " }),
    ).toEqual({ ...VALID_USER, username: "foo" });
  });

  it.each([
    ["an empty username", { username: "" }, "username"],
    ["a blank username", { username: "   " }, "username"],
    ["an 81-character username", { username: "u".repeat(81) }, "username"],
    ["a username with @", { username: "foo@bar.com" }, "username"],
    ["a non-string username", { username: 42 }, "username"],
    ["a malformed email", { email: "not-an-email" }, "email"],
    [
      "an email over 255 characters",
      { email: `foo@${"a".repeat(250)}.com` },
      "email",
    ],
    ["an 11-character password", { password: "p".repeat(11) }, "password"],
    ["a 73-byte password", { password: "p".repeat(73) }, "password"],
    [
      "a password over 72 bytes but under 72 characters",
      { password: "é".repeat(37) },
      "password",
    ],
    [
      "an oversized password with a lone surrogate",
      { password: `\ud800${"p".repeat(72)}` },
      "password",
    ],
    ["a non-string password", { password: 123456789012 }, "password"],
  ])("rejects %s, naming the field", async (_case, overrides, field) => {
    const errors = await getRegisterErrors(overrides);

    expect(errors.length).toBeGreaterThan(0);
    for (const error of errors) {
      expect(error).toMatch(new RegExp(`^${field} `));
    }
  });
});

describe("LoginUserDTO", () => {
  it("accepts a password shorter than the registration minimum", async () => {
    const credentials = { emailOrUsername: "foo.bar", password: "pas123" };

    expect(await validate(LoginUserDTO, credentials)).toEqual(credentials);
  });
});
