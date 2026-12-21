import { MatchingCluster } from "@/types/profile.types";
import { ClusterStatus, getClusterStatus } from "@/utils/clusterStatus";

// What needs attention comes first: the clusters which failed, then the ones being updated, then the ones waiting
// for their turn, and last the ones which are done
const statusRank: Record<ClusterStatus, number> = {
  failed: 0,
  provisioning: 1,
  pending: 2,
  provisioned: 3,
};

function compareStrings(a: string, b: string): number {
  if (a < b) {
    return -1;
  }
  return a > b ? 1 : 0;
}

// The backend does not guarantee the order of the matching clusters: it can change at every refresh.
// Sort them by status, so that what still needs attention is on top, and by namespace and name inside each
// status, so that the table does not move under the user when nothing changed.
export function sortMatchingClusters(
  clusters: MatchingCluster[],
): MatchingCluster[] {
  return clusters
    .map((cluster) => ({
      cluster,
      rank: statusRank[getClusterStatus(cluster)],
    }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        compareStrings(
          a.cluster.cluster.namespace,
          b.cluster.cluster.namespace,
        ) ||
        compareStrings(a.cluster.cluster.name, b.cluster.cluster.name) ||
        compareStrings(a.cluster.cluster.kind, b.cluster.cluster.kind),
    )
    .map((entry) => entry.cluster);
}
