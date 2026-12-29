"use client";

import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Layout from "@/components/Layout/Layout";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { toast } from "@/components/ui/Toast/toast";
import {
  BoardData,
  BoardLists,
  CardLabels,
  ModeratorActivity,
  ModeratorActivityArgument,
  getActivityDTO,
} from "@/dtos/moderator/get-activity.dto";
import {
  selectPreviewedCard,
  setActivityPreviewedCard,
  setActivityPreviewedCardArgument,
  setActivityPreviewedCardDebate,
} from "@/store/slices/moderator.slice";
import { selectCurrentUser, setCurrentUser } from "@/store/slices/user.slice";
import styles from "./ModeratorActivity.module.scss";
import { api } from "@/utils/api";
import {
  approveArgument,
  approveDebate,
  fetchArgument,
  fetchDebateByTicketId,
} from "@/utils/api/moderator";
import { useAppDispatch, useAppSelector } from "@/utils/hooks/store";
import { moveTicket, placeTicket } from "./board";
import { BoardCard, DragItem } from "./BoardCard";
import { BoardColumn } from "./BoardColumn";
import { TicketPreview } from "./TicketPreview";

function Activity() {
  const [activityBoards, setActivityBoards] = useState<BoardData[]>([]);
  const [busyTicketIds, setBusyTicketIds] = useState<number[]>([]);

  const previewedCard = useAppSelector(selectPreviewedCard);
  const crtModerator = useAppSelector(selectCurrentUser);
  const router = useRouter();
  const dispatch = useAppDispatch();

  useEffect(() => {
    api
      .get("/moderator/activity")
      .then((r) => getActivityDTO(r.data.data))
      .then((r) => setActivityBoards(r))
      .catch((err) => {
        const status = isAxiosError(err) ? err.response?.status : undefined;
        if (status === 401 || status === 403) {
          dispatch(setCurrentUser(null));
          router.push("/");
          return;
        }
        toast.error("Couldn't load the board. Please reload the page.");
      });
  }, [dispatch, router]);

  const trackTicket = useCallback(
    <T,>(ticketId: number, request: Promise<T>): Promise<T> => {
      setBusyTicketIds((ids) => [...ids, ticketId]);
      return request.finally(() =>
        setBusyTicketIds((ids) => ids.filter((id) => id !== ticketId)),
      );
    },
    [],
  );

  const onItemDropped = useCallback(
    (item: DragItem, toBoardList: BoardLists) => {
      const movedCard = moveTicket(
        item.cardData,
        item.fromBoardList,
        toBoardList,
        crtModerator,
      );
      if (!movedCard) {
        return;
      }

      const originalPosition = activityBoards
        .find((b) => b.boardList === item.fromBoardList)
        ?.cards.findIndex((c) => c.ticketId === item.cardData.ticketId);

      setActivityBoards((boards) => placeTicket(boards, movedCard));

      trackTicket(
        movedCard.ticketId,
        api.patch(`/moderator/activity/ticket/${movedCard.ticketId}`, {
          boardList: toBoardList,
        }),
      ).catch(() => {
        setActivityBoards((boards) =>
          placeTicket(boards, item.cardData, originalPosition),
        );
        toast.error("Couldn't move the ticket. Please try again.");
      });
    },
    [activityBoards, crtModerator, trackTicket],
  );

  const showPreviewError = () =>
    toast.error("Couldn't open the ticket. Please try again.");

  const onCardOpen = (cardData: ModeratorActivity) => {
    if (cardData.ticketLabel === CardLabels.ARGUMENT) {
      fetchArgument(cardData.debateId, cardData.argumentId)
        .then((arg: ModeratorActivityArgument) => {
          dispatch(setActivityPreviewedCardArgument({ ...cardData, ...arg }));
        })
        .catch(showPreviewError);
    } else if (cardData.ticketLabel === CardLabels.DEBATE) {
      fetchDebateByTicketId(cardData.ticketId)
        .then((debate) => {
          dispatch(setActivityPreviewedCardDebate({ ...cardData, ...debate }));
        })
        .catch(showPreviewError);
    }
  };

  const onApproveTicket = (card: ModeratorActivity) => {
    const approveTicketPromise =
      card.ticketLabel === CardLabels.DEBATE
        ? approveDebate(card.ticketId.toString(), {
            debateTitle: card.ticketTitle,
            debateId: card.debateId,
          })
        : approveArgument(card.ticketId.toString(), {
            debateTitle: card.debateTitle,
            debateId: card.debateId,
            argumentId: card.argumentId,
            argumentTitle: card.ticketTitle,
          });

    trackTicket(card.ticketId, approveTicketPromise)
      .then((r) => {
        toast.success(r.message);
        setActivityBoards((boards) =>
          placeTicket(boards, { ...card, boardList: BoardLists.ACCEPTED }),
        );
      })
      .catch(() =>
        toast.error("Couldn't approve the ticket. Please try again."),
      );
  };

  return (
    <Layout>
      <Page width="wide">
        <PageHeader title="Activity" />

        <DndProvider backend={HTML5Backend}>
          <div className={styles.board}>
            {activityBoards.map((b) => (
              <BoardColumn
                key={b.boardList}
                boardList={b.boardList}
                count={b.cards.length}
                onItemDropped={onItemDropped}
              >
                {b.cards.map((c) => (
                  <BoardCard
                    key={c.ticketId}
                    cardData={c}
                    boardList={b.boardList}
                    crtUser={crtModerator}
                    isBusy={busyTicketIds.includes(c.ticketId)}
                    onOpen={onCardOpen}
                    onApprove={onApproveTicket}
                  />
                ))}
              </BoardColumn>
            ))}
          </div>
        </DndProvider>
      </Page>

      <TicketPreview
        ticket={previewedCard}
        onClose={() => dispatch(setActivityPreviewedCard(null))}
      />
    </Layout>
  );
}

export default Activity;
