import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import { PromotionStage } from "@/types/promotion.types";
import {
  getStageSegments,
  getStageState,
  stageStateStyle,
} from "@/utils/promotionState";

// One bar per stage: the width of each part is proportional to the clusters in that state
export function StageBar({
  stage,
  className = "h-2",
  awaitingApproval = false,
}: {
  stage: PromotionStage;
  className?: string;
  // The stage does not start until somebody approves it
  awaitingApproval?: boolean;
}) {
  const { t } = useTranslation();
  const segments = getStageSegments(stage);
  const counts = stage.clusterCounts;
  const state = getStageState(stage);
  const deploying = state === "deploying";
  // Without counts we cannot say how far the stage is: the bar only says that it is working
  const indeterminate = deploying && !counts;

  const parts: [string, number, string][] = [
    ["common.provisioned", segments.provisioned, "bg-green-500"],
    ["common.provisioning", segments.provisioning, "bg-blue-500"],
    ["common.failed", segments.failed, "bg-red-500"],
    ["common.pending", segments.pending, "bg-transparent"],
  ];

  return (
    <div
      className={cn(
        className,
        "w-full overflow-hidden rounded-full bg-secondary flex relative",
        awaitingApproval &&
          "bg-amber-100 dark:bg-amber-950 border border-dashed border-amber-500",
      )}
      role="img"
      aria-label={
        counts
          ? [
              `${counts.provisioned} ${t("common.provisioned")}`,
              `${counts.provisioning} ${t("common.provisioning")}`,
              `${counts.pending} ${t("common.pending")}`,
              `${counts.failed} ${t("common.failed")}`,
            ].join(", ")
          : t(stageStateStyle[getStageState(stage)].labelKey)
      }
    >
      {indeterminate && (
        <div
          className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-blue-500 motion-safe:animate-stage-sweep"
          title={t("common.stage_deploying")}
        />
      )}
      {!indeterminate &&
        parts
          .filter(([, width]) => width > 0)
          .map(([key, width, color]) => (
            <div
              key={key}
              // The clusters being provisioned pulse: the bar is alive while the stage is deployed
              className={cn(
                color,
                // Alive while Sveltos works on the stage: the clusters being provisioned pulse, and so do the
                // failed ones when Sveltos retries them
                (key === "common.provisioning" ||
                  (key === "common.failed" && state === "retrying")) &&
                  "motion-safe:animate-pulse",
              )}
              style={{ width: `${width}%` }}
              title={t(key)}
            />
          ))}
    </div>
  );
}
