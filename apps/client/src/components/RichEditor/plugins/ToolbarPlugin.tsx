import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Menu } from "@base-ui/react/menu";
import { Toolbar } from "@base-ui/react/toolbar";
import {
  Bold,
  Check,
  ChevronDown,
  Italic,
  Link,
  Redo2,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  Underline,
  Undo2,
} from "lucide-react";
import {
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  REDO_COMMAND,
  UNDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  $getSelection,
  $isRangeSelection,
  $createParagraphNode,
  ElementFormatType,
  ElementNode,
  TextFormatType,
} from "lexical";
import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { $wrapNodes } from "@lexical/selection";
import { $getNearestNodeOfType, mergeRegister } from "@lexical/utils";
import {
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
  $isListNode,
  ListNode,
} from "@lexical/list";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
} from "@lexical/rich-text";
import { $getSelectedLink } from "./selection";
import styles from "./ToolbarPlugin.module.scss";

const ICON_SIZE = 18;

const blockTypeToBlockName = {
  code: "Code Block",
  h1: "Large Heading",
  h2: "Small Heading",
  h3: "Heading",
  h4: "Heading",
  h5: "Heading",
  ol: "Numbered List",
  paragraph: "Normal",
  quote: "Quote",
  ul: "Bulleted List",
} as const;
type BlockType = keyof typeof blockTypeToBlockName;

const selectableBlockTypes = [
  "paragraph",
  "h1",
  "h2",
  "ul",
  "ol",
  "quote",
] as const satisfies BlockType[];
type SelectableBlockType = (typeof selectableBlockTypes)[number];

const textFormats: {
  format: TextFormatType;
  label: string;
  icon: ReactNode;
}[] = [
  {
    format: "bold",
    label: "Bold",
    icon: <Bold aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "italic",
    label: "Italic",
    icon: <Italic aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "underline",
    label: "Underline",
    icon: <Underline aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "strikethrough",
    label: "Strikethrough",
    icon: <Strikethrough aria-hidden size={ICON_SIZE} />,
  },
];

const alignments: {
  format: ElementFormatType;
  label: string;
  icon: ReactNode;
}[] = [
  {
    format: "left",
    label: "Align left",
    icon: <TextAlignStart aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "center",
    label: "Align center",
    icon: <TextAlignCenter aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "right",
    label: "Align right",
    icon: <TextAlignEnd aria-hidden size={ICON_SIZE} />,
  },
  {
    format: "justify",
    label: "Justify",
    icon: <TextAlignJustify aria-hidden size={ICON_SIZE} />,
  },
];

interface BlockTypeMenuProps {
  blockType: BlockType;
}
function BlockTypeMenu({ blockType }: BlockTypeMenuProps) {
  const [editor] = useLexicalComposerContext();
  const isItemChosenRef = useRef(false);

  const wrapSelection = (createNode: () => ElementNode) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $wrapNodes(selection, createNode);
      }
    });
  };

  const applyBlockType = (type: SelectableBlockType) => {
    isItemChosenRef.current = true;

    if (type === blockType) {
      if (type === "ul" || type === "ol") {
        editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
      }
      return;
    }

    switch (type) {
      case "paragraph":
        return wrapSelection($createParagraphNode);
      case "h1":
      case "h2":
        return wrapSelection(() => $createHeadingNode(type));
      case "quote":
        return wrapSelection($createQuoteNode);
      case "ul":
        editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
        return;
      case "ol":
        editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
        return;
    }
  };

  return (
    <Menu.Root
      onOpenChange={(isOpen) => {
        if (isOpen) {
          isItemChosenRef.current = false;
        }
      }}
    >
      <Toolbar.Button
        render={<Menu.Trigger />}
        className={`${styles.button} ${styles.blockType}`}
        aria-label={`Text style: ${blockTypeToBlockName[blockType]}`}
      >
        <span className={styles.blockTypeName}>
          {blockTypeToBlockName[blockType]}
        </span>
        <ChevronDown aria-hidden size={ICON_SIZE} />
      </Toolbar.Button>
      <Menu.Portal>
        <Menu.Positioner
          className={styles.positioner}
          sideOffset={4}
          align="start"
        >
          <Menu.Popup
            className={styles.popup}
            finalFocus={() =>
              isItemChosenRef.current ? editor.getRootElement() : true
            }
          >
            <Menu.RadioGroup value={blockType}>
              {selectableBlockTypes.map((type) => (
                <Menu.RadioItem
                  key={type}
                  value={type}
                  className={styles.item}
                  closeOnClick
                  onClick={() => applyBlockType(type)}
                >
                  {blockTypeToBlockName[type]}
                  <Menu.RadioItemIndicator>
                    <Check aria-hidden size={ICON_SIZE} />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export default function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [blockType, setBlockType] = useState<BlockType>("paragraph");
  const [isLink, setIsLink] = useState(false);
  const [activeFormats, setActiveFormats] = useState<TextFormatType[]>([]);

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) {
      return;
    }

    const anchorNode = selection.anchor.getNode();
    const element =
      anchorNode.getKey() === "root"
        ? anchorNode
        : anchorNode.getTopLevelElementOrThrow();
    if (editor.getElementByKey(element.getKey()) !== null) {
      if ($isListNode(element)) {
        const parentList = $getNearestNodeOfType(anchorNode, ListNode);
        setBlockType((parentList ?? element).getTag());
      } else {
        const type = $isHeadingNode(element)
          ? element.getTag()
          : element.getType();
        if (Object.hasOwn(blockTypeToBlockName, type)) {
          setBlockType(type as BlockType);
        }
      }
    }

    setActiveFormats(
      textFormats
        .map(({ format }) => format)
        .filter((format) => selection.hasFormat(format)),
    );
    setIsLink($getSelectedLink(selection) !== null);
  }, [editor]);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(() => {
        editor.read(updateToolbar);
      }),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          updateToolbar();
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        CAN_UNDO_COMMAND,
        (payload) => {
          setCanUndo(payload);
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerCommand(
        CAN_REDO_COMMAND,
        (payload) => {
          setCanRedo(payload);
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor, updateToolbar]);

  return (
    <Toolbar.Root className={styles.toolbar} aria-label="Text formatting">
      <Toolbar.Group className={styles.group} aria-label="History">
        <Toolbar.Button
          className={styles.button}
          aria-label="Undo"
          disabled={!canUndo}
          onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
        >
          <Undo2 aria-hidden size={ICON_SIZE} />
        </Toolbar.Button>
        <Toolbar.Button
          className={styles.button}
          aria-label="Redo"
          disabled={!canRedo}
          onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
        >
          <Redo2 aria-hidden size={ICON_SIZE} />
        </Toolbar.Button>
      </Toolbar.Group>

      <BlockTypeMenu blockType={blockType} />

      <Toolbar.Group className={styles.group} aria-label="Text format">
        {textFormats.map(({ format, label, icon }) => (
          <Toolbar.Button
            key={format}
            className={styles.button}
            aria-label={label}
            aria-pressed={activeFormats.includes(format)}
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)}
          >
            {icon}
          </Toolbar.Button>
        ))}
        <Toolbar.Button
          className={styles.button}
          aria-label="Link"
          aria-pressed={isLink}
          onClick={() =>
            editor.dispatchCommand(
              TOGGLE_LINK_COMMAND,
              isLink ? null : "https://",
            )
          }
        >
          <Link aria-hidden size={ICON_SIZE} />
        </Toolbar.Button>
      </Toolbar.Group>

      <Toolbar.Group className={styles.group} aria-label="Alignment">
        {alignments.map(({ format, label, icon }) => (
          <Toolbar.Button
            key={format}
            className={styles.button}
            aria-label={label}
            onClick={() =>
              editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, format)
            }
          >
            {icon}
          </Toolbar.Button>
        ))}
      </Toolbar.Group>
    </Toolbar.Root>
  );
}
