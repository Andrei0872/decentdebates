"use client";

import styles from "@/styles/Debates.module.scss";
import Layout from "@/components/Layout/Layout";
import { Debate } from "@/store/slices/debates.slice";
import DebateCard from "@/components/DebateCard/DebateCard";
import { Dialog } from "@/components/ui/Dialog/Dialog";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { TextField } from "@/components/ui/TextField/TextField";
import { toast } from "@/components/ui/Toast/toast";
import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import buttonStyles from "@/styles/shared/button.module.scss";
import Tags, { TagsRef } from "@/components/Tags/Tags";
import {
  createDebate,
  CreateDebateData,
  fetchDebatesWithFilters,
} from "@/utils/api/debate";
import DebateFilters, {
  AppliedDebateFilters,
} from "@/components/DebateFilters/DebateFilters";
import { useAppSelector } from "@/utils/hooks/store";
import { selectCurrentUser } from "@/store/slices/user.slice";
import { Tag } from "@/types/tag";

interface NewDebateData {
  title: string;
}

interface Props {
  debates: Debate[];
}

export function DebatesClient(props: Props) {
  const [debates, setDebates] = useState(props.debates);
  const [isDebateModalOpen, setIsDebateModalOpen] = useState(false);

  const { register, handleSubmit, reset } = useForm<NewDebateData>();

  const user = useAppSelector(selectCurrentUser);

  const createDebateTagsRef = useRef<TagsRef | null>(null);

  const onApplyFilters = (filters: AppliedDebateFilters) => {
    fetchDebatesWithFilters(filters).then((debates) => setDebates(debates));
  };

  const startDebate = () => {
    setIsDebateModalOpen(true);
  };

  const onNewDebateSubmit = async (data: NewDebateData) => {
    if (!createDebateTagsRef.current) {
      return;
    }

    setIsDebateModalOpen(false);
    reset();

    const { tags, createdTags } = createDebateTagsRef.current.getSelectedTags();
    const debateData: CreateDebateData = {
      title: data.title,
      createdTags,
      tagsIds: tags.map((t: Tag) => t.id),
    };
    createDebate(debateData).then((r) => toast.success(r.message));
  };

  const debateTags = useMemo(() => {
    const allTags = debates.flatMap((d) => d.tags);

    const uniqueTagIds = new Set();
    return allTags.filter((t) =>
      uniqueTagIds.has(t.id) ? false : (uniqueTagIds.add(t.id), true),
    );
  }, [debates]);

  return (
    <Layout>
      <Page>
        <PageHeader
          title="Debates"
          actions={
            user ? (
              <button
                className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained}`}
                type="button"
                onClick={startDebate}
              >
                Start a debate
              </button>
            ) : null
          }
        />

        <DebateFilters applyFilters={onApplyFilters} debateTags={debateTags} />

        {debates.length ? (
          <ul data-testid="debates-list" className={styles.debates}>
            {debates.map((d) => (
              <li className={styles.debate} key={d.id}>
                <DebateCard cardData={d} />
              </li>
            ))}
          </ul>
        ) : null}
        <div role="status">
          {debates.length ? null : (
            <p className={styles.empty}>No Debates found.</p>
          )}
        </div>
      </Page>

      <Dialog
        title="Start a debate"
        open={isDebateModalOpen}
        onOpenChange={setIsDebateModalOpen}
      >
        <form
          className={styles.createDebateForm}
          onSubmit={(event) => void handleSubmit(onNewDebateSubmit)(event)}
        >
          <TextField label="Debate title" {...register("title")} />

          <Tags
            ref={createDebateTagsRef}
            canCreateTags={true}
            debateTags={debateTags}
          />

          <button
            className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained} ${styles.submit}`}
            type="submit"
          >
            Submit
          </button>
        </form>
      </Dialog>
    </Layout>
  );
}
