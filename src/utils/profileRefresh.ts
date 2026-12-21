import { ProfileInfo } from "@/types/profile.types";
import { getClusterStatus } from "@/utils/clusterStatus";

// How often the clusters matching a profile are reloaded while some of them are still changing: ui-backend serves
// them from its cache, and the cluster statuses are not pushed to the browser
export const PROFILE_REFRESH_INTERVAL_MS = 5_000;

// A profile is settled when no rollout is in progress and every matching cluster is provisioned. A cluster which
// failed is not settled: Sveltos keeps retrying it.
export function isProfileSettled(profile: ProfileInfo): boolean {
  if (profile.rollout) {
    return false;
  }

  return (profile.matchingClusters ?? []).every(
    (cluster) => getClusterStatus(cluster) === "provisioned",
  );
}

// The refetchInterval of the query which shows a profile: poll until the profile is settled. There is nothing to
// poll before the first answer arrived.
export function getProfileRefetchInterval(
  profile?: ProfileInfo,
): number | false {
  if (!profile) {
    return false;
  }

  return isProfileSettled(profile) ? false : PROFILE_REFRESH_INTERVAL_MS;
}
