import { isAxiosError } from "axios";
import type { TFunction } from "i18next";

const STATUS_UNAUTHORIZED = 401;
const STATUS_FORBIDDEN = 403;
const STATUS_SERVICE_UNAVAILABLE = 503;

// getMcpErrorMessage returns what to show for a failed request that goes through the MCP server.
//   - no answer, or 503: the MCP server cannot be reached
//   - 401 and 403: the user is not allowed. The backend sends the reason in the body
//     ({"error": "..."}) and it is shown as is, so the user knows what permission is missing
//   - anything else: the request failed
export function getMcpErrorMessage(error: unknown, t: TFunction): string {
  if (!isAxiosError(error)) {
    return t("common.mcp_failed");
  }

  const response = error.response;
  if (!response || response.status === STATUS_SERVICE_UNAVAILABLE) {
    return t("common.mcp_unavailable");
  }

  if (
    response.status === STATUS_FORBIDDEN ||
    response.status === STATUS_UNAUTHORIZED
  ) {
    const reason = response.data?.error;
    return typeof reason === "string" && reason.length > 0
      ? reason
      : t("common.mcp_forbidden");
  }

  return t("common.mcp_failed");
}
