import Layout from "@/components/Layout/Layout";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import styles from "@/styles/About.module.scss";

export default function About() {
  return (
    <Layout>
      <Page width="narrow">
        <PageHeader title="About" />

        <p className={styles.content}>
          Lorem ipsum dolor sit amet consectetur adipisicing elit. Est beatae
          necessitatibus dolores itaque blanditiis, ipsum voluptate corporis
          odio mollitia quod perferendis maiores culpa totam sunt officiis
          quidem magnam ab temporibus?
        </p>
      </Page>
    </Layout>
  );
}
