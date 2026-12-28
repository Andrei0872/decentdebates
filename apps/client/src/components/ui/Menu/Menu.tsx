"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Ellipsis } from "lucide-react";
import { ReactNode } from "react";
import styles from "./Menu.module.scss";

export interface MenuItem {
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  testId?: string;
}

interface Props {
  label: string;
  items: MenuItem[];
  triggerTestId?: string;
}

export function Menu({ label, items, triggerTestId }: Props) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger
        className={styles.trigger}
        aria-label={label}
        data-testid={triggerTestId}
      >
        <Ellipsis aria-hidden size={20} />
      </BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={4} align="end">
          <BaseMenu.Popup className={styles.popup}>
            {items.map((item) => (
              <BaseMenu.Item
                key={item.label}
                className={styles.item}
                disabled={item.disabled}
                onClick={item.onSelect}
                data-testid={item.testId}
              >
                {item.icon}
                {item.label}
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
