import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { RefObject, useSyncExternalStore } from "react";
import RichEditor from "@/components/RichEditor/RichEditor";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import { DebateArgument } from "@/store/slices/debates.slice";
import styles from "./ReviewArgument.module.scss";

const SIDE_BY_SIDE_QUERY = "(min-width: 64rem)";

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(SIDE_BY_SIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  counterargument: DebateArgument | null;
  hasLoadError: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export function CounterargumentPanel(props: Props) {
  const {
    isOpen,
    onClose,
    title,
    counterargument,
    hasLoadError,
    containerRef,
    triggerRef,
  } = props;

  const isSideBySide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(SIDE_BY_SIDE_QUERY).matches,
    () => false,
  );

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      modal={!isSideBySide}
      disablePointerDismissal
    >
      <Dialog.Portal container={containerRef}>
        <Dialog.Popup className={styles.panel} finalFocus={triggerRef}>
          <div className={styles.panelHeader}>
            <Dialog.Title className={styles.panelTitle}>{title}</Dialog.Title>
            <Dialog.Close
              className={styles.panelClose}
              aria-label="Close counterargument panel"
            >
              <X aria-hidden size={20} />
            </Dialog.Close>
          </div>

          {counterargument ? (
            <RichEditor
              containerClassName={styles.readOnlyEditor}
              configOptions={{
                editable: false,
                editorState: counterargument.content,
              }}
            />
          ) : hasLoadError ? (
            <ErrorMessage>
              The argument could not be loaded. Close this panel and open it
              again to retry.
            </ErrorMessage>
          ) : (
            <p role="status">Loading...</p>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
