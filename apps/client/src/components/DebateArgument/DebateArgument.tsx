"use client";

import { ChevronDown } from "lucide-react";
import styles from "./DebateArgument.module.scss";
import type { DebateArgument } from "@/store/slices/debates.slice";
import RichEditor from "../RichEditor/RichEditor";

interface Props {
  debateArgumentData: DebateArgument;

  readArgument?: (argId: number) => void;
  collapseArgument?: (argId: number) => void;
  isExpanded?: boolean;
  additionalActions?: JSX.Element;
}

function DebateArgument(props: Props) {
  const {
    debateArgumentData,
    isExpanded = false,
    additionalActions,
    readArgument,
    collapseArgument,
  } = props;
  const { argumentId, content, title, username } = debateArgumentData;

  const isAbleToExpand = !!readArgument && !!collapseArgument;
  const isContentVisible = isExpanded && !!content;
  const contentId = `argument-${argumentId}-content`;

  return (
    <article className={styles.argument}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          {isAbleToExpand ? (
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={isExpanded}
              aria-controls={isContentVisible ? contentId : undefined}
              onClick={() =>
                isExpanded
                  ? collapseArgument(argumentId)
                  : readArgument(argumentId)
              }
            >
              <span className={styles.titleText}>{title}</span>
              <ChevronDown aria-hidden size={20} className={styles.chevron} />
            </button>
          ) : (
            title
          )}
        </h3>
        {additionalActions}
      </div>

      <p className={styles.author}>by {username}</p>

      {isContentVisible ? (
        <div id={contentId} className={styles.body}>
          <RichEditor
            containerClassName={styles.content}
            configOptions={{ editable: false, editorState: content }}
          />
        </div>
      ) : null}
    </article>
  );
}

export default DebateArgument;
