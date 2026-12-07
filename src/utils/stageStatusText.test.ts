import { describe, expect, it } from "vitest";
import { TFunction } from "i18next";

import {
  describeStageStatus,
  isStageProgressText,
} from "@/utils/stageStatusText";

// Returns the key and the parameters: the wording lives in the locale files
const t = ((key: string, params?: Record<string, string>) =>
  `${key} ${JSON.stringify(params ?? {})}`) as unknown as TFunction;

const local = (iso: string) => new Date(iso).toLocaleString("en-US");

describe("describeStageStatus", () => {
  const delayed =
    "Delayed: Waiting for Time Window: 2026-12-07T19:18:45Z (2026-12-07T19:17:45Z)";

  it("names the stages a delayed promotion moves between", () => {
    expect(describeStageStatus(t, delayed, "dev", "staging")).toBe(
      `common.stage_status_delayed ${JSON.stringify({
        from: "dev",
        to: "staging",
        until: local("2026-12-07T19:18:45Z"),
        since: local("2026-12-07T19:17:45Z"),
      })}`,
    );
  });

  it("does not name the stages when it does not know them", () => {
    expect(describeStageStatus(t, delayed)).toContain(
      "common.stage_status_delayed_no_stages",
    );
    expect(describeStageStatus(t, delayed, "dev")).toContain(
      "common.stage_status_delayed_no_stages",
    );
  });

  it("names the stages of a promotion waiting for approval", () => {
    expect(
      describeStageStatus(
        t,
        "Paused: Awaiting Manual Approval (2026-12-07T17:38:52Z)",
        "staging",
        "prod",
      ),
    ).toBe(
      `common.stage_status_awaiting_approval ${JSON.stringify({
        from: "staging",
        to: "prod",
        since: local("2026-12-07T17:38:52Z"),
      })}`,
    );
  });

  it("shows the times of any other text as local times", () => {
    expect(
      describeStageStatus(
        t,
        "Clusters are being provisioned (2026-12-07T18:02:51Z)",
        "dev",
        "staging",
      ),
    ).toBe(`Clusters are being provisioned (${local("2026-12-07T18:02:51Z")})`);
  });

  it("leaves a text without times as it is", () => {
    expect(describeStageStatus(t, "Successfully provisioned")).toBe(
      "Successfully provisioned",
    );
  });
});

describe("isStageProgressText", () => {
  it("recognizes the progress texts of a stage", () => {
    expect(
      isStageProgressText(
        "Clusters are being provisioned (2026-12-07T18:02:51Z)",
      ),
    ).toBe(true);
    expect(
      isStageProgressText("Successfully provisioned (2026-12-07T18:06:51Z)"),
    ).toBe(true);
  });

  it("does not hide what the promotion waits for", () => {
    expect(
      isStageProgressText(
        "Delayed: Waiting for Time Window: 2026-12-07T19:18:45Z (2026-12-07T19:17:45Z)",
      ),
    ).toBe(false);
    expect(
      isStageProgressText(
        "Paused: Awaiting Manual Approval (2026-12-07T17:38:52Z)",
      ),
    ).toBe(false);
  });
});
