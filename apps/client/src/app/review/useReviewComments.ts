import { useCallback, useEffect, useState } from "react";
import { Comment, UpdateCommentData } from "@/types/comment";
import { fetchTicketComments } from "@/utils/api/comment";

export function useReviewComments(ticketId: string, isLoggedIn: boolean) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [latestComment, setLatestComment] = useState<Comment | null>(null);

  const [hasLoadError, setHasLoadError] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    fetchTicketComments(ticketId)
      .then((comments) => {
        setComments(comments);
        setHasLoadError(false);
      })
      .catch(() => setHasLoadError(true));
  }, [isLoggedIn, ticketId]);

  const receiveComment = useCallback((comment: Comment) => {
    setComments((comments) => [...comments, comment]);
    setLatestComment(comment);
  }, []);

  const updateComment = useCallback((updated: UpdateCommentData) => {
    setComments((comments) =>
      comments.map((c) =>
        +c.commentId === +updated.commentId
          ? { ...c, content: updated.content }
          : c,
      ),
    );
  }, []);

  return {
    comments,
    latestComment,
    hasLoadError,
    receiveComment,
    updateComment,
  };
}
