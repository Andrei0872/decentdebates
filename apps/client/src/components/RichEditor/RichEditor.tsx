import styles from "./RichEditor.module.scss";
import {
  InitialConfigType,
  LexicalComposer,
} from "@lexical/react/LexicalComposer";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { editorConfig } from "./config";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import LinkEditorPlugin from "./plugins/LinkEditorPlugin";
import ToolbarPlugin from "./plugins/ToolbarPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { AutoFocusPlugin } from "@lexical/react/LexicalAutoFocusPlugin";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { TRANSFORMERS } from "@lexical/markdown";
import { ReactNode } from "react";

function Placeholder() {
  return (
    <div className={styles.placeholder}>Describe your argument here...</div>
  );
}

const readOnlyAttributes = {
  role: "presentation",
  "aria-readonly": undefined,
  "aria-autocomplete": undefined,
};

interface Props {
  additionalPlugins?: ReactNode;
  configOptions?: Partial<InitialConfigType>;
  containerClassName?: string;
  placeholder?: JSX.Element;
  label?: string;
}
function RichEditor(props: Props) {
  const isEditable = (props.configOptions?.editable ?? true) === true;

  return (
    <LexicalComposer
      initialConfig={{ ...editorConfig, ...props.configOptions }}
    >
      <div className={`${styles.container} ${props.containerClassName ?? ""}`}>
        {isEditable ? <ToolbarPlugin /> : null}
        <div className={styles.inner}>
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className={styles.input}
                {...(isEditable
                  ? { ariaLabel: props.label ?? "Text", ariaMultiline: true }
                  : readOnlyAttributes)}
              />
            }
            placeholder={props.placeholder ?? <Placeholder />}
            ErrorBoundary={LexicalErrorBoundary}
          />
          {isEditable ? <AutoFocusPlugin /> : null}
          <ListPlugin />
          <HistoryPlugin />
          <LinkPlugin />
          <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
          {props.additionalPlugins || null}
        </div>
        {isEditable ? <LinkEditorPlugin /> : null}
      </div>
    </LexicalComposer>
  );
}

export default RichEditor;
