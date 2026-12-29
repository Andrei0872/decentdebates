"use client";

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
import styles from "@/styles/ModeratorActivity.module.scss";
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
        if ([401, 403].includes(err.response.status)) {
          dispatch(setCurrentUser(null));
          router.push("/");
        }
      });
  }, [dispatch, router]);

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

      setActivityBoards((boards) => placeTicket(boards, movedCard));

      api.patch(`/moderator/activity/ticket/${movedCard.ticketId}`, {
        boardList: toBoardList,
      });
    },
    [crtModerator],
  );

  const onCardOpen = (cardData: ModeratorActivity) => {
    if (cardData.ticketLabel === CardLabels.ARGUMENT) {
      fetchArgument(cardData.debateId, cardData.argumentId).then(
        (arg: ModeratorActivityArgument) => {
          dispatch(setActivityPreviewedCardArgument({ ...cardData, ...arg }));
        },
      );
    } else if (cardData.ticketLabel === CardLabels.DEBATE) {
      fetchDebateByTicketId(cardData.ticketId).then((debate) => {
        dispatch(setActivityPreviewedCardDebate({ ...cardData, ...debate }));
      });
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

    approveTicketPromise.then((r) => {
      toast.success(r.message);
      setActivityBoards((boards) =>
        placeTicket(boards, { ...card, boardList: BoardLists.ACCEPTED }),
      );
    });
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
