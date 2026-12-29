import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { $selectAll } from "lexical";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import ExportContentPlugin, {
  ExportContentRefData,
} from "./plugins/ExportContentPlugin";
import RichEditor from "./RichEditor";

const contentWith = (...children: object[]) =>
  JSON.stringify({
    root: {
      type: "root",
      version: 1,
      direction: null,
      format: "",
      indent: 0,
      children: [
        {
          type: "paragraph",
          version: 1,
          direction: null,
          format: "",
          indent: 0,
          textFormat: 0,
          textStyle: "",
          children,
        },
      ],
    },
  });

const textNode = (text: string) => ({
  type: "text",
  version: 1,
  detail: 0,
  format: 0,
  mode: "normal",
  style: "",
  text,
});

const linkNode = (url: string, text: string) => ({
  type: "link",
  version: 1,
  direction: null,
  format: "",
  indent: 0,
  rel: "noreferrer",
  target: null,
  title: null,
  url,
  children: [textNode(text)],
});

const renderEditor = async (editorState?: string) => {
  const exportRef = createRef<ExportContentRefData>();
  render(
    <RichEditor
      additionalPlugins={<ExportContentPlugin ref={exportRef} />}
      label="Your argument"
      configOptions={editorState ? { editorState } : undefined}
    />,
  );
  const textbox = screen.getByRole("textbox", { name: "Your argument" });
  await waitFor(() => expect(textbox).toHaveFocus());
  const selectAll = () =>
    act(() => exportRef.current!.getEditor().update(() => void $selectAll()));
  return { textbox, selectAll };
};

describe("RichEditor", () => {
  it("is a single tab stop with arrow-key movement in the toolbar", async () => {
    const user = userEvent.setup();
    await renderEditor();
    const toolbar = screen.getByRole("toolbar", { name: "Text formatting" });

    act(() => screen.getByRole("button", { name: "Bold" }).focus());
    await user.keyboard("{ArrowRight}");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Italic" })).toHaveFocus(),
    );
    expect(toolbar.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });

  it("shows which text formats are on", async () => {
    const user = userEvent.setup();
    const { selectAll } = await renderEditor(contentWith(textNode("Hello")));
    const bold = screen.getByRole("button", { name: "Bold" });
    selectAll();
    expect(bold).toHaveAttribute("aria-pressed", "false");

    act(() => bold.focus());
    await user.keyboard("{Enter}");

    await waitFor(() => expect(bold).toHaveAttribute("aria-pressed", "true"));
  });

  it("changes the text style from the keyboard and returns to the text", async () => {
    const user = userEvent.setup();
    const { textbox } = await renderEditor(contentWith(textNode("Hello")));

    act(() =>
      screen.getByRole("button", { name: "Text style: Normal" }).focus(),
    );
    await user.keyboard("{Enter}");
    const item = await screen.findByRole("menuitemradio", {
      name: "Large Heading",
    });
    expect(
      screen.getByRole("menuitemradio", { name: "Normal" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(item).toHaveFocus());
    await user.keyboard("{Enter}");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Hello" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Text style: Large Heading" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(textbox).toHaveFocus());
  });

  it("edits the address of the selected link", async () => {
    const user = userEvent.setup();
    await renderEditor(contentWith(linkNode("https://old.example", "source")));

    await user.click(await screen.findByRole("button", { name: "Edit link" }));
    const address = screen.getByRole("textbox", { name: "Link address" });
    expect(address).toHaveFocus();
    await user.clear(address);
    await user.type(address, "https://new.example{Enter}");

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "source" })).toHaveAttribute(
        "href",
        "https://new.example",
      ),
    );
    expect(
      screen.queryByRole("textbox", { name: "Link address" }),
    ).not.toBeInTheDocument();
  });

  it("has no toolbar or textbox when read-only", () => {
    render(
      <RichEditor
        configOptions={{
          editable: false,
          editorState: contentWith(textNode("Hello")),
        }}
      />,
    );

    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
