import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/data-display/dialog";
import { Badge } from "@/lib/components/ui/data-display/badge";
import { Button } from "@/lib/components/ui/inputs/button";
import { Input } from "@/lib/components/ui/inputs/input";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/lib/components/ui/navigation/tabs";
import { appConfig } from "@/config/app";
import { clusterTypes } from "@/types/cluster.consts";
import { ClusterType } from "@/types/cluster.types";
import useClusters from "@/modules/clusters/clusters-list/hooks/useClusters";
import { CompareCluster, isSameCluster } from "@/utils/compareClusters";

type ClusterPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  // The cluster the other side of the comparison already uses: it cannot be picked
  exclude?: CompareCluster;
  onSelect: (cluster: CompareCluster) => void;
};

const SEARCH_DELAY_MS = 400;

// ClusterPicker is a dialog to choose one cluster of any type. Only the clusters the user is allowed to
// see are listed, because the list is the one of the Clusters page.
export const ClusterPicker = ({
  open,
  onOpenChange,
  title,
  exclude,
  onSelect,
}: ClusterPickerProps) => {
  const { t } = useTranslation();
  const [type, setType] = useState<ClusterType>(appConfig.defaultType);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(appConfig.defaultPage);

  // Ask for the clusters once the user stopped typing
  useEffect(() => {
    const timeout = setTimeout(() => {
      setAppliedSearch(search);
      setPage(appConfig.defaultPage);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [search]);

  const { data, isLoading, isError } = useClusters(
    type,
    page,
    appliedSearch ? { name: appliedSearch } : {},
  );
  const total = data?.totalClusters ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / appConfig.defaultSize));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {t("compare.picker_description")}
          </DialogDescription>
        </DialogHeader>
        <Tabs
          value={type}
          onValueChange={(value) => {
            setType(value as ClusterType);
            setPage(appConfig.defaultPage);
          }}
        >
          <TabsList>
            {clusterTypes.map((clusterType) => (
              <TabsTrigger key={clusterType} value={clusterType}>
                {clusterType}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Input
          autoFocus
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("compare.picker_search")}
        />
        <div className="flex min-h-[320px] flex-col gap-2">
          {isLoading && (
            <p className="text-sm text-muted-foreground">
              {t("compare.loading")}
            </p>
          )}
          {isError && (
            <p className="text-sm text-destructive">
              {t("compare.picker_failed")}
            </p>
          )}
          {data && data.managedClusters.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("compare.picker_empty")}
            </p>
          )}
          {data?.managedClusters.map((cluster) => {
            const candidate: CompareCluster = {
              type,
              namespace: cluster.namespace,
              name: cluster.name,
            };
            const isExcluded = exclude && isSameCluster(candidate, exclude);
            return (
              <button
                key={`${cluster.namespace}/${cluster.name}`}
                type="button"
                disabled={isExcluded}
                onClick={() => onSelect(candidate)}
                className="flex items-center justify-between rounded-md border px-3 py-2 text-left text-sm hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  <span className="font-medium">{cluster.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t("compare.in_namespace", {
                      namespace: cluster.namespace,
                    })}
                    {cluster.clusterInfo.version
                      ? ` · ${cluster.clusterInfo.version}`
                      : ""}
                  </span>
                </span>
                <span className="flex gap-1">
                  {cluster.clusterInfo.paused && (
                    <Badge variant="outline">{t("common.paused")}</Badge>
                  )}
                  {!cluster.clusterInfo.ready && (
                    <Badge variant="outline">{t("compare.not_ready")}</Badge>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{t("compare.picker_total", { count: total })}</span>
          <span className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              {t("compare.previous")}
            </Button>
            <span>
              {page} / {lastPage}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= lastPage}
              onClick={() => setPage(page + 1)}
            >
              {t("compare.next")}
            </Button>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
};
