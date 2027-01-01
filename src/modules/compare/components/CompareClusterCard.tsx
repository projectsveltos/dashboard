import { useTranslation } from "react-i18next";

import { Card } from "@/lib/components/ui/data-display/card";
import { Button } from "@/lib/components/ui/inputs/button";
import { CompareCluster } from "@/utils/compareClusters";

type CompareClusterCardProps = {
  label: string;
  cluster: CompareCluster;
  // Facts the tool reports about the cluster, when it answered already
  mode?: string;
  version?: string;
  onChange: () => void;
};

// CompareClusterCard is one of the two clusters at the top of the page, with a button to pick another.
export const CompareClusterCard = ({
  label,
  cluster,
  mode,
  version,
  onChange,
}: CompareClusterCardProps) => {
  const { t } = useTranslation();
  const details = [
    t("compare.cluster_kind_in_namespace", {
      type: cluster.type,
      namespace: cluster.namespace,
    }),
    mode,
    version,
  ].filter(Boolean);

  return (
    <Card className="flex flex-1 basis-72 items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <div className="truncate text-lg font-semibold">{cluster.name}</div>
        <div className="text-sm text-muted-foreground">
          {details.join(" · ")}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onChange}>
        {t("compare.change")}
      </Button>
    </Card>
  );
};
