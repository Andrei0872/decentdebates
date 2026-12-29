import { useCallback, useEffect, useState } from "react";
import { Comment, UpdateCommentData } from "@/types/comment";
import { fetchTicketComments } from "@/utils/api/comment";

export function useReviewComments(ticketId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [latestComment, setLatestComment] = useState<Comment | null>(null);

  useEffect(() => {
    fetchTicketComments(ticketId).then((comments) => setComments(comments));
  }, [ticketId]);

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

  return { comments, latestComment, receiveComment, updateComment };
}
