import { Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Menu } from "@/components/ui/Menu/Menu";
import buttonStyles from "@/styles/shared/button.module.scss";
import { Comment as IComment } from "@/types/comment";
import Comment, { CommentRef } from "./Comment";
import styles from "./CommentsSection.module.scss";

interface Props {
  comments: IComment[];
  latestComment: IComment | null;
  currentUserId?: number;
  canAddComments: boolean;
  onAdd: (content: string) => void;
  onSave: (comment: IComment, content: string, onDone: () => void) => void;
}

function CommentsSection(props: Props) {
  const {
    comments,
    latestComment,
    currentUserId,
    canAddComments,
    onAdd,
    onSave,
  } = props;

  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);

  const editableCommentRef = useRef<CommentRef | null>(null);
  const editedItemRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (latestComment) {
      editableCommentRef.current?.clearContent();
    }
  }, [latestComment]);

  useEffect(() => {
    if (editingCommentId) {
      editableCommentRef.current?.getEditor()?.setEditable(true);
    }
  }, [editingCommentId]);

  const stopEditing = () => {
    const item = editedItemRef.current;
    if (item?.contains(document.activeElement)) {
      item.focus();
    }

    editableCommentRef.current?.getEditor()?.setEditable(false);
    setEditingCommentId(null);
  };

  const cancelEditing = (comment: IComment) => {
    const editor = editableCommentRef.current?.getEditor();
    if (!editor) {
      return;
    }

    editor.setEditorState(editor.parseEditorState(comment.content));
    stopEditing();
  };

  const saveEdits = (comment: IComment) => {
    const content = editableCommentRef.current?.getContent();
    if (content) {
      onSave(comment, content, stopEditing);
    }
  };

  const addComment = () => {
    const content = editableCommentRef.current?.getContent();
    if (content) {
      onAdd(content);
    }
  };

  return (
    <section className={styles.section} aria-labelledby="comments-title">
      <h2 id="comments-title" className={styles.title}>
        Comments
      </h2>

      <div role="status" className={styles.announcement}>
        {latestComment ? (
          <p key={latestComment.commentId}>
            {latestComment.commenterId === currentUserId
              ? "Comment added"
              : `New comment from ${latestComment.commenterUsername}`}
          </p>
        ) : null}
      </div>

      {comments.length ? (
        <ul className={styles.list}>
          {comments.map((c, index) => {
            const isEditing = c.commentId === editingCommentId;
            const isOwn = c.commenterId === currentUserId;

            return (
              <li
                key={c.commentId}
                ref={isEditing ? editedItemRef : undefined}
                className={styles.item}
                tabIndex={-1}
              >
                <Comment
                  commentData={c}
                  isEditable={isEditing}
                  isOwn={isOwn}
                  label="Edit your comment"
                  ref={(r) => {
                    if (isEditing) {
                      editableCommentRef.current = r;
                    }
                  }}
                  actions={
                    isOwn ? (
                      <Menu
                        label={`Actions for your comment (${index + 1} of ${comments.length})`}
                        items={[
                          {
                            label: "Edit comment",
                            icon: <Pencil aria-hidden size={18} />,
                            onSelect: () => setEditingCommentId(c.commentId),
                          },
                        ]}
                      />
                    ) : null
                  }
                />

                {isEditing ? (
                  <div className={styles.actions}>
                    <button
                      className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained}`}
                      type="button"
                      onClick={() => saveEdits(c)}
                    >
                      Save edits
                    </button>
                    <button
                      className={`${buttonStyles.button} ${buttonStyles.danger}`}
                      type="button"
                      onClick={() => cancelEditing(c)}
                    >
                      Cancel edits
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {canAddComments ? (
        <div>
          <Comment
            ref={(r) => {
              if (!editingCommentId) {
                editableCommentRef.current = r;
              }
            }}
            isEditable={true}
            label="Add a comment"
          />
          <div className={styles.actions}>
            <button
              className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained}`}
              disabled={!!editingCommentId}
              type="button"
              onClick={addComment}
            >
              Add comment
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default CommentsSection;
