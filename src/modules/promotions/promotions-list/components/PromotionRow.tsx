import { useTranslation } from "react-i18next";
import { Hand, Loader2, Rocket } from "lucide-react";

import { Card } from "@/lib/components/ui/data-display/card";
import {
  AvatarRectangle,
  AvatarRectFallback,
} from "@/lib/components/ui/data-display/avatar-rectangle";
import { PromotionSummary } from "@/types/promotion.types";
import {
  getAwaitingApprovalStageName,
  getPromotionPosition,
  getStageState,
} from "@/utils/promotionState";
import { PromotionStateBadge } from "@/modules/promotions/components/StateBadge";
import { StageBar } from "@/modules/promotions/components/StageBar";
import { PromotionPositionText } from "@/modules/promotions/components/PromotionPositionText";
import { DeployedTags } from "@/modules/promotions/components/DeployedTags";

// A promotion in the list: one bar per stage, where the promotion is and why
export const PromotionRow = ({
  promotion,
  onClick,
}: {
  promotion: PromotionSummary;
  onClick?: () => void;
}) => {
  const { t } = useTranslation();
  const position = getPromotionPosition(promotion);
  const awaitingApprovalName = getAwaitingApprovalStageName(position);

  return (
    <Card
      className="hover:bg-gray-100 dark:hover:bg-gray-700 hover:cursor-pointer"
      onClick={onClick}
    >
      <div className="flex flex-wrap items-center gap-4 p-4">
        <AvatarRectangle className="w-9 h-9">
          <AvatarRectFallback className="bg-primary text-white flex items-center justify-center h-full w-full">
            <Rocket className="h-6 w-6" />
          </AvatarRectFallback>
        </AvatarRectangle>

        <div className="min-w-0 basis-56 shrink-0">
          <p className="text-sm font-medium truncate">{promotion.name}</p>
          <p className="text-xs text-muted-foreground">
            {t("common.stages_count", { count: promotion.stages.length })}
          </p>
          <DeployedTags counts={promotion.deployed} />
        </div>

        <div className="flex flex-1 min-w-64 items-start gap-2">
          {promotion.stages.map((stage) => (
            <div key={stage.name} className="flex-1 min-w-0 space-y-1">
              <StageBar
                stage={stage}
                awaitingApproval={stage.name === awaitingApprovalName}
              />
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <span
                  className={`flex items-center gap-1 min-w-0 font-bold ${
                    stage.name === position.stage?.name ? "text-foreground" : ""
                  }`}
                >
                  {getStageState(stage) === "deploying" && (
                    <Loader2 className="h-3 w-3 shrink-0 text-blue-500 motion-safe:animate-spin" />
                  )}
                  {getStageState(stage) === "retrying" && (
                    <Loader2 className="h-3 w-3 shrink-0 text-red-500 motion-safe:animate-spin" />
                  )}
                  {stage.name === awaitingApprovalName && (
                    <Hand className="h-3 w-3 shrink-0 text-amber-600" />
                  )}
                  <span className="truncate">{stage.name}</span>
                </span>
                {stage.clusterCounts && (
                  <span className="shrink-0">
                    (
                    {t("common.clusters_count", {
                      count: stage.clusterCounts.matching,
                    })}
                    )
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="basis-72 shrink-0 space-y-1 text-right">
          <PromotionStateBadge state={position.state} />
          <PromotionPositionText promotion={promotion} position={position} />
        </div>
      </div>
    </Card>
  );
};

export default PromotionRow;
