import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { PendingChange } from "@/types/pending.types";
import { pendingChangeKey } from "@/utils/pendingFeatures";

// Added is green, Removed red and Changed amber, like the other warnings
const changeClassNames: Record<PendingChange, string> = {
  Added:
    "border-green-500 bg-green-50 text-green-700 dark:border-green-400 dark:bg-green-950 dark:text-green-300",
  Removed:
    "border-red-500 bg-red-50 text-red-700 dark:border-red-400 dark:bg-red-950 dark:text-red-300",
  Changed:
    "border-amber-500 bg-amber-50 text-amber-700 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-300",
};

export const PendingChangeBadge = ({ change }: { change: PendingChange }) => {
  const { t } = useTranslation();

  return (
    <Badge variant="outline" className={changeClassNames[change]}>
      {t(pendingChangeKey(change))}
    </Badge>
  );
};
