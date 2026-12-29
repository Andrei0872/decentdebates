import { TOGGLE_LINK_COMMAND } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelection, $isRangeSelection } from "lexical";
import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { TextField } from "@/components/ui/TextField/TextField";
import buttonStyles from "@/styles/shared/button.module.scss";
import styles from "./LinkEditorPlugin.module.scss";
import { $getSelectedLink } from "./selection";

export default function LinkEditorPlugin() {
  const [editor] = useLexicalComposerContext();
  const inputRef = useRef<HTMLInputElement>(null);
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  const isEditing = draftUrl !== null;

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) {
          return;
        }
        setLinkUrl($getSelectedLink(selection)?.getURL() ?? null);
        setDraftUrl(null);
      });
    });
  }, [editor]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
    }
  }, [isEditing]);

  if (linkUrl === null) {
    return null;
  }

  const stopEditing = () => {
    setDraftUrl(null);
    editor.focus();
  };

  const save = () => {
    if (draftUrl) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, draftUrl);
    }
    stopEditing();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      stopEditing();
    }
  };

  return (
    <div className={styles.linkEditor} role="group" aria-label="Selected link">
      {isEditing ? (
        <>
          <TextField
            ref={inputRef}
            className={styles.field}
            label="Link address"
            inputMode="url"
            value={draftUrl}
            onChange={(event) => setDraftUrl(event.target.value)}
            onKeyDown={onKeyDown}
          />
          <button type="button" className={buttonStyles.button} onClick={save}>
            Save link
          </button>
        </>
      ) : (
        <>
          <a
            className={styles.address}
            href={linkUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {linkUrl}
          </a>
          <button
            type="button"
            className={buttonStyles.button}
            onClick={() => setDraftUrl(linkUrl)}
          >
            Edit link
          </button>
        </>
      )}
    </div>
  );
}
