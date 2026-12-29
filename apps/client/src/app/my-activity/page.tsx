"use client";

import CardSlider from "@/components/CardSlider/CardSlider";
import Layout from "@/components/Layout/Layout";
import ArgumentCard from "@/components/UserActivity/ArgumentCard/ArgumentCard";
import DebateCard from "@/components/UserActivity/DebateCard/DebateCard";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import styles from "@/styles/MyActivity.module.scss";
import buttonStyles from "@/styles/shared/button.module.scss";
import { ActivityTypes, CardTypes, UserActivity } from "@/types/user";
import { fetchUserActivity } from "@/utils/api/user";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

function MyActivity() {
  const [activities, setActivities] = useState<UserActivity[]>([]);

  const router = useRouter();

  useEffect(() => {
    fetchUserActivity().then((activities) => setActivities(activities));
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
          actions={
            <button
              className={buttonStyles.button}
              onClick={() => router.back()}
              type="button"
            >
              Back
            </button>
          }
        />

        <div className={styles.sections}>
          {renderSection("Ongoing", ongoingItems)}
          {renderSection("Solved", solvedItems)}
        </div>
      </Page>
    </Layout>
  );
}

export default MyActivity;
