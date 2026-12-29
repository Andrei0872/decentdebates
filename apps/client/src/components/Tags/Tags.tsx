"use client";

import { Tag } from "@/types/tag";
import { Combobox } from "@base-ui/react/combobox";
import { Check, Plus, X } from "lucide-react";
import {
  forwardRef,
  KeyboardEvent,
  useId,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import styles from "./Tags.module.scss";

interface Props {
  debateTags: Tag[];
  canCreateTags?: boolean;
  label?: string;
}

export interface TagsRef {
  getSelectedTags: () => { tags: Tag[]; createdTags: string[] };
}

type Option =
  | { kind: "existing"; name: string; tag: Tag }
  | { kind: "created"; name: string }
  | { kind: "create"; name: string };

const normalize = (text: string) => text.trim().toLowerCase();

const getOptionText = (option: Option) =>
  option.kind === "create" ? `Create "${option.name}"` : option.name;

const describeChange = (previous: Option[], next: Option[]) => {
  const added = next.find((option) => !previous.includes(option));
  if (added) {
    return added.kind === "created"
      ? `Added new tag ${added.name}`
      : `Added ${added.name}`;
  }
  if (!next.length) {
    return "All tags removed";
  }
  const removed = previous.find((option) => !next.includes(option));
  return removed ? `Removed ${removed.name}` : "";
};

const Tags = forwardRef<TagsRef, Props>(function Tags(
  { debateTags, canCreateTags = false, label = "Tags" },
  ref,
) {
  const inputId = useId();
  const removeHintId = useId();
  const [existingOptions] = useState<Option[]>(() =>
    debateTags.map((tag) => ({ kind: "existing", name: tag.name, tag })),
  );
  const [createdOptions, setCreatedOptions] = useState<Option[]>([]);
  const [selected, setSelected] = useState<Option[]>([]);
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");

  useImperativeHandle(
    ref,
    () => ({
      getSelectedTags: () => ({
        tags: selected.flatMap((option) =>
          option.kind === "existing" ? [option.tag] : [],
        ),
        createdTags: selected.flatMap((option) =>
          option.kind === "created" ? [option.name] : [],
        ),
      }),
    }),
    [selected],
  );

  const options = useMemo(
    () => [...existingOptions, ...createdOptions],
    [existingOptions, createdOptions],
  );

  const visibleOptions = useMemo(() => {
    const search = normalize(query);
    const matches = options.filter((option) =>
      normalize(option.name).includes(search),
    );
    const isKnown = options.some((option) => normalize(option.name) === search);
    if (!canCreateTags || !search || isKnown) {
      return matches;
    }
    const createOption: Option = { kind: "create", name: query.trim() };
    return [...matches, createOption];
  }, [options, query, canCreateTags]);

  const handleValueChange = (
    value: Option[],
    details: Combobox.Root.ChangeEventDetails,
  ) => {
    if (details.reason === "escape-key") {
      details.cancel();
      details.allowPropagation();
      return;
    }

    const next = value.map(
      (option): Option =>
        option.kind === "create"
          ? { kind: "created", name: option.name }
          : option,
    );
    const newlyCreated = next.filter(
      (option) => option.kind === "created" && !createdOptions.includes(option),
    );

    setSelected(next);
    setAnnouncement(describeChange(selected, next));
    if (details.reason === "clear-press") {
      setCreatedOptions([]);
    } else if (newlyCreated.length) {
      setCreatedOptions([...createdOptions, ...newlyCreated]);
    }
    if (details.reason === "item-press") {
      setQuery("");
    }
  };

  const handleOpenChange = (
    open: boolean,
    details: Combobox.Root.OpenChangeEventDetails,
  ) => {
    if (!open && details.reason === "item-press") {
      details.cancel();
    }
  };

  const preventFormSubmit = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
    }
  };

  return (
    <Combobox.Root
      multiple
      autoHighlight
      items={options}
      filteredItems={visibleOptions}
      itemToStringLabel={getOptionText}
      value={selected}
      onValueChange={handleValueChange}
      inputValue={query}
      onInputValueChange={setQuery}
      onOpenChange={handleOpenChange}
    >
      <div className={styles.field}>
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
        <Combobox.InputGroup className={styles.control}>
          <Combobox.Chips
            className={styles.chips}
            aria-label={selected.length ? `Selected: ${label}` : undefined}
          >
            {selected.map((option) => (
              <Combobox.Chip
                key={`${option.kind}-${option.name}`}
                className={styles.chip}
                role="group"
                aria-label={
                  option.kind === "created"
                    ? `${option.name}, new tag`
                    : option.name
                }
                aria-describedby={removeHintId}
              >
                {option.kind === "created" ? (
                  <span className={styles.badge}>New</span>
                ) : null}
                <span className={styles.name}>{option.name}</span>
                <Combobox.ChipRemove
                  className={styles.remove}
                  aria-label={`Remove ${option.name}`}
                >
                  <X aria-hidden size={16} />
                </Combobox.ChipRemove>
              </Combobox.Chip>
            ))}
            <Combobox.Input
              id={inputId}
              className={styles.input}
              placeholder={selected.length ? undefined : "Search tags…"}
              aria-description={
                selected.length
                  ? `${selected.length} selected. From the start of the input, press Left Arrow to reach the selected tags`
                  : undefined
              }
              onKeyDown={preventFormSubmit}
            />
          </Combobox.Chips>
          <Combobox.Clear
            className={styles.clear}
            aria-label="Clear all tags"
            tabIndex={0}
          >
            <X aria-hidden size={20} />
          </Combobox.Clear>
          <span id={removeHintId} hidden>
            Press Backspace or Delete to remove
          </span>
          <span className={styles.announcement} role="status">
            {announcement}
          </span>
        </Combobox.InputGroup>
      </div>

      <Combobox.Portal>
        <Combobox.Positioner className={styles.positioner} sideOffset={8}>
          <Combobox.Popup className={styles.popup}>
            <Combobox.Status className={styles.announcement}>
              {announcement}
            </Combobox.Status>
            <Combobox.Empty>
              <p className={styles.empty}>No matching tags</p>
            </Combobox.Empty>
            <Combobox.List className={styles.list} aria-label={label}>
              {(option: Option) => (
                <Combobox.Item
                  key={`${option.kind}-${option.name}`}
                  className={styles.item}
                  value={option}
                >
                  <span className={styles.icon} aria-hidden>
                    {option.kind === "create" ? (
                      <Plus size={16} />
                    ) : (
                      <Combobox.ItemIndicator>
                        <Check size={16} />
                      </Combobox.ItemIndicator>
                    )}
                  </span>
                  <span className={styles.name}>{getOptionText(option)}</span>
                  {option.kind === "created" ? (
                    <span className={styles.badge}>New</span>
                  ) : null}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
});

export default Tags;
