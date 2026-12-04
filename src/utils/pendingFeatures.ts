import {
  AddonData,
  AddonTableData,
  AddonTypes,
  TableAddonTypes,
} from "@/types/addon.types";
import {
  PendingChange,
  PendingFeature,
  PendingFeatureReason,
  PendingItem,
} from "@/types/pending.types";

const HELM_FEATURE_ID = "Helm";

// The features of a profile shown on each tab. Kustomize deploys resources, so it is with the Resources tab.
const featureIDsByTab: Partial<Record<TableAddonTypes, string[]>> = {
  [AddonTypes.HELM]: [HELM_FEATURE_ID],
  [AddonTypes.RESOURCE]: ["Resources", "Kustomize"],
};

export function pendingReasonKey(reason: PendingFeatureReason): string {
  return `common.pending_reason_${reason}`;
}

export function pendingChangeKey(change: PendingChange): string {
  return `common.pending_change_${change}`;
}

// The way the rows of the Helm charts table name the profile: ClusterProfile/<name> or Profile/<name>
export function getProfileReference(feature: PendingFeature): string {
  return `${feature.profileType}/${feature.profileName}`;
}

// The pending features shown on a tab, none for a tab with nothing to show
export function getPendingFeaturesForTab(
  features: PendingFeature[],
  tab: TableAddonTypes,
): PendingFeature[] {
  const featureIDs = featureIDsByTab[tab] ?? [];
  return features.filter((feature) => featureIDs.includes(feature.featureID));
}

// The change a profile makes to a Helm release, none when nothing is pending for it.
// profileReference is the profile of the row: ClusterProfile/<name> or Profile/<name>.
export function findHelmPendingItem(
  features: PendingFeature[],
  profileReference: string | undefined,
  releaseNamespace: string | undefined,
  releaseName: string | undefined,
): PendingItem | undefined {
  const helmFeatures = getPendingFeaturesForTab(features, AddonTypes.HELM);

  for (const feature of helmFeatures) {
    if (getProfileReference(feature) !== profileReference) {
      continue;
    }
    const item = feature.items.find(
      (candidate) =>
        candidate.namespace === releaseNamespace &&
        candidate.name === releaseName,
    );
    if (item) {
      return item;
    }
  }
  return undefined;
}

export function findProfilePendingFeature(
  features: PendingFeature[],
  profileType: string | undefined,
  profileName: string | undefined,
  featureID: string | undefined,
): PendingFeature | undefined {
  return features.find(
    (feature) =>
      feature.profileType === profileType &&
      feature.profileName === profileName &&
      feature.featureID === featureID,
  );
}

// What a tab shows next to its name. A feature whose items are not known counts as one, so a tab with something
// pending is never shown with 0.
function countPending(features: PendingFeature[]): number {
  return features.reduce(
    (total, feature) => total + Math.max(feature.items.length, 1),
    0,
  );
}

// Number of changes pending for the Helm charts and the Resources tabs, and of features for the Profiles tab
export function getPendingTabCounts(
  features: PendingFeature[],
): Partial<Record<TableAddonTypes, number>> {
  return {
    [AddonTypes.HELM]: countPending(
      getPendingFeaturesForTab(features, AddonTypes.HELM),
    ),
    [AddonTypes.RESOURCE]: countPending(
      getPendingFeaturesForTab(features, AddonTypes.RESOURCE),
    ),
    [AddonTypes.PROFILE]: features.length,
  };
}

// Number of profiles with something pending, by feature: "Helm", "Resources", "Kustomize"
export function countProfilesByFeature(
  features: PendingFeature[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const feature of features) {
    counts[feature.featureID] = (counts[feature.featureID] ?? 0) + 1;
  }
  return counts;
}

function addPendingToHelmRows(
  rows: AddonData[],
  features: PendingFeature[],
): AddonData[] {
  return rows.map((row) => ({
    ...row,
    pendingItem: findHelmPendingItem(
      features,
      row.profileName,
      row.namespace,
      row.releaseName,
    ),
  }));
}

function addPendingToProfileRows(
  rows: AddonData[],
  features: PendingFeature[],
): AddonData[] {
  return rows.map((row) => ({
    ...row,
    pendingFeature: findProfilePendingFeature(
      features,
      row.profileType,
      row.profileName,
      row.featureID,
    ),
  }));
}

// addPendingToAddonsData marks, in the rows of the Helm charts and of the profiles, what is pending. When
// nothing is pending the data is returned as it is, so the tables do not show the Pending column.
export function addPendingToAddonsData(
  addonsData: Record<TableAddonTypes, AddonTableData>,
  features: PendingFeature[],
): Record<TableAddonTypes, AddonTableData> {
  if (features.length === 0) {
    return addonsData;
  }

  const helm = addonsData[AddonTypes.HELM];
  const profile = addonsData[AddonTypes.PROFILE];

  return {
    ...addonsData,
    [AddonTypes.HELM]: {
      ...helm,
      helmReleases: addPendingToHelmRows(helm.helmReleases ?? [], features),
      showPending: true,
    },
    [AddonTypes.PROFILE]: {
      ...profile,
      profiles: addPendingToProfileRows(profile.profiles ?? [], features),
      showPending: true,
    },
  };
}
