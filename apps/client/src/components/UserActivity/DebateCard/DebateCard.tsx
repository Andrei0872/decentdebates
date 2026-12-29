import { UserActivityDebate } from "@/types/user";
import ActivityCard from "../ActivityCard/ActivityCard";

interface Props {
  cardData: UserActivityDebate;
}

function DebateCard({ cardData }: Props) {
  const { boardList, debateTitle, moderatorUsername, tags, ticketId } =
    cardData;

  return (
    <ActivityCard
      kind="Debate"
      title={debateTitle}
      href={`/review/debate/${ticketId}`}
      boardList={boardList}
      moderatorUsername={moderatorUsername}
    >
      {tags.map((t) => t.name).join(", ")}
    </ActivityCard>
  );
}

export default DebateCard;
