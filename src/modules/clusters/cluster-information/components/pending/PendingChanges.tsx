import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { TableAddonTypes } from "@/types/addon.types";
import { PendingFeature } from "@/types/pending.types";
import {
  getPendingFeaturesForTab,
  pendingReasonKey,
} from "@/utils/pendingFeatures";
import { PendingChangeBadge } from "@/modules/clusters/cluster-information/components/pending/PendingChangeBadge";

interface PendingChangesProps {
  features: PendingFeature[];
  tab: TableAddonTypes;
}

// PendingChanges lists, above the table of a tab, what is waiting to be deployed to a paused cluster for the
// features of that tab. It names every change: a chart or a resource which is not deployed yet has no row in
// the table, and a resource a ConfigMap deploys is not the ConfigMap which changed.
export const PendingChanges = ({ features, tab }: PendingChangesProps) => {
  const { t } = useTranslation();

  const tabFeatures = getPendingFeaturesForTab(features, tab);
  if (tabFeatures.length === 0) {
    return null;
  }

  return (
    <div className="mb-3 space-y-3 rounded-lg border border-border bg-muted/40 p-3">
      <p className="text-sm text-muted-foreground">
        {t("common.pending_tab_description")}
      </p>
      {tabFeatures.map((feature) => (
        <div
          key={`${feature.profileType}/${feature.profileName}/${feature.featureID}`}
          className="space-y-1"
        >
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="outline">
              {feature.profileType} {feature.profileName}
            </Badge>
            <span className="font-medium">{feature.featureID}</span>
            <span className="text-muted-foreground">
              {t(pendingReasonKey(feature.reason))}
            </span>
          </div>
          {feature.message && (
            <p className="text-xs text-muted-foreground">{feature.message}</p>
          )}
          <ul className="space-y-1">
            {feature.items.map((item, index) => (
              <li
                key={index}
                className="flex flex-wrap items-center gap-2 text-sm"
              >
                <PendingChangeBadge change={item.change} />
                <span className="text-muted-foreground">{item.kind}</span>
                <span className="font-medium">
                  {item.namespace
                    ? `${item.namespace}/${item.name}`
                    : item.name}
                </span>
                {item.detail && (
                  <span className="text-muted-foreground">{item.detail}</span>
                )}
              </li>
            ))}
          </ul>
          {feature.itemsTruncated && (
            <p className="text-xs text-muted-foreground">
              {t("common.pending_truncated")}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};
