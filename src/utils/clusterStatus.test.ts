import { describe, expect, it } from "vitest";

import { MatchingCluster, RolloutState } from "@/types/profile.types";
import { getClusterStatus } from "@/utils/clusterStatus";

type FeatureSummary = MatchingCluster["clusterFeatureSummaries"][number];

function feature(status: string, failureMessage?: string): FeatureSummary {
  return { featureID: "Helm", status, failureMessage } as FeatureSummary;
}

function cluster(
  features: FeatureSummary[],
  rolloutState?: RolloutState,
): Pick<MatchingCluster, "clusterFeatureSummaries" | "rolloutState"> {
  return { clusterFeatureSummaries: features, rolloutState };
}

describe("getClusterStatus", () => {
  it("is provisioned when every feature is provisioned", () => {
    expect(getClusterStatus(cluster([feature("Provisioned")]))).toBe(
      "provisioned",
    );
  });

  it("is provisioning when a feature is not provisioned or there is no feature yet", () => {
    expect(getClusterStatus(cluster([feature("Provisioning")]))).toBe(
      "provisioning",
    );
    expect(getClusterStatus(cluster([]))).toBe("provisioning");
  });

  it("is failed when a feature is failed, with or without a failure message", () => {
    expect(getClusterStatus(cluster([feature("Failed", "timeout")]))).toBe(
      "failed",
    );
    expect(getClusterStatus(cluster([feature("Failed")]))).toBe("failed");
    expect(
      getClusterStatus(cluster([feature("FailedNonRetriable", "invalid")])),
    ).toBe("failed");
  });

  it("is provisioning, not failed, while a feature retries after a failed attempt", () => {
    expect(
      getClusterStatus(cluster([feature("Provisioning", "not healthy yet")])),
    ).toBe("provisioning");
  });

  it("is pending, not provisioning, while the cluster waits for a maxUpdate slot", () => {
    expect(getClusterStatus(cluster([], "waiting"))).toBe("pending");
    expect(
      getClusterStatus(cluster([feature("Provisioning")], "waiting")),
    ).toBe("pending");
  });

  it("keeps provisioning for a cluster which is being updated", () => {
    expect(
      getClusterStatus(cluster([feature("Provisioning")], "updating")),
    ).toBe("provisioning");
  });

  it("still reports a failure of a cluster which waits", () => {
    expect(
      getClusterStatus(cluster([feature("Failed", "timeout")], "waiting")),
    ).toBe("failed");
  });
});
