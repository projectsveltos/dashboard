import { AxiosError, AxiosHeaders } from "axios";
import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

import { getApprovePromotionErrorMessage } from "@/utils/approvePromotionError";

// Returns the key it is asked to translate
const t = ((key: string) => key) as unknown as TFunction;

function failedWith(status: number): AxiosError {
  const response = {
    status,
    data: {},
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
  return new AxiosError("failed", undefined, undefined, undefined, response);
}

describe("getApprovePromotionErrorMessage", () => {
  it("says the user is not allowed when the API server forbids it", () => {
    expect(getApprovePromotionErrorMessage(failedWith(403), t)).toBe(
      "common.promotion_approve_forbidden",
    );
  });

  it("says the promotion moved on when the stage is not waiting anymore", () => {
    expect(getApprovePromotionErrorMessage(failedWith(409), t)).toBe(
      "common.promotion_approve_conflict",
    );
  });

  it("says the request failed for anything else", () => {
    expect(getApprovePromotionErrorMessage(failedWith(500), t)).toBe(
      "common.promotion_approve_failed",
    );
    expect(getApprovePromotionErrorMessage(new Error("network"), t)).toBe(
      "common.promotion_approve_failed",
    );
  });
});
