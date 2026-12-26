import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown, ExternalLink } from "lucide-react";

import { Card } from "@/lib/components/ui/data-display/card";
import { cn } from "@/lib/utils";
import { PromotionStage } from "@/types/promotion.types";
import { getStageState, isStageDone } from "@/utils/promotionState";
import { StageBar } from "./StageBar";
import { StageStateBadge } from "./StateBadge";

function Count({
  value,
  labelKey,
  className,
}: {
  value: number;
  labelKey: string;
  className: string;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={cn("flex items-baseline gap-2", value === 0 && "opacity-40")}
    >
      <span className={cn("text-lg font-bold w-8 text-right", className)}>
        {value}
      </span>
      <span className="text-xs text-muted-foreground">{t(labelKey)}</span>
    </div>
  );
}

// A stage of a promotion: how many clusters are provisioned, being provisioned, pending and failed
export function StageCard({
  stage,
  selected,
  onSelect,
  awaitingApproval = false,
}: {
  stage: PromotionStage;
  selected: boolean;
  onSelect: () => void;
  // The stage does not start until somebody approves it
  awaitingApproval?: boolean;
}) {
  const { t } = useTranslation();
  const state = getStageState(stage);
  const counts = stage.clusterCounts;
  const overLimit = state === "blocked" || state === "retrying";

  return (
    <Card
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "flex-1 min-w-56 p-4 space-y-3 cursor-pointer hover:bg-accent/40 hover:border-primary hover:shadow-md",
        awaitingApproval && "border-amber-500 bg-amber-50 dark:bg-amber-950/30",
        selected && "ring-2 ring-primary",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="font-semibold truncate">{stage.name}</span>
          {state !== "notStarted" && (
            <Link
              to={`/sveltos/profile/${stage.clusterProfileName}/ClusterProfile`}
              title={t("common.open_cluster_profile")}
              aria-label={t("common.open_cluster_profile")}
              className="text-muted-foreground hover:text-primary"
              // The card selects the stage: following the link must not
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </span>
        <StageStateBadge state={state} awaitingApproval={awaitingApproval} />
      </div>

      <div className="text-xs text-muted-foreground">
        {counts &&
          t("common.matching_clusters_count", { count: counts.matching })}
        {isStageDone(state) && stage.lastSuccessfulAppliedTime && (
          <>
            {counts && " · "}
            {t("common.stage_done_at", {
              time: new Date(stage.lastSuccessfulAppliedTime).toLocaleString(
                "en-US",
              ),
            })}
          </>
        )}
      </div>

      <StageBar
        stage={stage}
        className="h-3"
        awaitingApproval={awaitingApproval}
      />
      {awaitingApproval && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          {t("common.stage_starts_once_approved")}
        </p>
      )}

      {counts && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-1">
          <Count
            value={counts.provisioned}
            labelKey="common.provisioned"
            className="text-green-600"
          />
          <Count
            value={counts.provisioning}
            labelKey="common.provisioning"
            className="text-blue-600"
          />
          <Count
            value={counts.pending}
            labelKey="common.pending"
            className="text-muted-foreground"
          />
          <Count
            value={counts.failed}
            labelKey="common.failed"
            className="text-red-600"
          />
        </div>
      )}

      {counts && (counts.failed > 0 || stage.maxFailedClusters > 0) && (
        <div className="flex items-start justify-between gap-2 text-xs">
          <span>
            {t("common.tolerates_failed", { count: stage.maxFailedClusters })}
          </span>
          {overLimit && (
            <span className="font-semibold text-red-600">
              {state === "retrying"
                ? t("common.failed_retrying", { count: counts.failed })
                : t("common.failed_over_limit", { count: counts.failed })}
            </span>
          )}
        </div>
      )}

      {/* Tells that the card can be clicked: the details of the selected stage are shown below the stages */}
      <div className="flex items-center justify-between border-t pt-2 text-xs font-semibold text-primary">
        <span>{t("common.stage_details")}</span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </div>
      {selected && (
        // A caret which points at the details of the selected stage
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-primary bg-card"
        />
      )}
    </Card>
  );
}
