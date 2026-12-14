import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import {
  PromotionState,
  promotionStateStyle,
  StageState,
  stageStateStyle,
} from "@/utils/promotionState";

export function StageStateBadge({
  state,
  awaitingApproval = false,
}: {
  state: StageState;
  awaitingApproval?: boolean;
}) {
  const { t } = useTranslation();
  if (awaitingApproval) {
    const style = promotionStateStyle.waitingForApproval;
    return <Badge variant={style.variant}>{t(style.labelKey)}</Badge>;
  }
  const style = stageStateStyle[state];
  return <Badge variant={style.variant}>{t(style.labelKey)}</Badge>;
}

export function PromotionStateBadge({ state }: { state: PromotionState }) {
  const { t } = useTranslation();
  const style = promotionStateStyle[state];
  return <Badge variant={style.variant}>{t(style.labelKey)}</Badge>;
}
