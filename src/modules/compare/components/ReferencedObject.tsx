import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { ObjectResult } from "@/types/compare.types";
import { DiffBlock } from "@/modules/compare/components/DiffBlock";

const RESULT_KEYS: Record<string, string> = {
  ContentDiffers: "compare.result_content_differs",
  NotPermitted: "compare.result_not_permitted",
  DifferentObjects: "compare.result_different_objects",
  Unknown: "compare.result_unknown",
};

const SELF_EXPLAINED: ObjectResult[] = ["OnlyInFirst", "OnlyInSecond"];

const WARNING_CLASS =
  "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300";

type ReferencedObjectProps = {
  result: ObjectResult;
  note?: string;
  differingKeys?: string[];
  contentDiff?: string;
  diffTruncated?: boolean;
};

// ReferencedObject is one ConfigMap, Secret or source a profile reads, and what differs between the two
// clusters. The note comes from the tool and already says which object is used for which cluster.
export const ReferencedObject = ({
  result,
  note,
  differingKeys,
  contentDiff,
  diffTruncated,
}: ReferencedObjectProps) => {
  const { t } = useTranslation();
  // An object used for one cluster only is described by the note: no need for a second line saying it
  const resultKey = SELF_EXPLAINED.includes(result)
    ? undefined
    : RESULT_KEYS[result];
  return (
    <div className="mt-3 border-t pt-2 text-[13px] leading-relaxed">
      {note && <p>{note}</p>}
      {resultKey && (
        <Badge variant="outline" className={`mt-1 ${WARNING_CLASS}`}>
          {t(resultKey)}
        </Badge>
      )}
      {differingKeys && differingKeys.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("compare.differing_keys", {
            keys: differingKeys.join(", "),
            count: differingKeys.length,
          })}
        </p>
      )}
      {contentDiff && (
        <DiffBlock diff={contentDiff} truncated={diffTruncated} />
      )}
    </div>
  );
};
