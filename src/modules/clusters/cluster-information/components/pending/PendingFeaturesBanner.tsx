import { Pause } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { PendingFeature } from "@/types/pending.types";
import { countProfilesByFeature } from "@/utils/pendingFeatures";

interface PendingFeaturesBannerProps {
  features: PendingFeature[];
}

// PendingFeaturesBanner tells a cluster is paused and that something is waiting to be deployed. It is not
// shown when nothing is pending.
export const PendingFeaturesBanner = ({
  features,
}: PendingFeaturesBannerProps) => {
  const { t } = useTranslation();

  if (features.length === 0) {
    return null;
  }

  const profilesByFeature = countProfilesByFeature(features);

  return (
    <div className="flex gap-3 rounded-xl border border-amber-500 bg-amber-50 p-4 text-amber-900 dark:border-amber-400 dark:bg-amber-950/40 dark:text-amber-200">
      <Pause className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="space-y-2">
        <p className="font-semibold">{t("common.pending_banner_title")}</p>
        <p className="text-sm opacity-80">
          {t("common.pending_banner_description")}
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(profilesByFeature).map(([featureID, profiles]) => (
            <Badge
              key={featureID}
              variant="outline"
              className="border-amber-500 dark:border-amber-400"
            >
              {featureID}:{" "}
              {t("common.pending_profiles_count", { number: profiles })}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
};
