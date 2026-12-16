import { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2 } from "lucide-react";

import { Alert } from "@/lib/components/ui/feedback/alert";
import { cn } from "@/lib/utils";
import { PromotionSummary } from "@/types/promotion.types";
import { useTranslation } from "react-i18next";
import {
  getStageFailureMessage,
  PromotionPosition,
} from "@/utils/promotionState";
import {
  describeStageStatus,
  isStageProgressText,
} from "@/utils/stageStatusText";
import { PromotionPositionText } from "./PromotionPositionText";

const bannerStyle: Record<PromotionPosition["state"], string> = {
  blocked: "border-red-500/50 bg-red-50 dark:bg-red-950/30",
  retrying: "border-red-500/50 bg-red-50 dark:bg-red-950/30",
  waitingForApproval: "border-yellow-500/50 bg-yellow-50 dark:bg-yellow-950/30",
  waiting: "border-border bg-muted/30",
  deploying: "border-blue-500/50 bg-blue-50 dark:bg-blue-950/30",
  completed: "border-green-500/50 bg-green-50 dark:bg-green-950/30",
  completedWithFailures: "border-green-500/50 bg-green-50 dark:bg-green-950/30",
};

function BannerIcon({ state }: { state: PromotionPosition["state"] }) {
  switch (state) {
    case "blocked":
      return <AlertTriangle className="h-4 w-4 text-red-600" />;
    case "retrying":
      return (
        <Loader2 className="h-4 w-4 text-red-600 motion-safe:animate-spin" />
      );
    case "deploying":
      return (
        <Loader2 className="h-4 w-4 text-blue-600 motion-safe:animate-spin" />
      );
    case "completed":
    case "completedWithFailures":
      return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    default:
      return <Clock className="h-4 w-4 text-yellow-600" />;
  }
}

// Says where the promotion is, then what the controller reports about the stage which decides it. action is what the
// user can do about it, if anything: it is shown on the right.
export function PromotionStatusBanner({
  promotion,
  position,
  action,
}: {
  promotion: PromotionSummary;
  position: PromotionPosition;
  action?: ReactNode;
}) {
  // Why the promotion waits is reported by the stage before the one it waits to start
  const stage = position.gatingStage ?? position.stage;
  const { t } = useTranslation();
  const failureMessage = stage ? getStageFailureMessage(stage) : undefined;
  // When the promotion waits to start a stage, the stage before it is done: what it says about its clusters is
  // out of date until the controller reports what the promotion waits for
  const description =
    position.gatingStage &&
    stage?.currentStatusDescription &&
    isStageProgressText(stage.currentStatusDescription)
      ? undefined
      : stage?.currentStatusDescription;
  const hasFailedClusters = (stage?.clusterCounts?.failed ?? 0) > 0;

  return (
    <Alert className={cn(bannerStyle[position.state])}>
      <BannerIcon state={position.state} />
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <PromotionPositionText
            promotion={promotion}
            position={position}
            className="text-sm font-semibold"
          />
          {description && (
            <p className="text-sm">
              {describeStageStatus(
                t,
                description,
                position.gatingStage?.name,
                position.stage?.name,
              )}
            </p>
          )}
          {failureMessage && (
            <p className="text-sm text-red-700 dark:text-red-400 break-words">
              {failureMessage}
            </p>
          )}
          {hasFailedClusters && (
            <p className="text-sm text-red-700 dark:text-red-400">
              {t("common.failed_clusters_see_list")}
            </p>
          )}
        </div>
        {action}
      </div>
    </Alert>
  );
}
