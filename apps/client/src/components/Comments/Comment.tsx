import { Comment as IComment } from "@/types/comment";
import {
  ForwardedRef,
  forwardRef,
  ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import ExportContentPlugin, {
  ExportContentRefData,
} from "../RichEditor/plugins/ExportContentPlugin";
import RichEditor from "../RichEditor/RichEditor";
import styles from "./Comment.module.scss";
import { $getRoot, LexicalEditor, SKIP_DOM_SELECTION_TAG } from "lexical";
import richEditorStyles from "../RichEditor/RichEditor.module.scss";

interface Props {
  commentData?: IComment;
  isEditable?: boolean;
  isOwn?: boolean;
  label?: string;
  actions?: ReactNode;
}

function CommentPlaceholder() {
  return (
    <div className={richEditorStyles.placeholder}>Add your comment here...</div>
  );
}

export interface CommentRef {
  getContent: () => string;
  clearContent: () => void;
  getEditor: () => LexicalEditor | undefined;
}

function Comment(props: Props, ref: ForwardedRef<CommentRef>) {
  const { commentData, isOwn, label, actions } = props;

  const isEditable = !!props.isEditable;

  const exportEditorContentRef = useRef<ExportContentRefData>(null);

  useEffect(() => {
    if (!commentData?.content) {
      return;
    }

    const editor = exportEditorContentRef.current?.getEditor();
    editor?.setEditorState(editor.parseEditorState(commentData.content));
  }, [commentData?.content]);

  const getContent = () => {
    const editor = exportEditorContentRef.current?.getEditor();
    if (!editor) {
      return "";
    }

    return JSON.stringify(editor.getEditorState());
  };

  const clearContent = () => {
    const editor = exportEditorContentRef.current?.getEditor();
    if (!editor) {
      return;
    }

    const isFocused = !!editor
      .getRootElement()
      ?.contains(document.activeElement);

    editor.update(
      () => {
        $getRoot().clear();
      },
      { tag: isFocused ? undefined : SKIP_DOM_SELECTION_TAG },
    );
  };

  const getEditor = () => {
    const editor = exportEditorContentRef.current?.getEditor();
    return editor;
  };

  useImperativeHandle(
    ref,
    () => ({
      getContent,
      clearContent,
      getEditor,
    }),
    [],
  );

  return (
    <div>
      {commentData && !isEditable ? (
        <div className={styles.header}>
          <div className={styles.meta}>
            <span className={styles.author}>
              {commentData.commenterUsername}
              {isOwn ? " (you)" : ""}
            </span>
            <time dateTime={commentData.createdAt}>
              {commentData.createdAt}
            </time>
            <span>Edited</span>
          </div>
          {actions}
        </div>
      ) : null}

      {isEditable && label ? <p className={styles.label}>{label}</p> : null}

      <RichEditor
        placeholder={<CommentPlaceholder />}
        label={label}
        containerClassName={isEditable ? undefined : styles.readOnly}
        configOptions={{
          editable: isEditable,
          editorState: commentData?.content,
        }}
        additionalPlugins={<ExportContentPlugin ref={exportEditorContentRef} />}
      />
    </div>
  );
}

export default forwardRef(Comment);
