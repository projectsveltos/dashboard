import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

const STATUS_FORBIDDEN = 403;
const STATUS_CONFLICT = 409;

// getApprovePromotionErrorMessage returns what to show when approving a stage failed.
//   - 403: the API server does not let the user patch the ClusterPromotion
//   - 409: the stage is not waiting for an approval anymore, or the promotion changed. The page is refreshed, so the
//     user sees where the promotion is now.
//   - anything else: the request failed
export function getApprovePromotionErrorMessage(
  error: unknown,
  t: TFunction,
): string {
  if (isAxiosError(error)) {
    if (error.response?.status === STATUS_FORBIDDEN) {
      return t("common.promotion_approve_forbidden");
    }
    if (error.response?.status === STATUS_CONFLICT) {
      return t("common.promotion_approve_conflict");
    }
  }

  return t("common.promotion_approve_failed");
}
