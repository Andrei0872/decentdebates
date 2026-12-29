import { ActivityTypes, CardTypes, UserActivityArgument } from "@/types/user";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArgumentCard from "./ArgumentCard";

const argument: UserActivityArgument = {
  argumentId: 7,
  argumentTitle: "Quieter streets",
  argumentType: "PRO",
  argumentIsDraft: false,
  boardList: "IN REVIEW",
  debateTitle: "Car-free city centres",
  debateId: 3,
  cardType: CardTypes.ARGUMENT,
  moderatorUsername: "mod",
  activityList: ActivityTypes.ONGOING,
  ticketId: 12,
};

describe("ArgumentCard", () => {
  it("links a submitted argument to its review", () => {
    render(<ArgumentCard cardData={argument} />);

    expect(
      screen.getByRole("link", { name: "Quieter streets" }),
    ).toHaveAttribute("href", "/review/argument/12");
    expect(screen.getByText("In review")).toBeInTheDocument();
    expect(screen.getByText("For")).toBeInTheDocument();
  });

  it("links a draft to the editor", () => {
    render(
      <ArgumentCard
        cardData={{ ...argument, argumentIsDraft: true, boardList: "" }}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Quieter streets" }),
    ).toHaveAttribute("href", "/debates/3/new-argument?draftId=7");
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.queryByText(/Moderator/)).not.toBeInTheDocument();
  });
});
