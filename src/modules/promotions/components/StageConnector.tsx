import { useTranslation } from "react-i18next";
import { ArrowRight, ChevronRight, Hand } from "lucide-react";

import { cn } from "@/lib/utils";
import { PromotionTrigger } from "@/types/promotion.types";

// The link between two stages: an arrow which tells how the promotion moves from one stage to the next.
// A manual trigger stands out in amber, and is filled when the promotion waits at it for an approval.
export function StageConnector({
  trigger,
  awaitingApproval = false,
}: {
  trigger: PromotionTrigger;
  // The promotion is done with the previous stage and waits for somebody to approve this move
  awaitingApproval?: boolean;
}) {
  const { t } = useTranslation();
  const manual = trigger === "manual";

  return (
    <div className="flex min-w-36 items-center px-1">
      <div className="h-0.5 flex-1 bg-muted-foreground/40" />
      <span
        className={cn(
          "flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1 text-sm font-semibold",
          !manual && "border-muted-foreground/40 bg-background",
          manual &&
            "border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
          manual &&
            awaitingApproval &&
            "border-amber-600 bg-amber-400 text-amber-950 dark:bg-amber-500 dark:text-amber-950",
        )}
      >
        {manual ? (
          <Hand className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowRight
            className="h-4 w-4 shrink-0 rtl:-scale-x-100"
            aria-hidden="true"
          />
        )}
        {manual
          ? t("common.trigger_manual_approval")
          : t("common.trigger_auto_label")}
      </span>
      <div className="h-0.5 flex-1 bg-muted-foreground/40" />
      <ChevronRight
        className="-ms-1.5 h-5 w-5 shrink-0 text-muted-foreground/60 rtl:-scale-x-100"
        aria-hidden="true"
      />
    </div>
  );
}
