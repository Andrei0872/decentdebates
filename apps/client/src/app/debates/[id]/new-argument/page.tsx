"use client";

import Layout from "@/components/Layout/Layout";
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import styles from "./NewArgument.module.scss";
import RichEditor from "@/components/RichEditor/RichEditor";
import { useForm } from "react-hook-form";
import ExportContentPlugin, {
  ExportContentRefData,
} from "@/components/RichEditor/plugins/ExportContentPlugin";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { TextField } from "@/components/ui/TextField/TextField";
import { toast } from "@/components/ui/Toast/toast";
import { useAppDispatch, useAppSelector } from "@/utils/hooks/store";
import { useRequiredUser } from "@/utils/hooks/use-required-user";
import { getErrorMessage, getErrorStatus } from "@/utils/api/error";
import { ErrorMessage } from "@/components/shared/ErrorMessage";
import {
  selectCurrentDebate,
  CurrentDebate,
  DebateArgument,
  ArgumentType,
  setCurrentDebate,
} from "@/store/slices/debates.slice";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { default as DebateArgumentCard } from "@/components/DebateArgument/DebateArgument";
import {
  createArgument,
  CreateArgumentData,
  fetchArgument,
  fetchDebateById,
  fetchDraft,
  saveArgumentAsDraft,
  submitDraft,
  updateDraft,
} from "@/utils/api/debate";
import { getCorrespondingCounterargumentType } from "@/utils/debate";
import { setCurrentUser } from "@/store/slices/user.slice";
import { getDebateDTO } from "@/dtos/debate/get-debate.dto";
import { Button } from "@/components/ui/Button/Button";
import SimpleCollapse from "@/components/SimpleCollapse/SimpleCollapse";
import { useWatch } from "react-hook-form";

interface CounterargumentResult {
  argumentId: number;
  argument: DebateArgument | null;
}

interface CreateArgumentFormData {
  counterargumentId?: number;
  argType: ArgumentType;
  isCounterargument: boolean;
  argumentTitle: string;
}

function NewArgumentContent() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const debateId = params.id;
  const counterargumentIdParam = searchParams.get("counterargumentId");
  const draftId = searchParams.get("draftId");

  const isCounterargumentExplicit = !!counterargumentIdParam;
  const parsedDraftId = draftId ? Number(draftId) : null;

  const crtDebate = useAppSelector(selectCurrentDebate);
  const isLoggedIn = !!useRequiredUser();

  const dispatch = useAppDispatch();
  const isDraft = !!draftId && !Number.isNaN(+draftId);
  const currentDebateId = crtDebate?.metadata.debateId;

  const { register, handleSubmit, getValues, setValue, control } =
    useForm<CreateArgumentFormData>({
      defaultValues: {
        argType: ArgumentType.PRO,
        ...(isCounterargumentExplicit && {
          counterargumentId: +counterargumentIdParam!,
          isCounterargument: true,
          argType: getCorrespondingCounterargumentType(
            crtDebate?.args.find(
              (a) => +a.argumentId === +counterargumentIdParam!,
            ),
          ),
        }),
      },
    });

  const [isCounterargumentExpanded, setIsCounterargumentExpanded] =
    useState(false);
  const [counterargumentResult, setCounterargumentResult] =
    useState<CounterargumentResult | null>(null);
  const [prefilledEditorContent, setPrefilledEditorContent] = useState<
    null | string
  >(null);
  const [isArgumentEditorReady, setIsArgumentEditorReady] = useState(
    () => !isDraft,
  );

  const exportEditorContentRef = useRef<ExportContentRefData>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    if (!debateId || Number.isNaN(+debateId)) {
      router.push("/debates");
      return;
    }

    if (isDraft) {
      fetchDraft(+debateId, parsedDraftId!)
        .then((r) => {
          const { debate, draft } = r;
          dispatch(setCurrentDebate(getDebateDTO(debate)));

          if (draft.counterargumentTo) {
            setValue("counterargumentId", draft.counterargumentTo);
            setValue("isCounterargument", true);
          }

          setValue("argumentTitle", draft.title);
          setValue("argType", draft.argumentType);
          setPrefilledEditorContent(draft.content ?? null);
          setIsArgumentEditorReady(true);
        })
        .catch(() => {
          router.push("/debates");
        });
      return;
    }

    fetchDebateById(+debateId)
      .then((d) => {
        const debate: CurrentDebate = getDebateDTO(d);

        if (counterargumentIdParam && !getValues("argType")) {
          const opposedArgument = debate.args.find(
            (a) => +a.argumentId === +counterargumentIdParam,
          );
          setValue(
            "argType",
            getCorrespondingCounterargumentType(opposedArgument) ??
              ArgumentType.PRO,
          );
        }

        dispatch(setCurrentDebate(debate));
      })
      .catch(() => {
        router.push("/debates");
      });
  }, [
    counterargumentIdParam,
    debateId,
    dispatch,
    getValues,
    isDraft,
    isLoggedIn,
    parsedDraftId,
    router,
    setValue,
  ]);

  const onSubmit = (
    formData: CreateArgumentFormData,
    ev?: React.BaseSyntheticEvent,
  ) => {
    const submitter = (ev?.nativeEvent as SubmitEvent | undefined)?.submitter;
    const isDraftSubmit = submitter?.dataset.isDraft === "true";

    const editor = exportEditorContentRef.current?.getEditor();

    const createdArgument: CreateArgumentData = {
      title: formData.argumentTitle,
      content: JSON.stringify(editor?.getEditorState()),
      argumentType: formData.argType,
      ...(formData.counterargumentId && {
        counterargumentId: +formData.counterargumentId,
      }),
    };

    const action = isDraftSubmit
      ? isUpdatingDraft
        ? parsedDraftId !== null
          ? updateDraft({
              debateId: +debateId,
              draftId: parsedDraftId,
              draftData: createdArgument,
            })
          : Promise.reject(new Error("Draft ID is missing."))
        : currentDebateId
          ? saveArgumentAsDraft(currentDebateId, createdArgument)
          : Promise.reject(new Error("Current debate is missing."))
      : isUpdatingDraft
        ? parsedDraftId !== null
          ? submitDraft({
              debateId: +debateId,
              draftId: parsedDraftId,
              draftData: createdArgument,
            })
          : Promise.reject(new Error("Draft ID is missing."))
        : currentDebateId
          ? createArgument(currentDebateId, createdArgument)
          : Promise.reject(new Error("Current debate is missing."));
    action
      .then((res) => {
        toast.success(res.message);

        const isFirstTimeDraft = isDraftSubmit && !isUpdatingDraft;
        const isDraftSubmitted = !isDraftSubmit && isUpdatingDraft;
        const isDirectlySubmitted = !isDraftSubmit && !isUpdatingDraft;
        const shouldRedirect =
          isFirstTimeDraft || isDraftSubmitted || isDirectlySubmitted;
        if (!shouldRedirect) {
          return;
        }

        setTimeout(() => {
          if (isUpdatingDraft) {
            router.push("/my-activity");
            return;
          }
          if (currentDebateId) {
            router.push(`/debates/${currentDebateId}`);
          }
        }, 1500);
      })
      .catch((err: unknown) => {
        if (getErrorStatus(err) === 401) {
          dispatch(setCurrentUser(null));
          router.push("/");
          return;
        }

        toast.error(getErrorMessage(err));

        setTimeout(() => {
          toast.info(
            "Please try again and, if the error persists, please contact support.",
          );
        }, 1000);
      });
  };

  const redirectBack = () => {
    router.back();
  };

  const isCounterargument =
    useWatch({ control, name: "isCounterargument" }) === true;
  const watchedCounterargumentId = useWatch({
    control,
    name: "counterargumentId",
  });
  const counterargumentId = isCounterargument
    ? watchedCounterargumentId
    : false;
  const argType = useWatch({ control, name: "argType" });
  const argTypeField = register("argType", {
    onChange: () => setValue("counterargumentId", undefined),
  });
  const isPageReady = !!crtDebate;

  const debateArguments = useMemo(() => {
    return crtDebate?.args.filter((arg) => arg.argumentType !== argType);
  }, [argType, crtDebate?.args]);

  useEffect(() => {
    if (!isCounterargument) {
      setValue("counterargumentId", undefined);
    }
  }, [isCounterargument, setValue]);

  useEffect(() => {
    if (!counterargumentId || !currentDebateId || !isCounterargumentExpanded) {
      return;
    }

    let isStale = false;
    const showResult = (argument: DebateArgument | null) => {
      if (!isStale) {
        setCounterargumentResult({ argumentId: +counterargumentId, argument });
      }
    };

    fetchArgument(currentDebateId, counterargumentId)
      .then(showResult)
      .catch(() => showResult(null));

    return () => {
      isStale = true;
    };
  }, [counterargumentId, currentDebateId, isCounterargumentExpanded]);

  const loadedCounterargument =
    counterargumentId &&
    counterargumentResult?.argumentId === +counterargumentId
      ? counterargumentResult
      : null;

  const unexpandedArg = useMemo(() => {
    if (!counterargumentId) {
      return null;
    }
    return crtDebate?.args.find(
      (arg) => +arg.argumentId === +counterargumentId,
    );
  }, [counterargumentId, crtDebate]);

  const isUpdatingDraft = !!prefilledEditorContent;

  return (
    <Page width="narrow">
      <PageHeader
        title={isDraft ? "Updating a draft" : "Adding a new argument"}
        back={<Button onClick={redirectBack}>Back</Button>}
      />

      <div role="status">{isPageReady ? null : <p>Loading…</p>}</div>

      {isPageReady ? (
        <>
          <h2 className={styles.debateTitle}>
            <span className={styles.debateLabel}>Debate</span>
            {crtDebate.metadata.debateTitle}
          </h2>

          <form
            className={styles.form}
            onSubmit={(event) => void handleSubmit(onSubmit)(event)}
          >
            <fieldset className={styles.side}>
              <legend className={styles.label}>Side</legend>
              <div className={styles.sideOptions}>
                <label className={`${styles.option} ${styles.for}`}>
                  <input
                    type="radio"
                    value={ArgumentType.PRO}
                    {...argTypeField}
                  />
                  For
                </label>
                <label className={`${styles.option} ${styles.against}`}>
                  <input
                    type="radio"
                    value={ArgumentType.CON}
                    {...argTypeField}
                  />
                  Against
                </label>
              </div>
            </fieldset>

            <div className={styles.counterargument}>
              <label className={styles.option}>
                <input type="checkbox" {...register("isCounterargument")} />
                This is a counterargument
              </label>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="counterargumentId">
                  Counterargument to
                </label>
                <select
                  id="counterargumentId"
                  className={styles.select}
                  {...register("counterargumentId")}
                  value={watchedCounterargumentId ?? ""}
                  disabled={!isCounterargument}
                >
                  <option value="">Select an argument</option>
                  {debateArguments?.map((arg) => (
                    <option key={arg.argumentId} value={arg.argumentId}>
                      {arg.title}
                    </option>
                  ))}
                </select>
              </div>

              {!!counterargumentId ? (
                <SimpleCollapse
                  expandOnClick={true}
                  header={
                    <span className={styles.counterargumentTitle}>
                      {unexpandedArg?.title}
                    </span>
                  }
                  expandChange={setIsCounterargumentExpanded}
                >
                  {loadedCounterargument?.argument ? (
                    <DebateArgumentCard
                      isExpanded={true}
                      debateArgumentData={loadedCounterargument.argument}
                    />
                  ) : loadedCounterargument ? (
                    <ErrorMessage>
                      The argument could not be loaded. Collapse it and expand
                      it again to retry.
                    </ErrorMessage>
                  ) : (
                    <p role="status">Loading…</p>
                  )}
                </SimpleCollapse>
              ) : null}
            </div>

            <TextField label="Title" {...register("argumentTitle")} />

            {isArgumentEditorReady ? (
              <div className={styles.field}>
                <span className={styles.label}>Your argument</span>
                <RichEditor
                  label="Your argument"
                  containerClassName={styles.editor}
                  additionalPlugins={
                    <ExportContentPlugin ref={exportEditorContentRef} />
                  }
                  configOptions={
                    prefilledEditorContent
                      ? { editorState: prefilledEditorContent }
                      : undefined
                  }
                />
              </div>
            ) : null}

            <div className={styles.actions}>
              <Button variant="primary" type="submit">
                Submit
              </Button>
              <Button data-is-draft={true} type="submit">
                {isUpdatingDraft ? "Update" : "Save"} Draft
              </Button>
            </div>
          </form>
        </>
      ) : null}
    </Page>
  );
}

export default function NewArgument() {
  return (
    <Layout>
      <Suspense>
        <NewArgumentContent />
      </Suspense>
    </Layout>
  );
}
