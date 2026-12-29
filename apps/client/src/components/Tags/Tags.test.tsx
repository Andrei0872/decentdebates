import { createRef, useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "../ui/Dialog/Dialog";
import Tags, { TagsRef } from "./Tags";

const policy = { id: 1, name: "policy" };
const Economy = { id: 2, name: "Economy" };
const health = { id: 3, name: "health policy" };
const debateTags = [policy, Economy, health];

const setup = (props: { canCreateTags?: boolean; label?: string } = {}) => {
  const user = userEvent.setup();
  const ref = createRef<TagsRef>();
  const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
  render(
    <form onSubmit={onSubmit}>
      <Tags ref={ref} debateTags={debateTags} {...props} />
      <button type="submit">Submit</button>
    </form>,
  );
  return {
    user,
    onSubmit,
    input: screen.getByRole("combobox", { name: props.label ?? "Tags" }),
    getSelected: () => ref.current!.getSelectedTags(),
  };
};

const optionNames = () =>
  screen.queryAllByRole("option").map((option) => option.textContent);

describe("Tags", () => {
  it("connects a custom label to the input", () => {
    const { input } = setup({ label: "Topics" });

    expect(input).toBeVisible();
  });

  it("selects several tags from the keyboard and resets the query", async () => {
    const { user, input, getSelected } = setup();

    await user.tab();
    expect(input).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    await user.keyboard("econ{Enter}");

    expect(getSelected()).toEqual({
      tags: [policy, Economy],
      createdTags: [],
    });
    expect(input).toHaveValue("");
    expect(optionNames()).toEqual(["policy", "Economy", "health policy"]);
    expect(screen.getByRole("option", { name: "Economy" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("doesn't change the selection when Enter is pressed again", async () => {
    const { user, input, getSelected } = setup({ canCreateTags: true });

    await user.type(input, "econ{Enter}{Enter}{Enter}");

    expect(getSelected().tags).toEqual([Economy]);
  });

  it("filters by any part of the name, ignoring case", async () => {
    const { user, input } = setup();

    await user.type(input, "POL");

    expect(optionNames()).toEqual(["policy", "health policy"]);
  });

  it("says when nothing matches and doesn't offer creation by default", async () => {
    const { user, input, getSelected } = setup();

    await user.type(input, "housing");

    expect(await screen.findByText("No matching tags")).toBeVisible();
    expect(optionNames()).toEqual([]);
    await user.keyboard("{Enter}");
    expect(getSelected()).toEqual({ tags: [], createdTags: [] });
  });

  it("removes a single tag with its button", async () => {
    const { user, input, getSelected } = setup();
    await user.type(input, "econ{Enter}health{Enter}");

    await user.click(screen.getByRole("button", { name: "Remove Economy" }));

    expect(getSelected().tags).toEqual([health]);
    expect(
      screen.queryByRole("button", { name: "Remove Economy" }),
    ).not.toBeInTheDocument();
  });

  it("removes a tag from the keyboard", async () => {
    const { user, input, getSelected } = setup();
    await user.type(input, "econ{Enter}health{Enter}");

    await user.keyboard("{ArrowLeft}{ArrowLeft}{Delete}");

    expect(getSelected().tags).toEqual([health]);
  });

  it("creates a tag from the keyboard and returns it by name", async () => {
    const { user, input, getSelected } = setup({ canCreateTags: true });

    await user.type(input, "  Housing {Enter}");

    expect(getSelected()).toEqual({ tags: [], createdTags: ["Housing"] });
    expect(input).toHaveValue("");
    expect(
      screen.getByRole("group", { name: "Housing, new tag" }),
    ).toHaveTextContent("New");
    expect(
      screen.getAllByRole("status").map((status) => status.textContent),
    ).toContain("Added new tag Housing");
  });

  it("offers creation after partial matches", async () => {
    const { user, input, getSelected } = setup({ canCreateTags: true });

    await user.type(input, "pol");
    expect(optionNames()).toEqual(["policy", "health policy", 'Create "pol"']);
    await user.click(screen.getByRole("option", { name: 'Create "pol"' }));

    expect(getSelected().createdTags).toEqual(["pol"]);
  });

  it("doesn't offer to create a tag that exists or was just created", async () => {
    const { user, input } = setup({ canCreateTags: true });

    await user.type(input, " ECONOMY ");
    expect(optionNames()).toEqual(["Economy"]);

    await user.clear(input);
    await user.type(input, "Housing{Enter}housing");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(
      screen.queryByRole("option", { name: /^Create/ }),
    ).not.toBeInTheDocument();
  });

  it("clears everything from the keyboard and restores the original list", async () => {
    const { user, input, getSelected } = setup({ canCreateTags: true });
    await user.type(input, "econ{Enter}Housing{Enter}");

    await user.tab();
    expect(
      screen.getByRole("button", { name: "Clear all tags" }),
    ).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(getSelected()).toEqual({ tags: [], createdTags: [] });
    expect(input).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(optionNames()).toEqual(["policy", "Economy", "health policy"]);
  });

  it("never submits the surrounding form with Enter", async () => {
    const { user, input, onSubmit } = setup({ canCreateTags: true });

    await user.type(input, "{Enter}econ{Enter}{Escape}{Enter}");

    expect(onSubmit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("closes the list, then the dialog, with Escape and keeps the selection", async () => {
    const user = userEvent.setup();
    const ref = createRef<TagsRef>();
    function Example() {
      const [open, setOpen] = useState(true);
      return (
        <Dialog open={open} onOpenChange={setOpen} title="Start a debate">
          <Tags ref={ref} debateTags={debateTags} />
        </Dialog>
      );
    }
    render(<Example />);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("combobox"), "econ{Enter}");
    expect(screen.getByRole("listbox")).toBeVisible();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
    expect(dialog).toBeInTheDocument();
    expect(ref.current!.getSelectedTags().tags).toEqual([Economy]);

    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });
});
