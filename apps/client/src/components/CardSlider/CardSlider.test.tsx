import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CardSlider from "./CardSlider";

const renderSlider = (scrollWidth: number) => {
  render(
    <CardSlider itemsLabel="ongoing items">
      <a href="/one">One</a>
      <a href="/two">Two</a>
    </CardSlider>,
  );
  const list = screen.getByRole("list");
  const scrollBy = vi.fn();
  Object.defineProperties(list, {
    clientWidth: { value: 300 },
    scrollWidth: { value: scrollWidth },
    scrollLeft: { value: 0, writable: true },
    scrollBy: { value: scrollBy },
  });
  fireEvent(window, new Event("resize"));

  return { list, scrollBy };
};

describe("CardSlider", () => {
  it("disables each button at its end of the list", () => {
    const { list } = renderSlider(900);
    const previous = screen.getByRole("button", {
      name: "Previous ongoing items",
    });
    const next = screen.getByRole("button", { name: "Next ongoing items" });

    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveAttribute("aria-disabled", "false");

    list.scrollLeft = 300;
    fireEvent.scroll(list);
    expect(previous).toHaveAttribute("aria-disabled", "false");
    expect(next).toHaveAttribute("aria-disabled", "false");

    list.scrollLeft = 599.5;
    fireEvent.scroll(list);
    expect(previous).toHaveAttribute("aria-disabled", "false");
    expect(next).toHaveAttribute("aria-disabled", "true");
  });

  it("scrolls from the keyboard, but not past the end", async () => {
    const user = userEvent.setup();
    const { scrollBy } = renderSlider(900);

    screen.getByRole("button", { name: "Previous ongoing items" }).focus();
    await user.keyboard("{Enter}");
    expect(scrollBy).not.toHaveBeenCalled();

    await user.tab();
    await user.keyboard("{Enter}");
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ left: 300 });
  });

  it("has no buttons when everything fits", () => {
    renderSlider(300);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
