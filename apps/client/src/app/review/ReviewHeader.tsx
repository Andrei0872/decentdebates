import { useRouter } from "next/navigation";
import { ReactNode } from "react";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button/Button";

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
      back={<Button onClick={() => router.back()}>Back</Button>}
    />
  );
}
