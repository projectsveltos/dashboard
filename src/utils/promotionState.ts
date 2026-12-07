import { PromotionStage, PromotionSummary } from "@/types/promotion.types";

// Where a stage is. The order is the one the states are listed in.
export type StageState =
  | "notStarted"
  | "pending"
  | "deploying"
  | "retrying"
  | "blocked"
  | "done"
  | "doneWithFailures";

// Where a promotion is, as a whole
export type PromotionState =
  | "blocked"
  | "retrying"
  | "waitingForApproval"
  | "waiting"
  | "deploying"
  | "completed"
  | "completedWithFailures";

type StageStateStyle = {
  // i18n key of the state name
  labelKey: string;
  // Badge variant
  variant: "success" | "warning" | "secondary" | "outline" | "destructive";
};

export const stageStateStyle: Record<StageState, StageStateStyle> = {
  notStarted: { labelKey: "common.stage_not_started", variant: "outline" },
  pending: { labelKey: "common.pending", variant: "secondary" },
  deploying: { labelKey: "common.stage_deploying", variant: "warning" },
  retrying: { labelKey: "common.stage_retrying", variant: "destructive" },
  blocked: { labelKey: "common.stage_blocked", variant: "destructive" },
  done: { labelKey: "common.provisioned", variant: "success" },
  doneWithFailures: {
    labelKey: "common.stage_done_with_failures",
    variant: "success",
  },
};

export const promotionStateStyle: Record<PromotionState, StageStateStyle> = {
  blocked: { labelKey: "common.promotion_blocked", variant: "destructive" },
  retrying: { labelKey: "common.promotion_retrying", variant: "destructive" },
  waitingForApproval: {
    labelKey: "common.promotion_waiting_for_approval",
    variant: "warning",
  },
  waiting: { labelKey: "common.promotion_waiting", variant: "secondary" },
  deploying: { labelKey: "common.stage_deploying", variant: "warning" },
  completed: { labelKey: "common.promotion_completed", variant: "success" },
  completedWithFailures: {
    labelKey: "common.promotion_completed_with_failures",
    variant: "success",
  },
};

// The failed clusters are within what the stage tolerates
export function isWithinFailureLimit(stage: PromotionStage): boolean {
  const failed = stage.clusterCounts?.failed ?? 0;
  return failed <= stage.maxFailedClusters;
}

// Controllers which do not report the counts (v1.18.0 and older) still say when a stage is provisioned and
// which stage they are working on. We cannot say how many clusters are in each state, but we can say where the stage is.
function getStageStateWithoutCounts(stage: PromotionStage): StageState {
  if (stage.lastSuccessfulAppliedTime) {
    return "done";
  }

  const reported = stage.currentStatusDescription || stage.failureMessage;
  return reported || stage.isCurrent ? "deploying" : "notStarted";
}

// Marks the stage the promotion is processing. Needed only to read promotions from controllers which do not
// report the counts.
export function markCurrentStage<T extends PromotionSummary>(promotion: T): T {
  return {
    ...promotion,
    stages: promotion.stages.map((stage) => ({
      ...stage,
      isCurrent: stage.name === promotion.currentStageName,
    })),
  };
}

// A stage is done when every matching cluster is either provisioned or failed (within the limit)
export function getStageState(stage: PromotionStage): StageState {
  const counts = stage.clusterCounts;
  if (!counts) {
    return getStageStateWithoutCounts(stage);
  }

  if (counts.failed > stage.maxFailedClusters) {
    // Sveltos keeps retrying the failed clusters, except the ones it gave up on: the stage is stuck only when
    // those alone are more than it tolerates. Otherwise the failures may still drop to the limit.
    return (stage.failedNonRetriable ?? 0) > stage.maxFailedClusters
      ? "blocked"
      : "retrying";
  }

  const settled = counts.provisioned + counts.failed;
  if (counts.matching > 0 && settled === counts.matching) {
    return counts.failed > 0 ? "doneWithFailures" : "done";
  }

  if (counts.provisioned > 0 || counts.provisioning > 0 || counts.failed > 0) {
    return "deploying";
  }

  return "pending";
}

export function isStageDone(state: StageState): boolean {
  return state === "done" || state === "doneWithFailures";
}

export interface PromotionPosition {
  state: PromotionState;
  // The stage which tells where the promotion is: the blocked one, or the first one which is not done.
  // Absent when every stage is done.
  stage?: PromotionStage;
  // When the promotion waits to start a stage, the stage before it: it is the one which tells why
  gatingStage?: PromotionStage;
}

// Where a promotion is: the first stage which is not done decides
export function getPromotionPosition(
  promotion: PromotionSummary,
): PromotionPosition {
  const stages = promotion.stages;

  const blockedStage = stages.find(
    (stage) => getStageState(stage) === "blocked",
  );
  if (blockedStage) {
    return { state: "blocked", stage: blockedStage };
  }

  const retryingStage = stages.find(
    (stage) => getStageState(stage) === "retrying",
  );
  if (retryingStage) {
    return { state: "retrying", stage: retryingStage };
  }

  const firstNotDone = stages.findIndex(
    (stage) => !isStageDone(getStageState(stage)),
  );
  if (firstNotDone === -1) {
    const withFailures = stages.some(
      (stage) => getStageState(stage) === "doneWithFailures",
    );
    return {
      state: withFailures ? "completedWithFailures" : "completed",
    };
  }

  const stage = stages[firstNotDone];
  const state = getStageState(stage);
  if (state === "deploying") {
    return { state: "deploying", stage };
  }

  // Nothing is being deployed in this stage: the previous stage decides how the pipeline moves on
  const previous = firstNotDone > 0 ? stages[firstNotDone - 1] : undefined;
  if (previous?.trigger === "manual") {
    return { state: "waitingForApproval", stage, gatingStage: previous };
  }

  return { state: "waiting", stage, gatingStage: previous };
}

// The stage which does not start until somebody approves it, if the promotion is waiting for that
export function getAwaitingApprovalStageName(
  position: PromotionPosition,
): string | undefined {
  return position.state === "waitingForApproval"
    ? position.stage?.name
    : undefined;
}

// The controller reports one failure message per stage, which names only the first cluster it met. When clusters
// failed, the cluster list of the stage tells which ones and why, so the stage message would only be inconsistent
// with the counts.
export function getStageFailureMessage(
  stage: PromotionStage,
): string | undefined {
  if ((stage.clusterCounts?.failed ?? 0) > 0) {
    return undefined;
  }
  return stage.failureMessage || undefined;
}

// The promotion needs somebody to look at it. A promotion which retries failed clusters is still in progress, but
// the failures are worth a look: it is in both the "needs attention" and "in progress" lists.
export function needsAttention(state: PromotionState): boolean {
  return (
    state === "blocked" ||
    state === "retrying" ||
    state === "waitingForApproval"
  );
}

export type PromotionFilter = "all" | "attention" | "inProgress" | "completed";

export const promotionFilters: PromotionFilter[] = [
  "all",
  "attention",
  "inProgress",
  "completed",
];

export function matchesPromotionFilter(
  state: PromotionState,
  filter: PromotionFilter,
): boolean {
  switch (filter) {
    case "attention":
      return needsAttention(state);
    case "inProgress":
      return (
        state === "deploying" || state === "waiting" || state === "retrying"
      );
    case "completed":
      return state === "completed" || state === "completedWithFailures";
    default:
      return true;
  }
}

export type StageSegments = {
  provisioned: number;
  provisioning: number;
  pending: number;
  failed: number;
};

// Width, in percent, of each part of the bar of a stage. Without counts (older controllers) the whole bar
// follows the state of the stage.
export function getStageSegments(stage: PromotionStage): StageSegments {
  const counts = stage.clusterCounts;
  if (!counts) {
    const state = getStageState(stage);
    return {
      provisioned: isStageDone(state) ? 100 : 0,
      provisioning: state === "deploying" ? 100 : 0,
      pending: isStageDone(state) || state === "deploying" ? 0 : 100,
      failed: 0,
    };
  }

  if (counts.matching <= 0) {
    return { provisioned: 0, provisioning: 0, pending: 100, failed: 0 };
  }

  const percent = (value: number) => (value / counts.matching) * 100;
  const provisioned = percent(counts.provisioned);
  const provisioning = percent(counts.provisioning);
  const failed = percent(counts.failed);

  return {
    provisioned,
    provisioning,
    failed,
    pending: Math.max(0, 100 - provisioned - provisioning - failed),
  };
}
