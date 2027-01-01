import { Button } from "@/lib/components/ui/inputs/button";
import { ArrowUpCircle, Check, ChevronLeft, Pause } from "lucide-react";
import { Badge } from "@/lib/components/ui/data-display/badge";
import { useNavigate } from "react-router-dom";
import { Icons } from "@/lib/components/icons";
import { RefreshButton } from "@/modules/common/components/actions/RefreshButton";
import { McpButton } from "@/lib/components/ui/inputs/mcp-button";
import { DebugClusterResponse } from "@/hooks/useMcp";
import { useTranslation } from "react-i18next";
import { getMcpErrorMessage } from "@/utils/mcpErrorMessage";
import { CompareWithButton } from "@/modules/compare/components/CompareWithButton";

type ClusterHeadingProps = {
  name: string;
  version?: string;
  ready?: boolean;
  paused?: boolean;
  // Number of features with changes not deployed yet to a paused cluster
  pendingCount?: number;
  namespace?: string;
  hideDetails?: boolean;
  failureMsg?: string | null;
  mcpDebugQuery?: {
    refetch: () => void;
    isFetching: boolean;
    isError: boolean;
    error?: unknown;
    data?: DebugClusterResponse;
  };
  outdatedHelmChartsQuery?: {
    refetch: () => void;
    isFetching: boolean;
    isError: boolean;
    error?: unknown;
    data?: string[];
  };
};

export const ClusterHeading = ({
  name,
  version,
  ready,
  paused,
  pendingCount,
  hideDetails,
  namespace,
  failureMsg,
  mcpDebugQuery,
  outdatedHelmChartsQuery,
}: ClusterHeadingProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  function triggerMcpDebugQuery() {
    mcpDebugQuery?.refetch();
  }
  function triggerOutdatedHelmChartsQuery() {
    outdatedHelmChartsQuery?.refetch();
  }
  return (
    <>
      <div className="flex my-4 items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="sr-only">Back</span>
        </Button>
        <h1 className="flex-1 shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight sm:grow-0">
          {name}
        </h1>
        {version && !hideDetails && (
          <Badge
            variant="outline"
            className="ml-auto sm:ml-0  flex items-center "
          >
            version : {version}
          </Badge>
        )}
        <Badge
          variant="outline"
          className="ml-auto sm:ml-0  flex items-center "
        >
          namespace : {namespace}
        </Badge>
        {!hideDetails && (
          <Badge
            variant="outline"
            className={`ml-auto sm:ml-0 ${failureMsg ? "bg-red-500" : "bg-main-500"}  flex items-center text-white`}
          >
            <Icons.k8s className="w-4 h-4 mr-1" />
            {failureMsg ? "Unhealthy" : "Healthy"}
          </Badge>
        )}
        {!hideDetails && paused && (
          <Badge
            variant="outline"
            className="ml-auto sm:ml-0 flex items-center border-amber-500 bg-amber-50 text-amber-700 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-300"
          >
            <Pause className="w-4 h-4 mr-1" />
            {t("common.paused")}
            {pendingCount
              ? ` · ${t("common.pending_count", { number: pendingCount })}`
              : ""}
          </Badge>
        )}
        {!hideDetails && (
          <Badge
            variant="outline"
            className={`ml-auto sm:ml-0 ${ready ? "bg-green-500" : "bg-yellow-400"}  flex items-center text-white`}
          >
            <Check className="w-4 h-4 mr-1" />
            {ready ? "Ready" : "Unready"}
          </Badge>
        )}

        <div className="hidden items-center gap-2 md:ml-auto md:flex">
          {/* Tells the status badges on the left from the actions */}
          <div className="mx-1.5 h-6 w-px bg-muted-foreground/40" />
          <McpButton
            onClick={triggerOutdatedHelmChartsQuery}
            isLoading={outdatedHelmChartsQuery?.isFetching}
            icon={
              <ArrowUpCircle className="mr-2 h-4 w-4 mx-auto text-sky-500" />
            }
            mcpResponse={
              outdatedHelmChartsQuery?.isError
                ? getMcpErrorMessage(outdatedHelmChartsQuery.error, t)
                : outdatedHelmChartsQuery?.data?.length
                  ? outdatedHelmChartsQuery.data
                  : t("common.no_updates_data_relax")
            }
          >
            {t("common.updates")}
          </McpButton>
          <McpButton
            onClick={triggerMcpDebugQuery}
            isLoading={mcpDebugQuery?.isFetching}
            mcpResponse={
              mcpDebugQuery?.isError
                ? getMcpErrorMessage(mcpDebugQuery.error, t)
                : mcpDebugQuery?.data?.formattedData?.length
                  ? mcpDebugQuery.data.formattedData
                  : t("common.no_debug_data_relax")
            }
          >
            {t("common.debug")}
          </McpButton>
          {namespace && <CompareWithButton namespace={namespace} name={name} />}
          <RefreshButton />
        </div>
      </div>
    </>
  );
};
