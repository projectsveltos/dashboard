import { describe, expect, it } from "vitest";

import {
  SHOWS_ERROR_INLINE_META,
  shouldToastQueryError,
} from "@/utils/queryErrorToast";

describe("shouldToastQueryError", () => {
  it("shows a toast for a query with no meta", () => {
    expect(shouldToastQueryError(undefined)).toBe(true);
    expect(shouldToastQueryError({})).toBe(true);
  });

  it("shows no toast for a query that shows its error inline", () => {
    expect(shouldToastQueryError(SHOWS_ERROR_INLINE_META)).toBe(false);
  });

  it("shows a toast when the meta says nothing about it", () => {
    expect(shouldToastQueryError({ other: true })).toBe(true);
  });
});
