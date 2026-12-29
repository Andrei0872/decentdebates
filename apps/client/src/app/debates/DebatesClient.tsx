"use client";

import styles from "./Debates.module.scss";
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
import { Button } from "@/components/ui/Button/Button";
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

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<NewDebateData>();

  const user = useAppSelector(selectCurrentUser);

  const createDebateTagsRef = useRef<TagsRef | null>(null);

  const onApplyFilters = (filters: AppliedDebateFilters) => {
    fetchDebatesWithFilters(filters)
      .then((debates) => setDebates(debates))
      .catch(() =>
        toast.error("Couldn't filter the debates. Please try again."),
      );
  };

  const startDebate = () => {
    setIsDebateModalOpen(true);
  };

  const onDebateModalOpenChange = (open: boolean) => {
    if (!isSubmitting) {
      setIsDebateModalOpen(open);
    }
  };

  const onNewDebateSubmit = async (data: NewDebateData) => {
    if (!createDebateTagsRef.current) {
      return;
    }

    const { tags, createdTags } = createDebateTagsRef.current.getSelectedTags();
    const debateData: CreateDebateData = {
      title: data.title,
      createdTags,
      tagsIds: tags.map((t: Tag) => t.id),
    };

    try {
      const { message } = await createDebate(debateData);
      toast.success(message);
      setIsDebateModalOpen(false);
      reset();
    } catch {
      toast.error("Couldn't submit the debate. Please try again.");
    }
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
              <Button variant="primary" onClick={startDebate}>
                Start a debate
              </Button>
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
        onOpenChange={onDebateModalOpenChange}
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

          <Button
            variant="primary"
            className={styles.submit}
            type="submit"
            disabled={isSubmitting}
          >
            Submit
          </Button>
        </form>
      </Dialog>
    </Layout>
  );
}
