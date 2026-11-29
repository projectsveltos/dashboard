// A query whose component shows the error itself (the text of a button that runs a check, for
// instance) is created with this meta. The app-wide error handler then shows no toast for it:
// the user would see the same failure twice, the second time as a generic message.
export const SHOWS_ERROR_INLINE_META = { showsErrorInline: true } as const;

// shouldToastQueryError returns false for a query created with SHOWS_ERROR_INLINE_META.
export function shouldToastQueryError(
  meta: Record<string, unknown> | undefined,
): boolean {
  return meta?.showsErrorInline !== true;
}
