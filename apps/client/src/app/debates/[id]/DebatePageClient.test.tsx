import { configureStore } from "@reduxjs/toolkit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster } from "@/components/ui/Toast/Toaster";
import {
  ArgumentType,
  CurrentDebate,
  debatesSlice,
} from "@/store/slices/debates.slice";
import { moderatorSlice } from "@/store/slices/moderator.slice";
import { userReducer } from "@/store/slices/user.slice";
import { fetchArgument } from "@/utils/api/debate";
import { DebatePageClient } from "./DebatePageClient";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "1" }),
  usePathname: () => "/debates/1",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/utils/api/debate", () => ({ fetchArgument: vi.fn() }));

const debateInfo: CurrentDebate = {
  metadata: { debateId: 1, debateTitle: "A debate" },
  args: [
    {
      argumentId: 5,
      title: "An argument",
      argumentType: ArgumentType.PRO,
      username: "author",
    } as CurrentDebate["args"][number],
  ],
};

describe("DebatePageClient", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows an error and keeps the argument collapsed when it can't be loaded", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchArgument).mockRejectedValueOnce(new Error("Failed"));
    const store = configureStore({
      reducer: {
        user: userReducer,
        [debatesSlice.name]: debatesSlice.reducer,
        [moderatorSlice.name]: moderatorSlice.reducer,
      },
    });
    render(
      <Provider store={store}>
        <Toaster>
          <DebatePageClient debateInfo={debateInfo} />
        </Toaster>
      </Provider>,
    );

    const toggle = screen.getByRole("button", { name: "An argument" });
    await user.click(toggle);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load the argument. Please try again.",
    );
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
