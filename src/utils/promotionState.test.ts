import { describe, expect, it } from "vitest";

import {
  PromotionDetails,
  PromotionStage,
  PromotionStageDetails,
  PromotionSummary,
  PromotionTrigger,
  StageClusterCounts,
} from "@/types/promotion.types";
import {
  getApprovalAction,
  getAwaitingApprovalStageName,
  getPromotionPosition,
  getPromotionRefetchInterval,
  getStageFailureMessage,
  getStageNotReadyToApprove,
  getStageSegments,
  getStageState,
  markCurrentStage,
  matchesPromotionFilter,
  needsAttention,
  PROMOTION_REFRESH_INTERVAL_MS,
} from "@/utils/promotionState";

function counts(
  matching: number,
  provisioned: number,
  provisioning: number,
  pending: number,
  failed: number,
): StageClusterCounts {
  return { matching, provisioned, provisioning, pending, failed };
}

// Like the controller, which marks a stage as applied once all its clusters are provisioned (or failed within what the
// stage tolerates)
function stage(
  name: string,
  trigger: PromotionTrigger,
  clusterCounts?: StageClusterCounts,
  maxFailedClusters = 0,
): PromotionStage {
  const settled =
    clusterCounts !== undefined &&
    clusterCounts.matching > 0 &&
    clusterCounts.provisioned + clusterCounts.failed === clusterCounts.matching;

  return {
    name,
    trigger,
    maxFailedClusters,
    waitForPausedClusters: true,
    clusterProfileName: `promotion-${name}`,
    clusterCounts,
    lastSuccessfulAppliedTime: settled ? "2026-12-16T18:34:43Z" : undefined,
  };
}

function promotion(...stages: PromotionStage[]): PromotionSummary {
  return {
    name: "promotion",
    deployed: { helmCharts: 0, policyRefs: 0, kustomizationRefs: 0 },
    stages,
  };
}

describe("getStageState", () => {
  it("is notStarted until the controller reports anything about the stage", () => {
    expect(getStageState(stage("qa", "auto"))).toBe("notStarted");
  });

  it("is done when the controller reports no counts but a successful apply", () => {
    const applied = {
      ...stage("qa", "auto"),
      lastSuccessfulAppliedTime: "2026-12-07T13:51:32Z",
    };
    expect(getStageState(applied)).toBe("done");
  });

  it("is deploying when it is the current stage and nothing else is reported", () => {
    expect(getStageState({ ...stage("qa", "auto"), isCurrent: true })).toBe(
      "deploying",
    );
  });

  it("marks only the current stage", () => {
    const marked = markCurrentStage({
      ...promotion(stage("qa", "auto"), stage("prod", "")),
      currentStageName: "prod",
    });
    expect(marked.stages.map((s) => s.isCurrent)).toEqual([false, true]);
  });

  it("is deploying when the controller reports a message but no counts", () => {
    const withMessage = {
      ...stage("qa", "auto"),
      currentStatusDescription: "Clusters are being provisioned",
    };
    expect(getStageState(withMessage)).toBe("deploying");
  });

  it("is pending when nothing is deployed yet", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 0, 0, 5, 0)))).toBe(
      "pending",
    );
  });

  it("is still deploying when every cluster is provisioned but the controller has not marked the stage as applied", () => {
    const provisioned = {
      ...stage("qa", "manual", counts(1, 1, 0, 0, 0)),
      lastSuccessfulAppliedTime: undefined,
    };
    expect(getStageState(provisioned)).toBe("deploying");
  });

  it("is deploying when a cluster is being provisioned", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 1, 1, 3, 0)))).toBe(
      "deploying",
    );
  });

  it("is deploying when some are provisioned and the others wait for a free slot", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 2, 0, 3, 0)))).toBe(
      "deploying",
    );
  });

  it("is done when every cluster is provisioned", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 5, 0, 0, 0)))).toBe(
      "done",
    );
  });

  it("is done with failures when the failed clusters are within the limit", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 4, 0, 0, 1), 1))).toBe(
      "doneWithFailures",
    );
  });

  it("is retrying when more clusters failed than the limit allows but Sveltos retries them", () => {
    expect(getStageState(stage("qa", "auto", counts(5, 2, 1, 0, 2), 1))).toBe(
      "retrying",
    );
    expect(getStageState(stage("qa", "auto", counts(5, 4, 0, 0, 1), 0))).toBe(
      "retrying",
    );
  });

  it("is retrying while the clusters Sveltos gave up on are within the limit", () => {
    const retrying = {
      ...stage("qa", "auto", counts(5, 2, 1, 0, 3), 1),
      failedNonRetriable: 1,
    };
    expect(getStageState(retrying)).toBe("retrying");
  });

  it("is blocked when the clusters Sveltos gave up on are more than the limit allows", () => {
    const blocked = {
      ...stage("qa", "auto", counts(5, 2, 1, 0, 2), 1),
      failedNonRetriable: 2,
    };
    expect(getStageState(blocked)).toBe("blocked");

    const noneTolerated = {
      ...stage("qa", "auto", counts(5, 4, 0, 0, 1), 0),
      failedNonRetriable: 1,
    };
    expect(getStageState(noneTolerated)).toBe("blocked");
  });

  it("is not done when a stage selects no cluster", () => {
    expect(getStageState(stage("qa", "auto", counts(0, 0, 0, 0, 0)))).toBe(
      "pending",
    );
  });
});

describe("getStageFailureMessage", () => {
  const message = "ClusterSummary a-qa-sveltos-one is not yet provisioned.";

  it("keeps the controller message when no cluster is known to have failed", () => {
    expect(
      getStageFailureMessage({
        ...stage("qa", "auto", counts(2, 1, 1, 0, 0)),
        failureMessage: message,
      }),
    ).toBe(message);
    expect(
      getStageFailureMessage({
        ...stage("qa", "auto"),
        failureMessage: message,
      }),
    ).toBe(message);
  });

  it("drops it when clusters failed: it names one cluster and the list has them all", () => {
    expect(
      getStageFailureMessage({
        ...stage("qa", "auto", counts(3, 1, 0, 0, 2)),
        failureMessage: message,
      }),
    ).toBeUndefined();
  });
});

describe("getPromotionPosition", () => {
  it("reports the blocked stage first", () => {
    const position = getPromotionPosition(
      promotion(stage("qa", "auto", counts(3, 3, 0, 0, 0)), {
        ...stage("prod", "", counts(10, 5, 1, 0, 4), 2),
        failedNonRetriable: 4,
      }),
    );
    expect(position.state).toBe("blocked");
    expect(position.stage?.name).toBe("prod");
  });

  it("is retrying, still in progress, when failed clusters are retried", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "auto", counts(3, 3, 0, 0, 0)),
        stage("prod", "", counts(10, 5, 1, 0, 4), 2),
      ),
    );
    expect(position.state).toBe("retrying");
    expect(position.stage?.name).toBe("prod");
    // Still in progress, but the failures are worth a look
    expect(needsAttention(position.state)).toBe(true);
    expect(matchesPromotionFilter(position.state, "attention")).toBe(true);
    expect(matchesPromotionFilter(position.state, "inProgress")).toBe(true);
  });

  it("is waiting for approval when the stage before has a manual trigger", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "manual", counts(3, 3, 0, 0, 0)),
        stage("prod", "", counts(10, 0, 0, 10, 0)),
      ),
    );
    expect(position.state).toBe("waitingForApproval");
    expect(position.stage?.name).toBe("prod");
    expect(position.gatingStage?.name).toBe("qa");
  });

  it("is deploying, not waiting for approval, while the controller has not checked the provisioned stage", () => {
    const unchecked = {
      ...stage("qa", "manual", counts(1, 1, 0, 0, 0)),
      lastSuccessfulAppliedTime: undefined,
    };
    const position = getPromotionPosition(
      promotion(unchecked, stage("prod", "", undefined)),
    );
    expect(position.state).toBe("deploying");
    expect(position.stage?.name).toBe("qa");
  });

  it("is waiting when the stage before has an automatic trigger", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "auto", counts(3, 3, 0, 0, 0)),
        stage("prod", "", undefined),
      ),
    );
    expect(position.state).toBe("waiting");
    expect(position.stage?.name).toBe("prod");
    expect(position.gatingStage?.name).toBe("qa");
  });

  it("is deploying while a stage is being deployed", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "auto", counts(3, 1, 1, 1, 0)),
        stage("prod", "", undefined),
      ),
    );
    expect(position.state).toBe("deploying");
    expect(position.stage?.name).toBe("qa");
  });

  it("is waiting at the first stage when the pipeline just started", () => {
    const position = getPromotionPosition(
      promotion(stage("qa", "auto"), stage("prod", "")),
    );
    expect(position.state).toBe("waiting");
    expect(position.stage?.name).toBe("qa");
    expect(position.gatingStage).toBeUndefined();
  });

  it("is completed when every stage is done", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "auto", counts(3, 3, 0, 0, 0)),
        stage("prod", "", counts(10, 10, 0, 0, 0)),
      ),
    );
    expect(position.state).toBe("completed");
    expect(position.stage).toBeUndefined();
  });

  it("is completed with failures when a stage tolerated failures", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "auto", counts(3, 3, 0, 0, 0)),
        stage("prod", "", counts(10, 9, 0, 0, 1), 1),
      ),
    );
    expect(position.state).toBe("completedWithFailures");
  });
});

describe("promotion filters", () => {
  it("needs attention when blocked, retrying failures or waiting for approval", () => {
    expect(needsAttention("blocked")).toBe(true);
    expect(needsAttention("retrying")).toBe(true);
    expect(needsAttention("waitingForApproval")).toBe(true);
    expect(needsAttention("deploying")).toBe(false);
    expect(needsAttention("completed")).toBe(false);
  });

  it("matches the filters", () => {
    expect(matchesPromotionFilter("blocked", "all")).toBe(true);
    expect(matchesPromotionFilter("blocked", "attention")).toBe(true);
    expect(matchesPromotionFilter("deploying", "inProgress")).toBe(true);
    expect(matchesPromotionFilter("waiting", "inProgress")).toBe(true);
    expect(matchesPromotionFilter("waitingForApproval", "inProgress")).toBe(
      false,
    );
    expect(matchesPromotionFilter("completedWithFailures", "completed")).toBe(
      true,
    );
    expect(matchesPromotionFilter("blocked", "completed")).toBe(false);
  });
});

describe("getStageSegments", () => {
  it("is all pending when nothing is reported for the stage", () => {
    expect(getStageSegments(stage("qa", "auto"))).toEqual({
      provisioned: 0,
      provisioning: 0,
      pending: 100,
      failed: 0,
    });
  });

  it("follows the state of the stage without counts", () => {
    const done = {
      ...stage("qa", "auto"),
      lastSuccessfulAppliedTime: "2026-12-07T13:51:32Z",
    };
    expect(getStageSegments(done).provisioned).toBe(100);

    const deploying = { ...stage("qa", "auto"), isCurrent: true };
    expect(getStageSegments(deploying).provisioning).toBe(100);
  });

  it("is proportional to the matching clusters", () => {
    const segments = getStageSegments(
      stage("qa", "auto", counts(10, 5, 2, 2, 1)),
    );
    expect(segments.provisioned).toBe(50);
    expect(segments.provisioning).toBe(20);
    expect(segments.failed).toBe(10);
    expect(segments.pending).toBe(20);
  });
});

describe("getAwaitingApprovalStageName", () => {
  it("is the stage after a manual trigger which is done", () => {
    const position = getPromotionPosition(
      promotion(
        stage("qa", "manual", counts(2, 2, 0, 0, 0)),
        stage("prod", ""),
      ),
    );
    expect(getAwaitingApprovalStageName(position)).toBe("prod");
  });

  it("is undefined when the promotion is not waiting for an approval", () => {
    const position = getPromotionPosition(
      promotion(stage("qa", "auto", counts(2, 1, 1, 0, 0)), stage("prod", "")),
    );
    expect(getAwaitingApprovalStageName(position)).toBeUndefined();
  });
});

// A promotion as /promotion returns it: qa is done and has a manual trigger, prod is next
function detailedPromotion(
  qaAwaitingApproval: boolean | undefined,
  canApprove: boolean | undefined,
): PromotionDetails {
  const stages: PromotionStageDetails[] = [
    {
      ...stage("qa", "manual", counts(2, 2, 0, 0, 0)),
      awaitingApproval: qaAwaitingApproval,
      clusterSelector: {},
    },
    { ...stage("prod", ""), clusterSelector: {} },
  ];

  return {
    ...promotion(...stages),
    canApprove,
    profileSpec: {},
    stages,
  };
}

describe("getApprovalAction", () => {
  it("offers the approval of the stage which waits for it, with the stage which starts next", () => {
    const details = detailedPromotion(true, true);
    const action = getApprovalAction(details, getPromotionPosition(details));

    expect(action?.stage.name).toBe("qa");
    expect(action?.nextStage.name).toBe("prod");
    expect(action?.canApprove).toBe(true);
  });

  it("shows the action, which cannot be used, to a user who is not allowed to approve", () => {
    const details = detailedPromotion(true, false);
    const action = getApprovalAction(details, getPromotionPosition(details));

    expect(action).toBeDefined();
    expect(action?.canApprove).toBe(false);
  });

  it("does not allow what ui-backend does not say is allowed", () => {
    const details = detailedPromotion(true, undefined);
    const action = getApprovalAction(details, getPromotionPosition(details));

    expect(action?.canApprove).toBe(false);
  });

  it("is not offered while the stage still has things to do before the approval", () => {
    // The banner already says waiting for approval, but the controller is still in the delay or health checks
    const details = detailedPromotion(false, true);
    const position = getPromotionPosition(details);

    expect(position.state).toBe("waitingForApproval");
    expect(getApprovalAction(details, position)).toBeUndefined();
  });

  it("is not offered when the promotion is not waiting for an approval", () => {
    const details = detailedPromotion(true, true);
    details.stages[0] = {
      ...details.stages[0],
      trigger: "auto",
      clusterCounts: counts(2, 1, 1, 0, 0),
    };

    expect(
      getApprovalAction(details, getPromotionPosition(details)),
    ).toBeUndefined();
  });
});

describe("getPromotionRefetchInterval", () => {
  const waitingForApproval = promotion(
    stage("qa", "manual", counts(3, 3, 0, 0, 0)),
    stage("prod", "", counts(10, 0, 0, 10, 0)),
  );
  const completed = promotion(
    stage("qa", "manual", counts(3, 3, 0, 0, 0)),
    stage("prod", "", counts(10, 10, 0, 0, 0)),
  );

  it("does not poll before the first answer", () => {
    expect(getPromotionRefetchInterval(undefined)).toBe(false);
    expect(getPromotionRefetchInterval([])).toBe(false);
  });

  it("polls a promotion which waits for an approval: the approval may come from somebody else", () => {
    expect(getPromotionRefetchInterval([waitingForApproval])).toBe(
      PROMOTION_REFRESH_INTERVAL_MS,
    );
  });

  it("polls while any of the promotions is still moving", () => {
    expect(getPromotionRefetchInterval([completed, waitingForApproval])).toBe(
      PROMOTION_REFRESH_INTERVAL_MS,
    );
  });

  it("stops once every promotion is completed", () => {
    expect(getPromotionRefetchInterval([completed])).toBe(false);
  });
});

describe("getStageNotReadyToApprove", () => {
  it("names the stage before the approval while the controller has not paused it", () => {
    const details = detailedPromotion(false, true);
    const position = getPromotionPosition(details);

    const stageName = getStageNotReadyToApprove(
      position,
      getApprovalAction(details, position),
    )?.name;
    expect(stageName).toBe("qa");
  });

  it("is absent once the approval can be given", () => {
    const details = detailedPromotion(true, true);
    const position = getPromotionPosition(details);

    expect(
      getStageNotReadyToApprove(position, getApprovalAction(details, position)),
    ).toBeUndefined();
  });

  it("is absent when the promotion is not waiting for an approval", () => {
    const deploying = promotion(
      stage("qa", "manual", counts(3, 1, 2, 0, 0)),
      stage("prod", "", undefined),
    );

    expect(
      getStageNotReadyToApprove(getPromotionPosition(deploying), undefined),
    ).toBeUndefined();
  });
});
