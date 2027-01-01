import { useMemo, useState } from "react";
import { ArrowLeftRight, ChevronLeft, Loader2, RefreshCcw } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { Alert, AlertDescription } from "@/lib/components/ui/feedback/alert";
import { Button } from "@/lib/components/ui/inputs/button";
import { Checkbox } from "@/lib/components/ui/inputs/checkbox";
import { Label } from "@/lib/components/ui/inputs/label";
import {
  getMcpErrorMessage,
  isLicenseRequired,
  isPermissionDenied,
} from "@/utils/mcpErrorMessage";
import {
  CompareCluster,
  comparePath,
  factValue,
  isSameCluster,
  parseCompareCluster,
  summaryCounts,
} from "@/utils/compareClusters";
import useCompareClusters from "@/modules/compare/hooks/useCompareClusters";
import { ClusterPicker } from "@/modules/compare/components/ClusterPicker";
import { CompareClusterCard } from "@/modules/compare/components/CompareClusterCard";
import { ClusterFactsSection } from "@/modules/compare/components/ClusterFactsSection";
import { ProfilesSection } from "@/modules/compare/components/ProfilesSection";
import { HelmSection } from "@/modules/compare/components/HelmSection";
import { ResourcesSection } from "@/modules/compare/components/ResourcesSection";
import { LicenseRequired } from "@/modules/compare/components/LicenseRequired";

type Side = "first" | "second";

export function ComparePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams();
  const [showIdentical, setShowIdentical] = useState(false);
  const [picking, setPicking] = useState<Side | null>(null);

  const first = useMemo(
    () =>
      parseCompareCluster(
        params.firstType,
        params.firstNamespace,
        params.firstName,
      ),
    [params.firstType, params.firstNamespace, params.firstName],
  );
  const second = useMemo(
    () =>
      parseCompareCluster(
        params.secondType,
        params.secondNamespace,
        params.secondName,
      ),
    [params.secondType, params.secondNamespace, params.secondName],
  );

  const query = useCompareClusters(first, second);

  if (!first || !second) {
    return (
      <Alert variant="destructive" className="mt-8">
        <AlertDescription>{t("compare.invalid_clusters")}</AlertDescription>
      </Alert>
    );
  }

  const change = (side: Side, cluster: CompareCluster) => {
    setPicking(null);
    navigate(
      side === "first"
        ? comparePath(cluster, second)
        : comparePath(first, cluster),
    );
  };

  const data = query.data;
  const facts = data?.cluster.facts ?? [];
  const toggleIdentical = () => setShowIdentical((shown) => !shown);

  const counts = data ? summaryCounts(data.summary) : undefined;
  const summaryLine = counts
    ? [
        t("compare.summary_differences", { count: counts.differences }),
        counts.templated > 0 &&
          t("compare.summary_templated", { count: counts.templated }),
        counts.notComparable > 0 &&
          t("compare.summary_not_compared", { count: counts.notComparable }),
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const jumps = data
    ? [
        {
          id: "cluster",
          label: t("compare.section_cluster"),
          count: data.summary.clusterDifferences,
        },
        {
          id: "profiles",
          label: t("compare.section_profiles"),
          count: data.summary.profileDifferences,
        },
        {
          id: "helm",
          label: t("compare.section_helm"),
          count: data.summary.helmReleaseDifferences,
        },
        {
          id: "resources",
          label: t("compare.section_resources"),
          count: data.summary.resourceDifferences,
        },
      ]
    : [];

  return (
    <main className="flex flex-col gap-6 pb-12">
      <div className="mt-4 flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7"
          onClick={() => navigate(-1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="sr-only">{t("compare.back")}</span>
        </Button>
        <h1 className="text-xl font-semibold tracking-tight">
          {t("compare.title")}
        </h1>
        <div className="ml-auto flex items-center gap-3">
          {query.dataUpdatedAt > 0 && (
            <span className="text-xs text-muted-foreground">
              {t("compare.updated_at", {
                time: new Date(query.dataUpdatedAt).toLocaleTimeString(),
              })}
            </span>
          )}
          {/* Only the comparison is asked again, not every query of the page */}
          <Button
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            <RefreshCcw
              className={`mr-2 h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`}
            />
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      <section className="flex flex-wrap items-stretch gap-3">
        <CompareClusterCard
          label={t("compare.cluster_a")}
          cluster={first}
          mode={factValue(facts, "deploymentMode", "first")}
          version={factValue(facts, "kubernetesVersion", "first")}
          onChange={() => setPicking("first")}
        />
        <div className="flex items-center">
          <Button
            variant="outline"
            onClick={() => navigate(comparePath(second, first))}
          >
            <ArrowLeftRight className="mr-2 h-4 w-4" />
            {t("compare.swap")}
          </Button>
        </div>
        <CompareClusterCard
          label={t("compare.cluster_b")}
          cluster={second}
          mode={factValue(facts, "deploymentMode", "second")}
          version={factValue(facts, "kubernetesVersion", "second")}
          onChange={() => setPicking("second")}
        />
      </section>

      {query.isLoading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("compare.loading")}
        </p>
      )}

      {query.isError && isLicenseRequired(query.error) && <LicenseRequired />}

      {query.isError && !isLicenseRequired(query.error) && (
        <Alert variant="destructive">
          <AlertDescription className="flex items-center justify-between gap-4">
            <span>{getMcpErrorMessage(query.error, t)}</span>
            {!isPermissionDenied(query.error) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => query.refetch()}
              >
                {t("compare.retry")}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {data && (
        <>
          {(data.warnings ?? []).map((warning) => (
            <Alert key={warning}>
              <AlertDescription>{warning}</AlertDescription>
            </Alert>
          ))}

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold">{summaryLine}</span>
              {jumps.map((jump, index) => (
                <a
                  key={jump.id}
                  href={`#${jump.id}`}
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent"
                >
                  {index + 1} · {jump.label}
                  <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">
                    {jump.count}
                  </span>
                </a>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="show-identical"
                checked={showIdentical}
                onCheckedChange={toggleIdentical}
              />
              <Label htmlFor="show-identical" className="text-sm">
                {t("compare.show_identical_everywhere")}
              </Label>
            </div>
          </section>

          <ClusterFactsSection
            facts={facts}
            firstName={first.name}
            secondName={second.name}
            showIdentical={showIdentical}
            onToggleIdentical={toggleIdentical}
          />
          <ProfilesSection
            profiles={data.profiles ?? []}
            referencedObjects={data.referencedObjects ?? []}
            firstName={first.name}
            secondName={second.name}
            showIdentical={showIdentical}
            onToggleIdentical={toggleIdentical}
          />
          <HelmSection
            releases={data.helmReleases ?? []}
            firstName={first.name}
            secondName={second.name}
            showIdentical={showIdentical}
            onToggleIdentical={toggleIdentical}
          />
          <ResourcesSection
            resources={data.kubernetesResources}
            firstName={first.name}
            secondName={second.name}
            showIdentical={showIdentical}
            onToggleIdentical={toggleIdentical}
          />

          {(data.notCompared ?? []).length > 0 && (
            <details className="text-sm text-muted-foreground">
              <summary className="cursor-pointer">
                {t("compare.not_covered")}
              </summary>
              <ul className="mt-2 list-disc pl-6">
                {data.notCompared.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <ClusterPicker
        open={picking !== null}
        onOpenChange={(open) => !open && setPicking(null)}
        title={t("compare.pick_cluster")}
        exclude={
          picking === "first"
            ? second
            : picking === "second"
              ? first
              : undefined
        }
        onSelect={(cluster) =>
          picking &&
          !isSameCluster(cluster, picking === "first" ? second : first) &&
          change(picking, cluster)
        }
      />
    </main>
  );
}
