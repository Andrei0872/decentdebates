import { ComponentProps } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Comment } from "@/types/comment";
import CommentsSection from "./CommentsSection";

const createContent = (text: string) =>
  JSON.stringify({
    root: {
      children: [
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text,
              type: "text",
              version: 1,
            },
          ],
          direction: null,
          format: "",
          indent: 0,
          type: "paragraph",
          version: 1,
        },
      ],
      direction: null,
      format: "",
      indent: 0,
      type: "root",
      version: 1,
    },
  });

const createComment = (
  commentId: number,
  commenterId: number,
  commenterUsername: string,
  text: string,
): Comment => ({
  commentId,
  commenterId,
  commenterUsername,
  content: createContent(text),
  createdAt: "2026-03-23T11:40:00.000Z",
  modifiedAt: "2026-03-23T11:40:00.000Z",
});

const own = createComment(1, 10, "ana", "My comment");
const other = createComment(2, 20, "bob", "Their comment");

const setup = (overrides: Partial<ComponentProps<typeof CommentsSection>>) => {
  const props = {
    comments: [own, other],
    latestComment: null,
    currentUserId: 10,
    canAddComments: true,
    onAdd: vi.fn(),
    onSave: vi.fn(),
    ...overrides,
  };
  const { rerender } = render(<CommentsSection {...props} />);
  return {
    user: userEvent.setup(),
    props,
    update: (changes: Partial<typeof props>) =>
      rerender(<CommentsSection {...props} {...changes} />),
  };
};

const startEditing = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    screen.getByRole("button", { name: /^Actions for your comment/ }),
  );
  await user.click(
    await screen.findByRole("menuitem", { name: "Edit comment" }),
  );
};

describe("CommentsSection", () => {
  it("offers actions only on the current user's comments", () => {
    setup({});

    const [ownItem, otherItem] = screen.getAllByRole("listitem");
    expect(within(ownItem).getByText("ana (you)")).toBeVisible();
    expect(within(ownItem).getByRole("button")).toBeVisible();
    expect(within(otherItem).queryByRole("button")).not.toBeInTheDocument();
  });

  it("has a named comment box only when comments can be added", () => {
    const { update } = setup({});
    expect(
      screen.getByRole("textbox", { name: "Add a comment" }),
    ).toBeVisible();

    update({ canAddComments: false });

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add comment" }),
    ).not.toBeInTheDocument();
  });

  it("saves an edited comment and returns focus to it", async () => {
    const onSave = vi.fn(
      (_comment: Comment, _content: string, onDone: () => void) => onDone(),
    );
    const { user } = setup({ onSave });

    await startEditing(user);
    expect(
      await screen.findByRole("textbox", { name: "Edit your comment" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Add comment" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Save edits" }));

    expect(onSave).toHaveBeenCalledWith(
      own,
      expect.stringContaining("My comment"),
      expect.any(Function),
    );
    expect(
      screen.queryByRole("textbox", { name: "Edit your comment" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[0]).toHaveFocus();
  });

  it("leaves edit mode without saving when cancelled", async () => {
    const { user, props } = setup({});

    await startEditing(user);
    await user.click(
      await screen.findByRole("button", { name: "Cancel edits" }),
    );

    expect(props.onSave).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("textbox", { name: "Edit your comment" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("My comment")).toBeVisible();
  });

  it("announces a new comment without moving focus", async () => {
    const { update } = setup({ comments: [own] });
    const menuButton = screen.getByRole("button", {
      name: /^Actions for your comment/,
    });
    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "Add a comment" }),
      ).toHaveFocus(),
    );
    menuButton.focus();

    update({ comments: [own, other], latestComment: other });

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "New comment from bob",
      ),
    );
    expect(menuButton).toHaveFocus();
  });
});
