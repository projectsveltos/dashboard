import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { ProfileSide } from "@/types/compare.types";

const STATUS_CLASSES: Record<string, string> = {
  Provisioned:
    "border-green-600/40 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  Provisioning:
    "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Pending:
    "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Blocked:
    "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Failed:
    "border-red-500/40 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  FailedNonRetriable:
    "border-red-500/40 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

// statusClass returns the colours of a profile status: green when deployed, amber while it is not
// yet, red when it failed. A status the page does not know is shown without colour.
export const statusClass = (status?: string) =>
  (status && STATUS_CLASSES[status]) || "text-muted-foreground";

// StatusBadge shows the state of a profile on one cluster.
export const StatusBadge = ({ side }: { side: ProfileSide }) => {
  const { t } = useTranslation();
  if (!side.present) {
    return (
      <Badge
        variant="outline"
        className="whitespace-nowrap text-muted-foreground"
      >
        {t("compare.not_on_cluster")}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className={`whitespace-nowrap ${statusClass(side.status)}`}
    >
      {side.status ?? t("compare.unknown")}
    </Badge>
  );
};
