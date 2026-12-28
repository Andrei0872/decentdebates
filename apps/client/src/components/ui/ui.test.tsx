import { useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SimpleCollapse from "../SimpleCollapse/SimpleCollapse";
import { Dialog } from "./Dialog/Dialog";
import { Menu } from "./Menu/Menu";
import { TextField } from "./TextField/TextField";
import { toast } from "./Toast/toast";
import { Toaster } from "./Toast/Toaster";

describe("Menu", () => {
  const renderMenu = () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <Menu
        label="Actions for my argument"
        items={[
          { label: "Edit", onSelect: onEdit },
          { label: "Delete", onSelect: onDelete, disabled: true },
        ]}
      />,
    );
    return { onEdit, onDelete };
  };

  it("runs an action from the keyboard and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const { onEdit } = renderMenu();
    const trigger = screen.getByRole("button", {
      name: "Actions for my argument",
    });

    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}");
    const edit = await screen.findByRole("menuitem", { name: "Edit" });
    await waitFor(() => expect(edit).toHaveFocus());
    await user.keyboard("{Enter}");

    expect(onEdit).toHaveBeenCalledOnce();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("doesn't run a disabled action", async () => {
    const user = userEvent.setup();
    const { onDelete } = renderMenu();

    await user.click(screen.getByRole("button"));
    const item = await screen.findByRole("menuitem", { name: "Delete" });
    await user.click(item, { pointerEventsCheck: 0 });

    expect(onDelete).not.toHaveBeenCalled();
  });
});

describe("Dialog", () => {
  function Example() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        <Dialog open={open} onOpenChange={setOpen} title="Start a debate">
          <p>Content</p>
        </Dialog>
      </>
    );
  }

  it("is named by its title, closes on Escape and restores focus", async () => {
    const user = userEvent.setup();
    render(<Example />);
    const opener = screen.getByRole("button", { name: "Open" });

    await user.click(opener);
    expect(
      await screen.findByRole("dialog", { name: "Start a debate" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

describe("TextField", () => {
  it("connects its label, hint and error to the input", () => {
    render(
      <TextField label="Title" hint="80 characters" error="Enter a title" />,
    );
    const input = screen.getByLabelText("Title");

    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription("80 characters Enter a title");
  });
});

describe("toast", () => {
  it("shows a message that can be dismissed", async () => {
    const user = userEvent.setup();
    render(<Toaster>{null}</Toaster>);

    act(() => toast.success("Draft saved"));
    expect(await screen.findByText("Draft saved")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Dismiss"));

    await waitFor(() =>
      expect(screen.queryByText("Draft saved")).not.toBeInTheDocument(),
    );
  });
});

describe("SimpleCollapse", () => {
  it("announces whether it is open and reports changes", async () => {
    const user = userEvent.setup();
    const expandChange = vi.fn();
    render(
      <SimpleCollapse header="Tags" expandChange={expandChange}>
        Content
      </SimpleCollapse>,
    );
    const trigger = screen.getByRole("button", { name: "Tags" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(expandChange).toHaveBeenCalledWith(true);
  });
});
