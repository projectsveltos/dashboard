import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/lib/components/ui/data-display/card";
import { Button } from "@/lib/components/ui/inputs/button";
import { LoadingPage } from "@/lib/components/ui/feedback/LoadingPage";
import { PromotionStageDetails } from "@/types/promotion.types";
import { getStageFailureMessage, getStageState } from "@/utils/promotionState";
import useProfileInfo from "@/modules/profiles/profile-information/hooks/useProfileInfo";
import MatchingClusterTable from "@/modules/profiles/profile-information/components/ClusterTable/MatchingClusterTable";
import {
  getProfileRefetchInterval,
  PROFILE_REFRESH_INTERVAL_MS,
} from "@/utils/profileRefresh";
import { describeStageStatus } from "@/utils/stageStatusText";
import { StageStateBadge } from "./StateBadge";

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </>
  );
}

function SelectorBadges({
  selector,
}: {
  selector: PromotionStageDetails["clusterSelector"];
}) {
  const labels = Object.entries(selector.matchLabels ?? {}).map(
    ([key, value]) => `${key}=${value}`,
  );
  const expressions = (selector.matchExpressions ?? []).map(
    (expression) =>
      `${expression.key} ${expression.operator} ${(expression.values ?? []).join(",")}`,
  );

  return (
    <span className="flex flex-wrap gap-1">
      {[...labels, ...expressions].map((text) => (
        <Badge key={text} variant="outline">
          {text}
        </Badge>
      ))}
    </span>
  );
}

function TriggerText({ stage }: { stage: PromotionStageDetails }) {
  const { t } = useTranslation();
  const manual = stage.triggerSpec?.manual;
  const auto = stage.triggerSpec?.auto;

  if (manual) {
    return (
      <span className="flex flex-wrap items-center gap-1">
        <Badge variant="outline">{t("common.trigger_manual")}</Badge>
        {manual.approved ? (
          <Badge variant="success">{t("common.approved")}</Badge>
        ) : (
          <Badge variant="warning">{t("common.not_approved")}</Badge>
        )}
        {manual.delay && (
          <span>{t("common.delay", { value: manual.delay })}</span>
        )}
      </span>
    );
  }
  if (auto) {
    return (
      <span className="flex flex-wrap items-center gap-1">
        <Badge variant="outline">{t("common.trigger_auto")}</Badge>
        {auto.delay && <span>{t("common.delay", { value: auto.delay })}</span>}
      </span>
    );
  }

  return (
    <span className="text-muted-foreground">{t("common.last_stage")}</span>
  );
}

// The stage selected in the promotion: how it is configured and every cluster it selects
export function StagePanel({
  stage,
  nextStageName,
  hideMessages = false,
  awaitingApproval = false,
}: {
  stage: PromotionStageDetails;
  nextStageName?: string;
  hideMessages?: boolean;
  awaitingApproval?: boolean;
}) {
  const { t } = useTranslation();
  const state = getStageState(stage);
  // The ClusterProfile of a stage is created when the pipeline reaches the stage
  const reached = state !== "notStarted";

  // The clusters are loaded apart from the stage. While the stage is moving they are reloaded, and the stage
  // can also change the profile (an approval): once the clusters are settled the stage may still move on.
  const stageIsMoving = state !== "done" && state !== "doneWithFailures";
  const profile = useProfileInfo(
    "",
    stage.clusterProfileName,
    "ClusterProfile",
    reached,
    (profileInfo) =>
      stageIsMoving && reached
        ? PROFILE_REFRESH_INTERVAL_MS
        : getProfileRefetchInterval(profileInfo),
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {stage.name}{" "}
            <StageStateBadge
              state={state}
              awaitingApproval={awaitingApproval}
            />
            {reached && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="ml-auto font-normal"
              >
                <Link
                  to={`/sveltos/profile/${stage.clusterProfileName}/ClusterProfile`}
                >
                  <ExternalLink className="mr-1 h-3.5 w-3.5" />
                  {t("common.open_cluster_profile")}
                </Link>
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 items-center">
            <Row label={t("common.cluster_selector")}>
              <SelectorBadges selector={stage.clusterSelector} />
            </Row>
            {/* The trigger of a stage decides when the promotion moves on to the next one */}
            <Row
              label={
                nextStageName
                  ? t("common.promotion_to_stage", { stage: nextStageName })
                  : t("common.trigger")
              }
            >
              <TriggerText stage={stage} />
            </Row>
            <Row label={t("common.max_failed_clusters")}>
              {stage.maxFailedClusters}
            </Row>
            <Row label={t("common.wait_for_paused_clusters")}>
              {stage.waitForPausedClusters ? t("common.yes") : t("common.no")}
            </Row>
            <Row label={t("common.cluster_profile")}>
              {reached ? (
                <Link
                  to={`/sveltos/profile/${stage.clusterProfileName}/ClusterProfile`}
                  className="text-primary hover:underline"
                >
                  {stage.clusterProfileName}
                </Link>
              ) : (
                stage.clusterProfileName
              )}
            </Row>
          </dl>
          {!hideMessages && stage.currentStatusDescription && (
            <p className="text-sm">
              {describeStageStatus(
                t,
                stage.currentStatusDescription,
                stage.name,
                nextStageName,
              )}
            </p>
          )}
          {!hideMessages && getStageFailureMessage(stage) && (
            <p className="text-sm text-red-700 dark:text-red-400 break-words">
              {getStageFailureMessage(stage)}
            </p>
          )}
        </CardContent>
      </Card>

      {!reached && (
        <p className="text-sm text-muted-foreground">
          {t("common.stage_not_reached")}
        </p>
      )}
      {reached && profile.isLoading && <LoadingPage />}
      {reached && profile.isError && (
        <p className="text-sm text-muted-foreground">
          {t("common.stage_profile_unavailable")}
        </p>
      )}
      {reached && profile.data && (
        <MatchingClusterTable
          data={profile.data.matchingClusters ?? []}
          rollout={profile.data.rollout}
          maxUpdate={profile.data.spec.maxUpdate}
        />
      )}
    </div>
  );
}
