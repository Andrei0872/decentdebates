"use client";

import styles from "@/styles/Contribute.module.scss";
import Layout from "@/components/Layout/Layout";
import SimpleCollapse from "@/components/SimpleCollapse/SimpleCollapse";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";

export default function Contribute() {
  return (
    <Layout>
      <Page width="narrow">
        <PageHeader title="Contribute" />

        <div className={styles.content}>
          <p>
            <span className={styles.name}>DecentDebates</span> is a community
            effort. If you&apos;d like to be part of this community of dedicated
            and wonderful people, here are a few ways to do that:
          </p>

          <div className={styles.topics}>
            <SimpleCollapse header="Be respectful to others">
              Lorem ipsum dolor sit amet consectetur, adipisicing elit.
              Laudantium nemo aliquid facilis quas nostrum iste quidem deleniti
              labore tempore molestias?
            </SimpleCollapse>

            <SimpleCollapse header="Leave a suggestion/complaint">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Veritatis
              illum expedita neque consequuntur provident quibusdam, asperiores
              cum illo at nostrum. Dolore natus eveniet asperiores porro iure
              culpa corrupti, in reiciendis enim aperiam consectetur ad harum
              quos non eligendi, accusamus optio?
            </SimpleCollapse>

            <SimpleCollapse header="Become a moderator">
              Lorem ipsum dolor sit amet, consectetur adipisicing elit. Nesciunt
              est exercitationem, adipisci asperiores tempora incidunt, quis
              minus, aperiam quod et dolores facilis fuga at voluptatibus?
            </SimpleCollapse>

            <SimpleCollapse header="Take part into debates">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam
              ab reprehenderit id expedita eos voluptatibus quis non illum.
              Reprehenderit recusandae impedit numquam nisi, cum voluptatibus
              autem molestias consectetur minus ab quisquam nulla alias sit
              saepe blanditiis ullam velit harum tempora excepturi distinctio
              soluta? Corrupti nesciunt expedita magnam, eaque minima quidem.
            </SimpleCollapse>
          </div>
        </div>
      </Page>
    </Layout>
  );
}
