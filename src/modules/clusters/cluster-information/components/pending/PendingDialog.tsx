import { Clock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/lib/components/ui/data-display/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/lib/components/ui/data-display/table";
import { Button } from "@/lib/components/ui/inputs/button";
import { PendingFeature } from "@/types/pending.types";
import { pendingReasonKey } from "@/utils/pendingFeatures";
import { PendingChangeBadge } from "@/modules/clusters/cluster-information/components/pending/PendingChangeBadge";

interface PendingDialogProps {
  feature: PendingFeature;
}

// Table wraps itself in a min-h-120 div: reset it so a short list neither
// leaves blank space nor shows a scrollbar
const tableContainerClassName = "max-h-96 overflow-y-auto [&>div]:min-h-0";

// TableCell truncates at 6rem by default, which cuts a kind
const cellClassName = "max-w-none whitespace-nowrap";

// PendingDialog lists what is waiting to be deployed for a feature of a profile: the reason, and the items which
// changed when they are known.
export const PendingDialog = ({ feature }: PendingDialogProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        // Amber, like the other warnings, so it stands out
        className="border-amber-500 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-300 dark:hover:bg-amber-900 dark:hover:text-amber-200"
        title={t(pendingReasonKey(feature.reason))}
        onClick={() => setOpen(true)}
      >
        <Clock className="w-4 h-4 mr-1" />
        {feature.items.length > 0
          ? t("common.pending_changes_count", { number: feature.items.length })
          : t(pendingReasonKey(feature.reason))}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>
              {t("common.pending_changes")}: {feature.featureID}
            </DialogTitle>
            <DialogDescription>
              {feature.profileType} {feature.profileName}:{" "}
              {t(pendingReasonKey(feature.reason))}
            </DialogDescription>
          </DialogHeader>
          {feature.message && (
            <p className="text-sm text-muted-foreground">{feature.message}</p>
          )}
          {feature.items.length > 0 && (
            <div className={tableContainerClassName}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("common.pending_change")}</TableHead>
                    <TableHead>{t("common.kind")}</TableHead>
                    <TableHead>{t("common.namespace")}</TableHead>
                    <TableHead>{t("common.name")}</TableHead>
                    <TableHead>{t("common.pending_detail")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feature.items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className={cellClassName}>
                        <PendingChangeBadge change={item.change} />
                      </TableCell>
                      <TableCell className={cellClassName}>
                        {item.kind}
                      </TableCell>
                      <TableCell className={cellClassName}>
                        {item.namespace || "-"}
                      </TableCell>
                      <TableCell className="max-w-md break-words whitespace-normal">
                        {item.name}
                      </TableCell>
                      <TableCell className="max-w-md break-words whitespace-normal">
                        {item.detail || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {feature.itemsTruncated && (
            <p className="text-xs text-muted-foreground">
              {t("common.pending_truncated")}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
