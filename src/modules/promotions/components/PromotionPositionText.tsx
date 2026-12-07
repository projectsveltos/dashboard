import { useTranslation } from "react-i18next";

import { PromotionSummary } from "@/types/promotion.types";
import { PromotionPosition } from "@/utils/promotionState";

// One sentence telling where the promotion is
export function PromotionPositionText({
  promotion,
  position,
  className = "text-xs text-muted-foreground",
}: {
  promotion: PromotionSummary;
  position: PromotionPosition;
  className?: string;
}) {
  const { t } = useTranslation();
  const stage = position.stage;
  const counts = stage?.clusterCounts;

  let text: string;
  switch (position.state) {
    case "blocked":
      text = t("common.promotion_blocked_text", {
        stage: stage?.name,
        failed: counts?.failed ?? 0,
        nonRetriable: stage?.failedNonRetriable ?? 0,
        max: stage?.maxFailedClusters ?? 0,
      });
      break;
    case "retrying":
      text = t("common.promotion_retrying_text", {
        stage: stage?.name,
        failed: counts?.failed ?? 0,
        max: stage?.maxFailedClusters ?? 0,
      });
      break;
    case "waitingForApproval":
      text = t("common.promotion_waiting_for_approval_text", {
        stage: stage?.name,
      });
      break;
    case "waiting":
      text = t("common.promotion_waiting_text", { stage: stage?.name });
      break;
    case "deploying":
      // Without counts (older controllers) we cannot say how many clusters are in each state
      text = !counts
        ? t("common.promotion_deploying_no_counts_text", { stage: stage?.name })
        : t("common.promotion_deploying_text", {
            stage: stage?.name,
            provisioned: counts?.provisioned ?? 0,
            matching: counts?.matching ?? 0,
            provisioning: counts?.provisioning ?? 0,
            pending: counts?.pending ?? 0,
          });
      break;
    case "completedWithFailures":
      text = t("common.promotion_completed_with_failures_text", {
        failed: promotion.stages.reduce(
          (total, s) => total + (s.clusterCounts?.failed ?? 0),
          0,
        ),
      });
      break;
    default:
      text = promotion.stages.some((s) => s.clusterCounts)
        ? t("common.promotion_completed_text", {
            count: promotion.stages.reduce(
              (total, s) => total + (s.clusterCounts?.provisioned ?? 0),
              0,
            ),
          })
        : t("common.promotion_completed_no_counts_text");
  }

  return <p className={className}>{text}</p>;
}
