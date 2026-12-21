import { describe, expect, it } from "vitest";

import {
  MatchingCluster,
  ProfileInfo,
  RolloutState,
  RolloutSummary,
} from "@/types/profile.types";
import {
  getProfileRefetchInterval,
  isProfileSettled,
  PROFILE_REFRESH_INTERVAL_MS,
} from "@/utils/profileRefresh";

function cluster(status: string, rolloutState?: RolloutState): MatchingCluster {
  return {
    cluster: {
      kind: "SveltosCluster",
      namespace: "ns",
      name: status,
      apiVersion: "v1",
    },
    clusterFeatureSummaries: [{ featureID: "Helm", status }],
    rolloutState,
  } as MatchingCluster;
}

function profile(
  matchingClusters: MatchingCluster[],
  rollout?: RolloutSummary,
): ProfileInfo {
  return { matchingClusters, rollout } as ProfileInfo;
}

describe("isProfileSettled", () => {
  it("is settled when every cluster is provisioned and no rollout is in progress", () => {
    expect(
      isProfileSettled(
        profile([cluster("Provisioned"), cluster("Provisioned")]),
      ),
    ).toBe(true);
    expect(isProfileSettled(profile([]))).toBe(true);
  });

  it("is not settled while a cluster is provisioning, failed or waiting for its turn", () => {
    expect(
      isProfileSettled(
        profile([cluster("Provisioned"), cluster("Provisioning")]),
      ),
    ).toBe(false);
    expect(isProfileSettled(profile([cluster("Failed")]))).toBe(false);
    expect(
      isProfileSettled(
        profile([cluster("Provisioned"), cluster("Provisioned", "waiting")]),
      ),
    ).toBe(false);
  });

  it("is not settled while a rollout is in progress", () => {
    const rollout = { maxUpdate: 1, updated: 1, updating: 1 } as RolloutSummary;
    expect(isProfileSettled(profile([cluster("Provisioned")], rollout))).toBe(
      false,
    );
  });
});

describe("getProfileRefetchInterval", () => {
  it("does not poll before the first answer", () => {
    expect(getProfileRefetchInterval(undefined)).toBe(false);
  });

  it("polls until the profile is settled", () => {
    expect(getProfileRefetchInterval(profile([cluster("Provisioning")]))).toBe(
      PROFILE_REFRESH_INTERVAL_MS,
    );
    expect(getProfileRefetchInterval(profile([cluster("Provisioned")]))).toBe(
      false,
    );
  });
});
