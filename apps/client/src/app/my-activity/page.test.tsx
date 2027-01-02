import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchUserActivity } from "@/utils/api/user";
import MyActivity from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));

vi.mock("@/components/Layout/Layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@/utils/api/user", () => ({ fetchUserActivity: vi.fn() }));

describe("MyActivity", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows an error instead of an empty activity when the load fails", async () => {
    vi.mocked(fetchUserActivity).mockRejectedValueOnce(new Error("Failed"));
    render(<MyActivity />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load your activity. Please reload the page.",
    );
    expect(screen.queryByText("Nothing here yet.")).not.toBeInTheDocument();
  });
});
