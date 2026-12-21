import { MatchingCluster } from "@/types/profile.types";

export type ClusterStatus =
  "failed" | "pending" | "provisioning" | "provisioned";

// Feature statuses addon-controller uses to report a failure
const FAILED_FEATURE_STATUSES = ["Failed", "FailedNonRetriable"];

// The status of a cluster is derived from the status of its features and from its place in the rollout
export function getClusterStatus(
  cluster: Pick<MatchingCluster, "clusterFeatureSummaries" | "rolloutState">,
): ClusterStatus {
  const features = cluster.clusterFeatureSummaries;
  // A feature still Provisioning can carry a failure message: the last attempt failed (for instance a
  // health check not passing yet) and Sveltos retries. It is not reported as failed, the message is shown
  // in the feature details.
  if (
    features.some((feature) => FAILED_FEATURE_STATUSES.includes(feature.status))
  ) {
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
