import { StatusLabel } from "@/components/ui/StatusLabel/StatusLabel";
import { UserActivityArgument } from "@/types/user";
import { ArgumentType } from "@decentdebates/shared-types";
import ActivityCard from "../ActivityCard/ActivityCard";

interface Props {
  cardData: UserActivityArgument;
}

function ArgumentCard({ cardData }: Props) {
  const {
    argumentId,
    argumentIsDraft,
    argumentTitle,
    argumentType,
    boardList,
    debateId,
    debateTitle,
    moderatorUsername,
    ticketId,
  } = cardData;

  return (
    <ActivityCard
      kind="Argument"
      title={argumentTitle}
      href={
        argumentIsDraft
          ? `/debates/${debateId}/new-argument?draftId=${argumentId}`
          : `/review/argument/${ticketId}`
      }
      boardList={boardList}
      isDraft={argumentIsDraft}
      moderatorUsername={moderatorUsername}
      labels={
        argumentType === ArgumentType.PRO ? (
          <StatusLabel tone="for">For</StatusLabel>
        ) : argumentType === ArgumentType.CON ? (
          <StatusLabel tone="against">Against</StatusLabel>
        ) : null
      }
    >
      Debate: {debateTitle}
    </ActivityCard>
  );
}

export default ArgumentCard;
