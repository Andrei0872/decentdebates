"use client";

import { useParams, useRouter } from "next/navigation";
import { ChangeEvent, ReactNode, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { EditActions } from "@/app/review/EditActions";
import { ReviewHeader } from "@/app/review/ReviewHeader";
import { useReviewComments } from "@/app/review/useReviewComments";
import CommentsSection from "@/components/Comments/CommentsSection";
import Layout from "@/components/Layout/Layout";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { Page } from "@/components/ui/Page/Page";
import { TextField } from "@/components/ui/TextField/TextField";
import { toast } from "@/components/ui/Toast/toast";
import { BoardLists } from "@/dtos/moderator/get-activity.dto";
import { env } from "@/env";
import { setCurrentUser, UserRoles } from "@/store/slices/user.slice";
import styles from "./ReviewDebate.module.scss";
import { Comment, UpdateCommentData } from "@/types/comment";
import {
  DebateAsModerator,
  DebateAsUser,
  ReviewItemType,
  UpdateDebateData,
} from "@/types/review";
import { Tag } from "@/types/tag";
import { fetchDebateAsModerator, fetchDebateAsUser } from "@/utils/api/review";
import { getErrorStatus } from "@/utils/api/error";
import { useAppDispatch } from "@/utils/hooks/store";
import { useRequiredUser } from "@/utils/hooks/use-required-user";

interface DebateMetaProps {
  tags: Tag[];
  children: ReactNode;
}
function DebateMeta({ tags, children }: DebateMetaProps) {
  return (
    <div className={styles.meta}>
      {children}
      {tags.length ? (
        <ul className={styles.tags} aria-label="Tags">
          {tags.map((t) => (
            <li className={styles.tag} key={t.id}>
              {t.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

interface ModeratorDebateContentProps {
  debateData: DebateAsModerator;
}
function ModeratorDebateContent({ debateData }: ModeratorDebateContentProps) {
  return (
    <ReviewHeader
      title={debateData.title}
      meta={
        <DebateMeta tags={debateData.debateTags}>
          <p>Added by {debateData.username}</p>
        </DebateMeta>
      }
    />
  );
}

type DebateModifiedFields = Partial<Pick<DebateAsUser, "title">>;
interface UserDebateContentProps {
  debateData: DebateAsUser;

  updateDebate: (data: DebateModifiedFields) => void;
}
function UserDebateContent(props: UserDebateContentProps) {
  const { debateData } = props;

  const [isEditMode, setIsEditMode] = useState(false);
  const [debateModifiedFields, setDebateModifiedFields] =
    useState<DebateModifiedFields>({ title: undefined });

  const canEditDebate =
    debateData && debateData.boardList !== BoardLists.ACCEPTED;

  const startEditing = () => {
    setIsEditMode(true);
    setDebateModifiedFields({ title: debateData.title });
  };

  const saveChanges = () => {
    setIsEditMode(false);

    props.updateDebate(debateModifiedFields);
    setDebateModifiedFields({ title: undefined });
  };

  const cancelChanges = () => {
    setIsEditMode(false);
    setDebateModifiedFields({ title: undefined });
  };

  const onTitleChanged = (ev: ChangeEvent<HTMLInputElement>) => {
    const { value } = ev.target;
    if (!value.trim()) {
      return;
    }

    setDebateModifiedFields({
      title: value,
    });
  };

  return (
    <>
      <ReviewHeader
        title={debateData.title}
        actions={
          canEditDebate ? (
            <EditActions
              isEditing={isEditMode}
              editLabel="Edit title"
              onEdit={startEditing}
              onSave={saveChanges}
              onCancel={cancelChanges}
            />
          ) : null
        }
        meta={
          <DebateMeta tags={debateData.tags}>
            {debateData.moderatorId ? (
              <p>Reviewed by {debateData.moderatorUsername}</p>
            ) : null}
          </DebateMeta>
        }
      />

      {isEditMode ? (
        <TextField
          label="Debate title"
          value={debateModifiedFields.title}
          onChange={onTitleChanged}
        />
      ) : null}
    </>
  );
}

let socket: Socket | undefined;
function Debate() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const ticketId = params.id;

  const dispatch = useAppDispatch();

  const user = useRequiredUser();
  const isLoggedIn = !!user;

  const {
    comments,
    latestComment,
    hasLoadError,
    receiveComment,
    updateComment,
  } = useReviewComments(ticketId, isLoggedIn);
  const [debate, setDebate] = useState<DebateAsModerator | DebateAsUser | null>(
    null,
  );

  const [hasDebateError, setHasDebateError] = useState(false);

  const canAddComments = !!debate && debate.boardList !== BoardLists.ACCEPTED;

  useEffect(() => {
    if (!user) {
      return;
    }

    (user.role === UserRoles.MODERATOR
      ? fetchDebateAsModerator
      : fetchDebateAsUser)(ticketId)
      .then((r) => setDebate(r.debate))
      .catch((error) => {
        if (getErrorStatus(error) === 401) {
          dispatch(setCurrentUser(null));
          return;
        }
        setHasDebateError(true);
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
      "comment/debate:create",
      (data: { insertedComment?: Comment }) => {
        if (data.insertedComment) {
          receiveComment(data.insertedComment);
        }
      },
    );

    socket.on(
      "comment/debate:update",
      (data: { updatedComment: UpdateCommentData }) => {
        updateComment(data.updatedComment);
      },
    );

    socket.on("debate:update", (data: UpdateDebateData) => {
      toast.info("The debate has been updated!");

      setDebate((d) => {
        if (d?.reviewItemType !== ReviewItemType.MODERATOR) {
          return d;
        }

        return {
          ...d,
          title: data.title,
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
    socket?.emit("comment/debate:create", {
      comment,
      debateTitle: debate?.title,
      assignedToId: debate?.assignedToId,
      userId: debate?.userId,
    });
  };

  const saveComment = (
    comment: Comment,
    content: string,
    onDone: () => void,
  ) => {
    socket?.emit(
      "comment/debate:update",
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

  const onUpdateDebate = (data: DebateModifiedFields) => {
    if (debate?.reviewItemType !== ReviewItemType.USER) {
      return;
    }

    socket?.emit(
      "debate:update",
      {
        data: { ...data, debateId: debate?.id },
        oldTitle: debate.title,
        ticketId: debate.ticketId,
        userId: debate.userId,
        assignedToId: debate.assignedToId,
      },
      (responseMessage: string) => {
        if (responseMessage !== "OK") {
          return;
        }

        setDebate({
          ...debate,
          title: data.title!,
        });

        toast.success("Debate successfully updated.");
      },
    );
  };

  return (
    <Layout>
      <Page width="narrow">
        {debate?.reviewItemType === ReviewItemType.MODERATOR ? (
          <ModeratorDebateContent debateData={debate} />
        ) : debate?.reviewItemType === ReviewItemType.USER ? (
          <UserDebateContent
            updateDebate={onUpdateDebate}
            debateData={debate}
          />
        ) : (
          <>
            <ReviewHeader title="Debate review" />
            {hasDebateError ? (
              <ErrorMessage>
                The debate could not be loaded. Refresh the page to try again.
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
    </Layout>
  );
}

export default Debate;
