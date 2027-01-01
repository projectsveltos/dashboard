import { AxiosError, type AxiosResponse } from "axios";
import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

import {
  getMcpErrorMessage,
  isLicenseRequired,
  isPermissionDenied,
} from "@/utils/mcpErrorMessage";

// t returns the key, so the tests show which message is chosen
const t = ((key: string) => key) as unknown as TFunction;

const errorWithResponse = (status: number, data?: unknown): AxiosError =>
  new AxiosError("failed", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    data,
  } as AxiosResponse);

describe("getMcpErrorMessage", () => {
  it("says the MCP server cannot be reached when it answers 503", () => {
    expect(getMcpErrorMessage(errorWithResponse(503), t)).toBe(
      "common.mcp_unavailable",
    );
  });

  it("says the MCP server cannot be reached when there is no answer", () => {
    const networkError = new AxiosError("Network Error", "ERR_NETWORK");
    expect(getMcpErrorMessage(networkError, t)).toBe("common.mcp_unavailable");
  });

  it("shows the reason sent by the backend when the user is not allowed", () => {
    const reason =
      'permission denied: clustersummaries.config.projectsveltos.io is forbidden: User "viewer" cannot list resource';
    expect(
      getMcpErrorMessage(errorWithResponse(403, { error: reason }), t),
    ).toBe(reason);
    expect(
      getMcpErrorMessage(errorWithResponse(401, { error: reason }), t),
    ).toBe(reason);
  });

  it("says the user is not allowed when the backend sends no reason", () => {
    expect(getMcpErrorMessage(errorWithResponse(403), t)).toBe(
      "common.mcp_forbidden",
    );
    expect(getMcpErrorMessage(errorWithResponse(403, { error: "" }), t)).toBe(
      "common.mcp_forbidden",
    );
  });

  it("says a license is needed when the backend answers 402", () => {
    expect(
      getMcpErrorMessage(
        errorWithResponse(402, { code: "license_required" }),
        t,
      ),
    ).toBe("common.mcp_license_required");
  });

  it("says the request failed for any other error", () => {
    expect(getMcpErrorMessage(errorWithResponse(500), t)).toBe(
      "common.mcp_failed",
    );
    expect(getMcpErrorMessage(new Error("boom"), t)).toBe("common.mcp_failed");
  });
});

describe("isLicenseRequired", () => {
  it("is true only for a 402 answer", () => {
    expect(isLicenseRequired(errorWithResponse(402))).toBe(true);
    expect(isLicenseRequired(errorWithResponse(403))).toBe(false);
    expect(isLicenseRequired(errorWithResponse(500))).toBe(false);
    expect(
      isLicenseRequired(new AxiosError("Network Error", "ERR_NETWORK")),
    ).toBe(false);
    expect(isLicenseRequired(new Error("other"))).toBe(false);
  });
});

describe("isPermissionDenied", () => {
  it("is true for a 401 and a 403 answer only", () => {
    expect(isPermissionDenied(errorWithResponse(401))).toBe(true);
    expect(isPermissionDenied(errorWithResponse(403))).toBe(true);
    expect(isPermissionDenied(errorWithResponse(402))).toBe(false);
    expect(isPermissionDenied(errorWithResponse(500))).toBe(false);
    expect(isPermissionDenied(new Error("other"))).toBe(false);
  });
});
