import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactNode } from "react";
import { Provider } from "react-redux";
import { expect, it, vi } from "vitest";
import Home from "@/app/page";
import { userReducer } from "@/store/slices/user.slice";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/utils/api", () => ({ api: {} }));

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));

it("switches between the login and registration forms", async () => {
  const user = userEvent.setup();
  render(
    <Provider store={configureStore({ reducer: { user: userReducer } })}>
      <Home />
    </Provider>,
  );

  await user.click(screen.getByRole("button", { name: "Register" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Register" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByLabelText("Username")).toBeInTheDocument();
  expect(screen.getByLabelText("Password")).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Log in" }));

  expect(
    screen.getByRole("heading", { level: 1, name: "Log in" }),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Email or username")).toBeInTheDocument();
});
