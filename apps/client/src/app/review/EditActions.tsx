import { useRef } from "react";
import buttonStyles from "@/styles/shared/button.module.scss";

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
      <button
        ref={mainButtonRef}
        className={`${buttonStyles.button} ${isEditing ? `${buttonStyles.primary} ${buttonStyles.contained}` : ""}`}
        onClick={isEditing ? onSave : onEdit}
        type="button"
      >
        {isEditing ? "Save changes" : editLabel}
      </button>

      {isEditing ? (
        <button
          className={`${buttonStyles.button} ${buttonStyles.danger}`}
          onClick={cancel}
          type="button"
        >
          Cancel changes
        </button>
      ) : null}
    </>
  );
}
