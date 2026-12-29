import { useRef } from "react";
import { Button } from "@/components/ui/Button/Button";

interface Props {
  isEditing: boolean;
  editLabel: string;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}

export function EditActions(props: Props) {
  const { isEditing, editLabel, onEdit, onSave, onCancel } = props;

  const mainButtonRef = useRef<HTMLButtonElement>(null);

  const cancel = () => {
    onCancel();
    mainButtonRef.current?.focus();
  };

  return (
    <>
      <Button
        ref={mainButtonRef}
        variant={isEditing ? "primary" : undefined}
        onClick={isEditing ? onSave : onEdit}
      >
        {isEditing ? "Save changes" : editLabel}
      </Button>

      {isEditing ? (
        <Button variant="danger" onClick={cancel}>
          Cancel changes
        </Button>
      ) : null}
    </>
  );
}
