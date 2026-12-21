import { describe, expect, it } from "vitest";

import { MatchingCluster, RolloutState } from "@/types/profile.types";
import { sortMatchingClusters } from "@/utils/matchingClusters";

function cluster(
  namespace: string,
  name: string,
  featureStatus?: string,
  rolloutState?: RolloutState,
  kind = "SveltosCluster",
) {
  return {
    cluster: { kind, namespace, name, apiVersion: "v1" },
    clusterFeatureSummaries: featureStatus
      ? [{ featureID: "Helm", status: featureStatus }]
      : [],
    rolloutState,
  } as MatchingCluster;
}

function keys(clusters: MatchingCluster[]): string[] {
  return clusters.map((c) => `${c.cluster.namespace}/${c.cluster.name}`);
}

describe("sortMatchingClusters", () => {
  it("sorts by namespace first and by name later when the status is the same", () => {
    const sorted = sortMatchingClusters([
      cluster("staging", "kind-staging-2", "Provisioned"),
      cluster("production", "cluster4", "Provisioned"),
      cluster("staging", "cluster1", "Provisioned"),
      cluster("production", "cluster3", "Provisioned"),
      cluster("staging", "kind-staging-1", "Provisioned"),
    ]);

    expect(keys(sorted)).toEqual([
      "production/cluster3",
      "production/cluster4",
      "staging/cluster1",
      "staging/kind-staging-1",
      "staging/kind-staging-2",
    ]);
  });

  it("puts failed first, then provisioning, then pending and provisioned last", () => {
    const sorted = sortMatchingClusters([
      cluster("staging", "a-provisioned", "Provisioned"),
      cluster("staging", "b-pending", undefined, "waiting"),
      cluster("staging", "c-provisioning", "Provisioning"),
      cluster("staging", "d-failed", "Failed"),
    ]);

    expect(keys(sorted)).toEqual([
      "staging/d-failed",
      "staging/c-provisioning",
      "staging/b-pending",
      "staging/a-provisioned",
    ]);
  });

  it("keeps a cluster which retries after a failed attempt with the provisioning ones", () => {
    const retrying = cluster("staging", "z");
    retrying.clusterFeatureSummaries = [
      {
        featureID: "Helm",
        status: "Provisioning",
        failureMessage: "not ready",
      },
    ] as MatchingCluster["clusterFeatureSummaries"];

    const sorted = sortMatchingClusters([
      cluster("staging", "a", "Provisioned"),
      retrying,
      cluster("staging", "b", "Failed"),
    ]);

    expect(keys(sorted)).toEqual(["staging/b", "staging/z", "staging/a"]);
  });

  it("gives the same order whatever the order received", () => {
    const clusters = [
      cluster("b", "x", "Provisioned"),
      cluster("a", "z", "Provisioning"),
      cluster("a", "y", "Provisioned"),
      cluster("b", "w", "Failed"),
    ];
    const reversed = [...clusters].reverse();

    expect(keys(sortMatchingClusters(clusters))).toEqual(
      keys(sortMatchingClusters(reversed)),
    );
  });

  it("sorts clusters with the same status, namespace and name by kind", () => {
    const sorted = sortMatchingClusters([
      cluster("ns", "c", "Provisioned", undefined, "SveltosCluster"),
      cluster("ns", "c", "Provisioned", undefined, "Cluster"),
    ]);

    expect(sorted.map((c) => c.cluster.kind)).toEqual([
      "Cluster",
      "SveltosCluster",
    ]);
  });

  it("does not change the array received", () => {
    const clusters = [
      cluster("b", "x", "Provisioned"),
      cluster("a", "y", "Failed"),
    ];
    sortMatchingClusters(clusters);

    expect(keys(clusters)).toEqual(["b/x", "a/y"]);
  });
});
