"use client";

import Layout from "@/components/Layout/Layout";
import Link from "next/link";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronRight, MessageSquarePlus, MessagesSquare } from "lucide-react";
import styles from "@/styles/DebatePage.module.scss";
import DebateArgumentCard from "@/components/DebateArgument/DebateArgument";
import { Menu, MenuItem } from "@/components/ui/Menu/Menu";
import { Page } from "@/components/ui/Page/Page";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import {
  ArgumentType,
  CurrentDebate,
  DebateArgument,
  selectExpandedArgumentsIDs,
  selectCurrentDebate,
  setCurrentDebate,
  removeExpandedArgumentID,
  addExpandedArgumentID,
} from "@/store/slices/debates.slice";
import { useRouter, useParams, usePathname } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/utils/hooks/store";
import { fetchArgument } from "@/utils/api/debate";
import { selectCurrentUser } from "@/store/slices/user.slice";
import buttonStyles from "@/styles/shared/button.module.scss";

interface Props {
  debateInfo: CurrentDebate;
}

export function DebatePageClient({ debateInfo }: Props) {
  const crtDebate = useAppSelector(selectCurrentDebate);
  const dispatch = useAppDispatch();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    dispatch(setCurrentDebate(debateInfo));
    return () => {
      dispatch(setCurrentDebate(null));
    };
  }, [debateInfo, dispatch]);

  const { metadata, args } = crtDebate ?? debateInfo;

  const [counterargumentsOfArgId, setCounterargumentsOfArgId] = useState<
    number | null
  >(null);
  const [counterargumentsOfArgHistory, setCounterargumentsOfArgHistory] =
    useState<number[]>([]);
  const [detailedArgs, setDetailedArgs] = useState(args ?? []);
  const argumentsRef = useRef<HTMLElement>(null);

  const expandedArgumentsIDsArray = useAppSelector(selectExpandedArgumentsIDs);
  const crtUser = useAppSelector(selectCurrentUser);

  const expandedArgumentsIDs = useMemo(() => {
    return new Set(expandedArgumentsIDsArray);
  }, [expandedArgumentsIDsArray]);

  const inspectedCounterargsOfArgument = useMemo(() => {
    if (!counterargumentsOfArgId) {
      return null;
    }
    return detailedArgs.find((a) => +a.argumentId === +counterargumentsOfArgId);
  }, [counterargumentsOfArgId, detailedArgs]);

  const inspectCounterargumentsOf = useCallback(
    (arg: DebateArgument) => {
      const isSameArgumentInspected =
        arg.argumentId === counterargumentsOfArgId;
      if (isSameArgumentInspected) {
        return;
      }
      setCounterargumentsOfArgId(arg.argumentId);
      const historyIdx = counterargumentsOfArgHistory.findIndex(
        (id) => id === arg.argumentId,
      );
      const isPartOfHistory = historyIdx !== -1;
      if (isPartOfHistory) {
        setCounterargumentsOfArgHistory(
          counterargumentsOfArgHistory.slice(0, historyIdx + 1),
        );
      } else {
        setCounterargumentsOfArgHistory([
          ...counterargumentsOfArgHistory,
          arg.argumentId,
        ]);
      }
    },
    [counterargumentsOfArgHistory, counterargumentsOfArgId],
  );

  const pros = useMemo(() => {
    if (!counterargumentsOfArgId) {
      return detailedArgs.filter((a) => a.argumentType === ArgumentType.PRO);
    }
    if (inspectedCounterargsOfArgument?.argumentType === ArgumentType.PRO) {
      return [inspectedCounterargsOfArgument];
    }
    return detailedArgs.filter(
      (a) =>
        a.argumentType === ArgumentType.PRO &&
        a.counterargumentTo === inspectedCounterargsOfArgument?.argumentId,
    );
  }, [counterargumentsOfArgId, detailedArgs, inspectedCounterargsOfArgument]);

  const cons = useMemo(() => {
    if (!counterargumentsOfArgId) {
      return detailedArgs.filter((a) => a.argumentType === ArgumentType.CON);
    }
    if (inspectedCounterargsOfArgument?.argumentType === ArgumentType.CON) {
      return [inspectedCounterargsOfArgument];
    }
    return detailedArgs.filter(
      (a) =>
        a.argumentType === ArgumentType.CON &&
        a.counterargumentTo === inspectedCounterargsOfArgument?.argumentId,
    );
  }, [counterargumentsOfArgId, detailedArgs, inspectedCounterargsOfArgument]);

  const threadArguments = useMemo(() => {
    return counterargumentsOfArgHistory.flatMap(
      (id) => detailedArgs.find((arg) => arg.argumentId === id) ?? [],
    );
  }, [counterargumentsOfArgHistory, detailedArgs]);

  const onCollapseArgument = (argId: number) => {
    dispatch(removeExpandedArgumentID({ id: argId }));
  };

  const onReadArgument = (argId: number) => {
    if (expandedArgumentsIDs.has(argId)) {
      return;
    }
    const debateId = Number(params.id);
    if (Number.isNaN(debateId)) {
      return;
    }
    fetchArgument(debateId, argId).then((arg) => {
      dispatch(addExpandedArgumentID({ id: argId }));
      setDetailedArgs((current) =>
        current.map((a) =>
          a.argumentId !== argId ? a : { ...a, content: arg.content },
        ),
      );
    });
  };

  const addCounterargument = (arg: DebateArgument) => {
    router.push(`${pathname}/new-argument?counterargumentId=${arg.argumentId}`);
  };

  const disableInspectCounterargumentsMode = () => {
    setCounterargumentsOfArgId(null);
    setCounterargumentsOfArgHistory([]);
    argumentsRef.current?.focus();
  };

  const isAuthenticatedUser = !!crtUser;
  const isInspectingCounterargumentsOfArg = !!inspectedCounterargsOfArgument;

  const renderActions = (arg: DebateArgument) => {
    const items: MenuItem[] = [
      {
        label: "See the counterarguments",
        icon: <MessagesSquare aria-hidden size={18} />,
        disabled:
          !arg.counterarguments?.length ||
          arg.argumentId === counterargumentsOfArgId,
        onSelect: () => inspectCounterargumentsOf(arg),
      },
    ];
    if (isAuthenticatedUser) {
      items.unshift({
        label: "Add counterargument",
        icon: <MessageSquarePlus aria-hidden size={18} />,
        onSelect: () => addCounterargument(arg),
      });
    }
    return <Menu label={`Actions for ${arg.title}`} items={items} />;
  };

  const renderSide = (
    title: string,
    colourClassName: string,
    sideArguments: DebateArgument[],
  ) => (
    <div>
      <div className={`${styles.sideHeader} ${colourClassName}`}>
        <h2 className={styles.sideTitle}>{title}</h2>
        <p className={styles.count}>
          {sideArguments.length}{" "}
          {sideArguments.length === 1 ? "argument" : "arguments"}
        </p>
      </div>
      {sideArguments.length ? (
        <ul>
          {sideArguments.map((arg) => (
            <li className={styles.argument} key={arg.argumentId}>
              <DebateArgumentCard
                additionalActions={renderActions(arg)}
                isExpanded={expandedArgumentsIDs.has(arg.argumentId)}
                readArgument={onReadArgument}
                collapseArgument={onCollapseArgument}
                debateArgumentData={arg}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>
          {isInspectingCounterargumentsOfArg
            ? "No counterarguments on this side."
            : "No arguments on this side yet."}
        </p>
      )}
    </div>
  );

  if (!crtDebate && !debateInfo) {
    return null;
  }

  return (
    <Layout>
      <Page>
        <PageHeader
          title={<span data-testid="debate-title">{metadata.debateTitle}</span>}
          back={<Link href="/debates">Back to debates</Link>}
          actions={
            isAuthenticatedUser ? (
              <>
                <Link
                  className={`${buttonStyles.button} ${buttonStyles.primary} ${buttonStyles.contained} ${styles.linkButton}`}
                  href={`${pathname}/new-argument`}
                >
                  Add an argument
                </Link>
                <button className={buttonStyles.button} type="button">
                  Subscribe to discussion
                </button>
              </>
            ) : null
          }
        />

        <div
          className={
            isInspectingCounterargumentsOfArg ? styles.thread : undefined
          }
        >
          <div role="status">
            {isInspectingCounterargumentsOfArg ? (
              <p>
                You&apos;re now in a thread of arguments and counterarguments.
              </p>
            ) : null}
          </div>
          {isInspectingCounterargumentsOfArg ? (
            <>
              <button
                className={buttonStyles.button}
                onClick={disableInspectCounterargumentsMode}
                type="button"
              >
                Show all arguments
              </button>
              <nav className={styles.breadcrumbs} aria-label="Argument thread">
                <ol>
                  {threadArguments.map((arg, index) => (
                    <li className={styles.breadcrumb} key={arg.argumentId}>
                      {index > 0 ? (
                        <ChevronRight aria-hidden size={16} />
                      ) : null}
                      <button
                        type="button"
                        className={styles.breadcrumbButton}
                        aria-current={
                          arg.argumentId === counterargumentsOfArgId
                            ? "location"
                            : undefined
                        }
                        onClick={() => inspectCounterargumentsOf(arg)}
                      >
                        {arg.title}
                      </button>
                    </li>
                  ))}
                </ol>
              </nav>
            </>
          ) : null}
        </div>

        <section
          ref={argumentsRef}
          className={styles.arguments}
          aria-label="Arguments"
          tabIndex={-1}
        >
          {renderSide("For", styles.for, pros)}
          {renderSide("Against", styles.against, cons)}
        </section>
      </Page>
    </Layout>
  );
}
