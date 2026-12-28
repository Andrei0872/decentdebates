import { Tag } from "@/types/tag";
import { debounce } from "@/utils/debounce";
import { useMemo, useRef, useState } from "react";
import { TextField } from "../ui/TextField/TextField";
import SimpleCollapse from "../SimpleCollapse/SimpleCollapse";
import Tags, { TagsRef } from "../Tags/Tags";
import styles from "./DebateFilters.module.scss";
import buttonStyles from "@/styles/shared/button.module.scss";
import { useForm } from "react-hook-form";

const SEARCH_DEBOUNCE_MS = 500;

export interface AppliedDebateFilters {
  query?: string;
  tags?: string[];
  tags_match?: string;
}

interface Props {
  debateTags: Tag[];
  applyFilters: (filters: AppliedDebateFilters) => void;
}

function DebateFilters(props: Props) {
  const [shouldUseTagsFilter, setShouldUseTagsFilter] = useState(false);

  const inputFilterRef = useRef<HTMLInputElement | null>(null);
  const tagFiltersRef = useRef<TagsRef | null>(null);

  const { getValues, register } = useForm<{
    tagsMatchingStrategy: "all" | "any";
  }>({
    defaultValues: {
      tagsMatchingStrategy: "any",
    },
  });

  const runDebounced = useMemo(
    () => debounce((callback: () => void) => callback(), SEARCH_DEBOUNCE_MS),
    [],
  );

  const applyFilters = () => {
    const filters: AppliedDebateFilters = {
      query: inputFilterRef.current?.value,
      ...(shouldUseTagsFilter && {
        tags: getFilterTags(),
        tags_match: getValues().tagsMatchingStrategy,
      }),
    };
    props.applyFilters(filters);
  };

  const getFilterTags = () => {
    if (!tagFiltersRef.current) {
      return undefined;
    }

    const { tags } = tagFiltersRef.current.getSelectedTags();
    if (!tags.length) {
      return undefined;
    }

    return tags.map((t) => t.id.toString());
  };

  const onExpandChange = (isExpanded: boolean) => {
    setShouldUseTagsFilter(isExpanded);
  };

  return (
    <div className={styles.filters}>
      <TextField
        label="Search by title"
        ref={inputFilterRef}
        onChange={() => runDebounced(applyFilters)}
      />

      <SimpleCollapse expandChange={onExpandChange} header="Tags">
        <div className={styles.tagFilter}>
          <Tags
            ref={tagFiltersRef}
            debateTags={props.debateTags}
            label="Filter by tags"
          />

          <fieldset className={styles.matching}>
            <legend className={styles.legend}>Match tags</legend>
            <label className={styles.option}>
              <input
                {...register("tagsMatchingStrategy")}
                type="radio"
                value="all"
              />
              All
            </label>
            <label className={styles.option}>
              <input
                {...register("tagsMatchingStrategy")}
                type="radio"
                value="any"
              />
              Any
            </label>
          </fieldset>

          <button
            onClick={applyFilters}
            className={`${buttonStyles.button} ${buttonStyles.outlined} ${styles.apply}`}
            type="button"
          >
            Apply filters
          </button>
        </div>
      </SimpleCollapse>
    </div>
  );
}

export default DebateFilters;
