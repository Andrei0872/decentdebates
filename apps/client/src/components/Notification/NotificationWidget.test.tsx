import { NotificationEvents } from "@decentdebates/shared-types";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Notification } from "@/types/notification";
import { fetchNotifications } from "@/utils/api/notification";
import NotificationWidget from "./NotificationWidget";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

vi.mock("@/env", () => ({
  env: { NEXT_PUBLIC_API_SERVER_URL: "http://api.test" },
}));

vi.mock("@/utils/api/notification", () => ({ fetchNotifications: vi.fn() }));

vi.mock("../RichEditor/RichEditor", () => ({ default: () => null }));

const notification: Notification = {
  id: 1,
  title: "Debate approved",
  content: "",
  recipientId: 1,
  notificationEvent: NotificationEvents.DEBATE,
  isRead: false,
  isMerelyRead: true,
};

const LOAD_ERROR =
  "Couldn't load notifications. Close and reopen this panel to try again.";

describe("NotificationWidget", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal(
      "EventSource",
      class {
        addEventListener() {}
        removeEventListener() {}
        close() {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows an error when the load fails and retries when reopened", async () => {
    const user = userEvent.setup();
    vi.mocked(fetchNotifications)
      .mockRejectedValueOnce(new Error("Failed"))
      .mockResolvedValueOnce({ notifications: [notification] });
    render(<NotificationWidget />);
    const trigger = screen.getByRole("button", { name: "Notifications" });

    await user.click(trigger);

    expect(await screen.findByText(LOAD_ERROR)).toBeInTheDocument();
    expect(
      screen.queryByText("Loading notifications…"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("No notifications.")).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await user.click(trigger);

    expect(await screen.findByText("Debate approved")).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR)).not.toBeInTheDocument();
  });
});
