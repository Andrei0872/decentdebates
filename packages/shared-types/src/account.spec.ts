import { validatePassword, validateUsername } from "./account";

describe("validateUsername", () => {
  it.each([
    ["a typical username", "foo.bar", null],
    ["80 characters", "u".repeat(80), null],
    ["80 characters plus surrounding spaces", ` ${"u".repeat(80)} `, null],
    ["80 emoji", "😀".repeat(80), null],
    ["an empty username", "", "REQUIRED"],
    ["a blank username", "   ", "REQUIRED"],
    ["81 characters", "u".repeat(81), "TOO_LONG"],
    ["an @", "foo@bar.com", "CONTAINS_AT"],
  ])("checks %s", (_case, username, expected) => {
    expect(validateUsername(username)).toBe(expected);
  });
});

describe("validatePassword", () => {
  it.each([
    ["12 characters", "p".repeat(12), null],
    ["12 spaces", " ".repeat(12), null],
    ["12 emoji", "😀".repeat(12), null],
    ["72 bytes", "é".repeat(36), null],
    ["an empty password", "", "TOO_SHORT"],
    ["11 characters", "p".repeat(11), "TOO_SHORT"],
    ["11 emoji", "😀".repeat(11), "TOO_SHORT"],
    ["73 bytes", "p".repeat(73), "TOO_LONG"],
    ["74 bytes in 37 characters", "é".repeat(37), "TOO_LONG"],
    [
      "a long password with a lone surrogate",
      `\ud800${"p".repeat(72)}`,
      "TOO_LONG",
    ],
  ])("checks %s", (_case, password, expected) => {
    expect(validatePassword(password)).toBe(expected);
  });
});
