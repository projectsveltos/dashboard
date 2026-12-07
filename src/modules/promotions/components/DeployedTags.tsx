import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { DeployedCounts } from "@/types/promotion.types";

// What a promotion deploys, in one line: how many Helm charts, resources (ConfigMaps and Secrets) and kustomizations
export function DeployedTags({ counts }: { counts?: DeployedCounts }) {
  const { t } = useTranslation();
  if (!counts) return null;

  const tags = [
    counts.helmCharts > 0 &&
      t("common.deployed_helm_charts_count", { count: counts.helmCharts }),
    counts.policyRefs > 0 &&
      t("common.deployed_resources_count", { count: counts.policyRefs }),
    counts.kustomizationRefs > 0 &&
      t("common.deployed_kustomizations_count", {
        count: counts.kustomizationRefs,
      }),
  ].filter(Boolean) as string[];

  return (
    <div className="flex flex-wrap gap-1 pt-0.5">
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" className="font-medium">
          {tag}
        </Badge>
      ))}
    </div>
  );
}
