import { useRouter } from "next/navigation";
import { ReactNode } from "react";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import buttonStyles from "@/styles/shared/button.module.scss";

interface Props {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function ReviewHeader({ title, meta, actions }: Props) {
  const router = useRouter();

  return (
    <PageHeader
      title={title}
      meta={meta}
      actions={actions}
      back={
        <button
          className={buttonStyles.button}
          onClick={() => router.back()}
          type="button"
        >
          Back
        </button>
      }
    />
  );
}
