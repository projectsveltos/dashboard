import { MatchingCluster } from "@/types/profile.types";

export type ClusterStatus =
  "failed" | "pending" | "provisioning" | "provisioned";

// The status of a cluster is derived from the status of its features and from its place in the rollout
export function getClusterStatus(
  cluster: Pick<MatchingCluster, "clusterFeatureSummaries" | "rolloutState">,
): ClusterStatus {
  const features = cluster.clusterFeatureSummaries;
  if (features.some((feature) => feature.failureMessage)) {
    return "failed";
  }

  // maxUpdate clusters are already being updated: nothing is deployed to this cluster until a slot is free
  if (cluster.rolloutState === "waiting") {
    return "pending";
  }

  // No feature yet (for instance, waiting for a dependency) or a feature not deployed yet
  if (
    features.length === 0 ||
    features.some((feature) => feature.status !== "Provisioned")
  ) {
    return "provisioning";
  }

  return "provisioned";
}
