"use client";

import { useParams, useRouter } from "next/navigation";
import { ChangeEvent, ReactNode, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { EditActions } from "@/app/review/EditActions";
import { ReviewHeader } from "@/app/review/ReviewHeader";
import { useReviewComments } from "@/app/review/useReviewComments";
import CommentsSection from "@/components/Comments/CommentsSection";
import Layout from "@/components/Layout/Layout";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import ExportContentPlugin, {
  ExportContentRefData,
} from "@/components/RichEditor/plugins/ExportContentPlugin";
import RichEditor from "@/components/RichEditor/RichEditor";
import { Page } from "@/components/ui/Page/Page";
import { StatusLabel } from "@/components/ui/StatusLabel/StatusLabel";
import { TextField } from "@/components/ui/TextField/TextField";
import { toast } from "@/components/ui/Toast/toast";
import { BoardLists } from "@/dtos/moderator/get-activity.dto";
import { env } from "@/env";
import { ArgumentType, DebateArgument } from "@/store/slices/debates.slice";
import { setCurrentUser, UserRoles } from "@/store/slices/user.slice";
import styles from "./ReviewArgument.module.scss";
import { Comment, UpdateCommentData } from "@/types/comment";
import {
  ArgumentAsModerator,
  ArgumentAsUser,
  ReviewItemType,
  UpdateArgumentData,
} from "@/types/review";
import { fetchArgument } from "@/utils/api/debate";
import {
  fetchArgumentAsModerator,
  fetchArgumentAsUser,
} from "@/utils/api/review";
import { getErrorStatus } from "@/utils/api/error";
import { useAppDispatch } from "@/utils/hooks/store";
import { useRequiredUser } from "@/utils/hooks/use-required-user";
import { CounterargumentPanel } from "./CounterargumentPanel";

interface ArgumentMetaProps {
  argumentData: ArgumentAsModerator | ArgumentAsUser;
  counterargumentButton: ReactNode;
  children: ReactNode;
}
function ArgumentMeta(props: ArgumentMetaProps) {
  const { argumentData, counterargumentButton, children } = props;
  const isFor = argumentData.argumentType === ArgumentType.PRO;

  return (
    <div className={styles.meta}>
      <div className={styles.metaRow}>
        <StatusLabel tone={isFor ? "for" : "against"}>
          {isFor ? "For" : "Against"}
        </StatusLabel>
        <span>{children}</span>
      </div>
      <p>Debate: {argumentData.debateTitle}</p>
      {argumentData.counterargumentToId ? (
        <p>Counterargument to {counterargumentButton}</p>
      ) : null}
    </div>
  );
}

interface ModeratorArgumentContentProps {
  argumentData: ArgumentAsModerator;
  counterargumentButton: ReactNode;
}
function ModeratorArgumentContent(props: ModeratorArgumentContentProps) {
  const { argumentData } = props;

  const argumentRef = useRef<ExportContentRefData | null>(null);

  useEffect(() => {
    if (!argumentData?.argumentContent) {
      return;
    }

    const editor = argumentRef.current?.getEditor();
    editor?.setEditorState(
      editor.parseEditorState(argumentData.argumentContent),
    );
  }, [argumentData?.argumentContent]);

  return (
    <>
      <ReviewHeader
        title={argumentData.argumentTitle}
        meta={
          <ArgumentMeta
            argumentData={argumentData}
            counterargumentButton={props.counterargumentButton}
          >
            Added by {argumentData.username}
          </ArgumentMeta>
        }
      />

      <div className={styles.readOnlySubmission}>
        <RichEditor
          containerClassName={styles.readOnlyEditor}
          configOptions={{
            editable: false,
            editorState: argumentData.argumentContent,
          }}
          additionalPlugins={<ExportContentPlugin ref={argumentRef} />}
        />
      </div>
    </>
  );
}

interface UserArgumentContentProps {
  argumentData: ArgumentAsUser;
  counterargumentButton: ReactNode;
  updateArgument: (data: UpdateArgumentData) => void;
}
type ArgumentModifiedFields = Partial<Pick<ArgumentAsUser, "argumentTitle">>;
const ArgumentPlaceholder = () => <div>Argument Placeholder...</div>;
function UserArgumentContent(props: UserArgumentContentProps) {
  const { argumentData } = props;

  const [isEditMode, setIsEditMode] = useState(false);
  const [argumentModifiedFields, setArgumentModifiedFields] =
    useState<ArgumentModifiedFields>({
      argumentTitle: argumentData.argumentTitle,
    });

  const argumentRef = useRef<ExportContentRefData | null>(null);

  const canEditArgument =
    argumentData && argumentData.boardList !== BoardLists.ACCEPTED;

  const startEditing = () => {
    setIsEditMode(true);
    argumentRef.current?.getEditor()?.setEditable(true);
    setArgumentModifiedFields({ argumentTitle: argumentData.argumentTitle });
  };

  const saveChanges = () => {
    const editor = argumentRef.current?.getEditor();
    const content = JSON.stringify(editor?.getEditorState() ?? null);
    if (!content) {
      return;
    }

    if (!argumentModifiedFields.argumentTitle) {
      return;
    }

    props.updateArgument({
      title: argumentModifiedFields.argumentTitle,
      content,
    });

    resetEditMode();
  };

  const onTitleChanged = (ev: ChangeEvent<HTMLInputElement>) => {
    const { value } = ev.target;
    if (!value.trim()) {
      return;
    }

    setArgumentModifiedFields({
      ...argumentModifiedFields,
      argumentTitle: value,
    });
  };

  const cancelChanges = () => {
    resetEditMode();

    const editor = argumentRef.current?.getEditor();
    editor?.setEditorState(
      editor.parseEditorState(argumentData.argumentContent),
    );
  };

  const resetEditMode = () => {
    setIsEditMode(false);

    const editor = argumentRef.current?.getEditor();
    editor?.setEditable(false);

    setArgumentModifiedFields({ argumentTitle: undefined });
  };

  return (
    <>
      <ReviewHeader
        title={argumentData.argumentTitle}
        actions={
          canEditArgument ? (
            <EditActions
              isEditing={isEditMode}
              editLabel="Edit argument"
              onEdit={startEditing}
              onSave={saveChanges}
              onCancel={cancelChanges}
            />
          ) : null
        }
        meta={
          <ArgumentMeta
            argumentData={argumentData}
            counterargumentButton={props.counterargumentButton}
          >
            {argumentData.moderatorId
              ? `Reviewed by ${argumentData.moderatorUsername}`
              : "No moderator assigned."}
          </ArgumentMeta>
        }
      />

      <div
        className={isEditMode ? styles.submission : styles.readOnlySubmission}
      >
        {isEditMode ? (
          <TextField
            label="Argument title"
            value={argumentModifiedFields.argumentTitle}
            onChange={onTitleChanged}
          />
        ) : null}

        <div>
          {isEditMode ? (
            <p className={styles.editorLabel}>Argument text</p>
          ) : null}
          <RichEditor
            label="Argument text"
            containerClassName={isEditMode ? undefined : styles.readOnlyEditor}
            configOptions={{
              editable: isEditMode,
              editorState: argumentData.argumentContent,
            }}
            additionalPlugins={<ExportContentPlugin ref={argumentRef} />}
            placeholder={<ArgumentPlaceholder />}
          />
        </div>
      </div>
    </>
  );
}

let socket: Socket | undefined;
function Argument() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const ticketId = params.id;

  const dispatch = useAppDispatch();

  const user = useRequiredUser();
  const isLoggedIn = !!user;

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [argument, setArgument] = useState<
    ArgumentAsModerator | ArgumentAsUser | null
  >(null);
  const [counterargument, setCounterargument] = useState<DebateArgument | null>(
    null,
  );
  const {
    comments,
    latestComment,
    hasLoadError,
    receiveComment,
    updateComment,
  } = useReviewComments(ticketId, isLoggedIn);

  const [hasCounterargumentError, setHasCounterargumentError] = useState(false);

  const panelContainerRef = useRef<HTMLDivElement>(null);
  const panelTriggerRef = useRef<HTMLButtonElement>(null);

  const [hasArgumentError, setHasArgumentError] = useState(false);

  const canAddComments =
    !!argument && argument.boardList !== BoardLists.ACCEPTED;

  useEffect(() => {
    if (!user) {
      return;
    }

    (user.role === UserRoles.MODERATOR
      ? fetchArgumentAsModerator
      : fetchArgumentAsUser)(ticketId)
      .then((arg) => setArgument(arg))
      .catch((error) => {
        if (getErrorStatus(error) === 401) {
          dispatch(setCurrentUser(null));
          return;
        }
        setHasArgumentError(true);
      });
  }, [dispatch, ticketId, user]);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    socket = io(`${env.NEXT_PUBLIC_WEBSOCKET_SERVER_URL}/review`, {
      autoConnect: false,
      withCredentials: true,
      query: { ticketId },
    });

    socket.on("error", () => {
      router.push("/");
    });

    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") {
        toast.error("You were disconnected from the review.");
        router.push("/");
      }
    });

    socket.on(
      "comment/argument:create",
      (data: { insertedComment?: Comment }) => {
        if (data.insertedComment) {
          receiveComment(data.insertedComment);
        }
      },
    );

    socket.on(
      "comment/argument:update",
      (data: { updatedComment: UpdateCommentData }) => {
        updateComment(data.updatedComment);
      },
    );

    socket.on("argument:update", (updatedArg: UpdateArgumentData) => {
      toast.info("The argument has been updated!");

      setArgument((argument) => {
        if (argument?.reviewItemType !== ReviewItemType.MODERATOR) {
          return argument;
        }

        return {
          ...argument,
          argumentContent: updatedArg.content,
          argumentTitle: updatedArg.title,
        };
      });
    });

    socket.connect();
    return () => {
      socket?.disconnect();
      socket = undefined;
    };
  }, [isLoggedIn, receiveComment, router, ticketId, updateComment]);

  const addComment = (comment: string) => {
    socket?.emit("comment/argument:create", {
      comment,
      debateTitle: argument?.debateTitle,
      argumentTitle: argument?.argumentTitle,
      assignedToId: argument?.assignedToId,
      userId: argument?.userId,
    });
  };

  const saveComment = (
    comment: Comment,
    content: string,
    onDone: () => void,
  ) => {
    socket?.emit(
      "comment/argument:update",
      { content, commentId: comment.commentId },
      (responseMessage: string) => {
        if (responseMessage === "OK") {
          updateComment({ content, commentId: comment.commentId });
          toast.success("Comment successfully updated.");
        }

        onDone();
      },
    );
  };

  const onCounterargumentClick = () => {
    if (!argument) {
      return;
    }

    setIsPanelOpen(!isPanelOpen);

    if (isPanelOpen || counterargument) {
      return;
    }

    setHasCounterargumentError(false);
    fetchArgument(argument.debateId, argument.counterargumentToId)
      .then((counterarg) => setCounterargument(counterarg))
      .catch(() => setHasCounterargumentError(true));
  };

  const onUpdateArgument = (data: UpdateArgumentData) => {
    if (argument?.reviewItemType !== ReviewItemType.USER) {
      return;
    }

    socket?.emit(
      "argument:update",
      {
        data: { ...data, argumentId: argument.argumentId },
        ticketId: argument.ticketId,
        debateTitle: argument.debateTitle,
        argumentTitle: argument.argumentTitle,
        userId: argument.userId,
        assignedToId: argument.assignedToId,
      },
      (responseMessage: string) => {
        if (responseMessage === "OK") {
          setArgument({
            ...argument,
            argumentTitle: data.title,
            argumentContent: data.content,
          });

          toast.success("Argument successfully updated.");
        }
      },
    );
  };

  const counterargumentButton = (
    <button
      ref={panelTriggerRef}
      className={styles.counterargumentButton}
      aria-expanded={isPanelOpen}
      onClick={onCounterargumentClick}
      type="button"
    >
      {argument?.counterargumentToTitle}
    </button>
  );

  return (
    <Layout>
      <div
        ref={panelContainerRef}
        className={`${styles.layout} ${isPanelOpen ? styles.withPanel : ""}`}
      >
        <Page width="narrow">
          {argument?.reviewItemType === ReviewItemType.MODERATOR ? (
            <ModeratorArgumentContent
              counterargumentButton={counterargumentButton}
              argumentData={argument}
            />
          ) : argument?.reviewItemType === ReviewItemType.USER ? (
            <UserArgumentContent
              updateArgument={onUpdateArgument}
              counterargumentButton={counterargumentButton}
              argumentData={argument}
            />
          ) : (
            <>
              <ReviewHeader title="Argument review" />
              {hasArgumentError ? (
                <ErrorMessage>
                  The argument could not be loaded. Refresh the page to try
                  again.
                </ErrorMessage>
              ) : (
                <p role="status">Loading...</p>
              )}
            </>
          )}

          <CommentsSection
            comments={comments}
            latestComment={latestComment}
            hasLoadError={hasLoadError}
            currentUserId={user?.id}
            canAddComments={canAddComments}
            onAdd={addComment}
            onSave={saveComment}
          />
        </Page>

        <CounterargumentPanel
          isOpen={isPanelOpen}
          onClose={() => setIsPanelOpen(false)}
          title={argument?.counterargumentToTitle ?? "Counterargument"}
          counterargument={counterargument}
          hasLoadError={hasCounterargumentError}
          containerRef={panelContainerRef}
          triggerRef={panelTriggerRef}
        />
      </div>
    </Layout>
  );
}

export default Argument;
