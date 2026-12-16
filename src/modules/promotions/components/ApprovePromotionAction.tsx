import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/lib/components/ui/inputs/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/data-display/dialog";
import useApprovePromotion from "@/modules/promotions/hooks/useApprovePromotion";
import { getApprovePromotionErrorMessage } from "@/utils/approvePromotionError";
import { ApprovalAction } from "@/utils/promotionState";

// Lets the user approve the manual trigger of the stage the promotion waits at. A user who is not allowed to
// approve is told so. Approving cannot be undone from here.
export function ApprovePromotionAction({
  promotionName,
  action,
}: {
  promotionName: string;
  action: ApprovalAction;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const approve = useApprovePromotion();
  const nextStageName = action.nextStage.name;

  if (!action.canApprove) {
    return (
      <p className="max-w-xs text-right text-xs text-muted-foreground">
        {t("common.promotion_cannot_approve")}
      </p>
    );
  }

  // The approval is not reset by the controller after the promotion moves on: the next manual stage needs no approval
  const staysApproved = !action.stage.triggerSpec?.manual?.automaticReset;

  const handleApprove = () => {
    approve.mutate(
      { name: promotionName, stage: action.stage.name },
      {
        onSuccess: () =>
          toast.success(
            t("common.promotion_approved", { stage: nextStageName }),
          ),
        onError: (error) =>
          toast.error(getApprovePromotionErrorMessage(error, t)),
        onSettled: () => setOpen(false),
      },
    );
  };

  return (
    <>
      <Button className="whitespace-nowrap" onClick={() => setOpen(true)}>
        <Check className="mr-1.5 h-4 w-4" />
        {t("common.promotion_approve", { stage: nextStageName })}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("common.promotion_approve_title", { stage: nextStageName })}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {t("common.promotion_approve_text", { stage: nextStageName })}
          </p>
          {staysApproved && (
            <p className="rounded-md border border-yellow-500/50 bg-yellow-50 p-3 text-sm dark:bg-yellow-950/30">
              {t("common.promotion_approve_stays_approved")}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleApprove} disabled={approve.isPending}>
              {t("common.promotion_approve_confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// The promotion waits for an approval, but the controller has not paused the stage for it yet: say why there is no
// button. It shows up by itself, the page reloads while the promotion moves.
export function ApprovalNotReady({ stageName }: { stageName: string }) {
  const { t } = useTranslation();

  return (
    <p className="max-w-xs text-right text-xs text-muted-foreground">
      {t("common.promotion_approve_not_ready", { stage: stageName })}
    </p>
  );
}
