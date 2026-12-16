import { Fragment, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";

import usePromotion from "@/modules/promotions/hooks/usePromotion";
import { LoadingPage } from "@/lib/components/ui/feedback/LoadingPage";
import { ErrorQuery } from "@/modules/common/components/feedback/ErrorQuery";
import { Badge } from "@/lib/components/ui/data-display/badge";
import { Button } from "@/lib/components/ui/inputs/button";
import { RefreshButton } from "@/modules/common/components/actions/RefreshButton";
import { DeployedCard } from "@/modules/promotions/components/DeployedCard";
import {
  getApprovalAction,
  getAwaitingApprovalStageName,
  getPromotionPosition,
  getStageNotReadyToApprove,
} from "@/utils/promotionState";
import { PromotionStateBadge } from "@/modules/promotions/components/StateBadge";
import {
  ApprovalNotReady,
  ApprovePromotionAction,
} from "@/modules/promotions/components/ApprovePromotionAction";
import { PromotionStatusBanner } from "@/modules/promotions/components/PromotionStatusBanner";
import { StageCard } from "@/modules/promotions/components/StageCard";
import { StagePanel } from "@/modules/promotions/components/StagePanel";

export function PromotionInformation() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { name } = useParams();
  const { data, isLoading, isError } = usePromotion(name);
  const [selectedStageName, setSelectedStageName] = useState<string>();

  if (isLoading) return <LoadingPage />;
  if (isError || !data)
    return <ErrorQuery name={"Promotions"} error={"Failed to load data"} />;

  const position = getPromotionPosition(data);
  const awaitingApprovalName = getAwaitingApprovalStageName(position);
  const approvalAction = getApprovalAction(data, position);
  const notReadyStage = getStageNotReadyToApprove(position, approvalAction);
  // Until a stage is selected, show the one which tells where the promotion is
  const selectedStage =
    data.stages.find((stage) => stage.name === selectedStageName) ??
    data.stages.find((stage) => stage.name === position.stage?.name) ??
    data.stages[data.stages.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex my-4 items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="sr-only">{t("common.back")}</span>
        </Button>
        <h1 className="text-xl font-semibold tracking-tight">{data.name}</h1>
        <PromotionStateBadge state={position.state} />
        {data.lastPromotionTime && (
          <Badge variant="outline">
            {t("common.last_promotion", {
              time: new Date(data.lastPromotionTime).toLocaleString("en-US"),
            })}
          </Badge>
        )}
        <div className="hidden items-center gap-2 md:ml-auto md:flex">
          <RefreshButton />
        </div>
      </div>

      <PromotionStatusBanner
        promotion={data}
        position={position}
        action={
          approvalAction ? (
            <ApprovePromotionAction
              promotionName={data.name}
              action={approvalAction}
            />
          ) : (
            notReadyStage && <ApprovalNotReady stageName={notReadyStage.name} />
          )
        }
      />

      <div className="flex items-stretch gap-2 overflow-x-auto p-1">
        {data.stages.map((stage, index) => (
          <Fragment key={stage.name}>
            <StageCard
              stage={stage}
              selected={stage.name === selectedStage?.name}
              onSelect={() => setSelectedStageName(stage.name)}
              awaitingApproval={stage.name === awaitingApprovalName}
            />
            {index < data.stages.length - 1 && (
              <div className="flex items-center">
                <Badge
                  variant={
                    data.stages[index + 1].name === awaitingApprovalName
                      ? "warning"
                      : "outline"
                  }
                  className="whitespace-nowrap"
                >
                  {stage.trigger === "manual"
                    ? t("common.trigger_manual")
                    : t("common.trigger_auto")}
                </Badge>
              </div>
            )}
          </Fragment>
        ))}
      </div>

      {selectedStage && (
        <StagePanel
          stage={selectedStage}
          nextStageName={
            data.stages[
              data.stages.findIndex(
                (stage) => stage.name === selectedStage.name,
              ) + 1
            ]?.name
          }
          awaitingApproval={selectedStage.name === awaitingApprovalName}
          // The banner already shows the messages of the stage which tells where the promotion is
          hideMessages={
            selectedStage.name ===
            (position.gatingStage ?? position.stage)?.name
          }
        />
      )}

      <DeployedCard spec={data.profileSpec} />
    </div>
  );
}

export default PromotionInformation;
