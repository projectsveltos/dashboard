import { useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { Button } from "@/lib/components/ui/inputs/button";
import { ClusterType } from "@/types/cluster.types";
import { ClusterPicker } from "@/modules/compare/components/ClusterPicker";
import { CompareCluster, comparePath } from "@/utils/compareClusters";

type CompareWithButtonProps = {
  namespace: string;
  name: string;
};

// CompareWithButton is on the page of a cluster. The user picks a second cluster and goes to the
// comparison of the two, this cluster being the first one.
export const CompareWithButton = ({
  namespace,
  name,
}: CompareWithButtonProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useParams();
  const [open, setOpen] = useState(false);

  const current: CompareCluster = { type: tab as ClusterType, namespace, name };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="whitespace-nowrap"
        onClick={() => setOpen(true)}
      >
        <GitCompareArrows
          className="mr-2 h-4 w-4 text-violet-500"
          strokeWidth={2.4}
        />
        {t("compare.compare_with")}
        <Badge
          variant="outline"
          className="ml-2 h-4 border-primary/40 bg-primary/5 px-1.5 py-0 text-[8px] font-bold text-primary"
        >
          ENT
        </Badge>
      </Button>
      <ClusterPicker
        open={open}
        onOpenChange={setOpen}
        title={t("compare.pick_second", { name })}
        exclude={current}
        onSelect={(second) => navigate(comparePath(current, second))}
      />
    </>
  );
};
