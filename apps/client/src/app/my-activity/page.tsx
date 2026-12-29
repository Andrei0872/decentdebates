"use client";

import CardSlider from "@/components/CardSlider/CardSlider";
import Layout from "@/components/Layout/Layout";
import ArgumentCard from "@/components/UserActivity/ArgumentCard/ArgumentCard";
import DebateCard from "@/components/UserActivity/DebateCard/DebateCard";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import styles from "./MyActivity.module.scss";
import { Button } from "@/components/ui/Button/Button";
import { ActivityTypes, CardTypes, UserActivity } from "@/types/user";
import { fetchUserActivity } from "@/utils/api/user";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

function MyActivity() {
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);

  const router = useRouter();

  useEffect(() => {
    fetchUserActivity()
      .then((activities) => setActivities(activities))
      .catch(() => setHasLoadFailed(true));
  }, []);

  const ongoingItems = useMemo(() => {
    return activities.filter((a) => a.activityList === ActivityTypes.ONGOING);
  }, [activities]);

  const solvedItems = useMemo(() => {
    return activities.filter((a) => a.activityList === ActivityTypes.SOLVED);
  }, [activities]);

  const renderSection = (title: string, items: UserActivity[]) => (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>

      {items.length ? (
        <CardSlider itemsLabel={`${title.toLowerCase()} items`}>
          {items.map((item) =>
            item.cardType === CardTypes.DEBATE ? (
              <DebateCard key={`debate-${item.debateId}`} cardData={item} />
            ) : (
              <ArgumentCard
                key={`argument-${item.argumentId}`}
                cardData={item}
              />
            ),
          )}
        </CardSlider>
      ) : (
        <p className={styles.empty}>Nothing here yet.</p>
      )}
    </section>
  );

  return (
    <Layout>
      <Page>
        <PageHeader
          title="My Activity"
          actions={<Button onClick={() => router.back()}>Back</Button>}
        />

        {hasLoadFailed ? (
          <p role="alert">
            Couldn&apos;t load your activity. Please reload the page.
          </p>
        ) : (
          <div className={styles.sections}>
            {renderSection("Ongoing", ongoingItems)}
            {renderSection("Solved", solvedItems)}
          </div>
        )}
      </Page>
    </Layout>
  );
}

export default MyActivity;
