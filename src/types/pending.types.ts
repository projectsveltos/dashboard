// What is waiting to be deployed to a paused cluster, as reported by ui-backend (/pendingFeatures).

export type PendingFeatureReason =
  | "ConfigurationChanged"
  | "NotDeployed"
  | "PendingRemoval"
  | "EvaluationFailed";

export type PendingChange = "Added" | "Removed" | "Changed";

// Something that changed in a feature. For a Helm chart namespace and name are the ones of the release.
export type PendingItem = {
  kind: string;
  namespace?: string;
  name: string;
  change: PendingChange;
  detail?: string;
};

export type PendingFeature = {
  profileName: string;
  profileType: string;
  featureID: string;
  reason: PendingFeatureReason;
  // Set when items does not tell the whole story: it can be empty, and it carries the error of EvaluationFailed
  message?: string;
  items: PendingItem[];
  // More items changed than the ones listed
  itemsTruncated: boolean;
};

export type PendingFeaturesResponse = {
  totalPendingFeatures: number;
  pendingFeatures: PendingFeature[];
};
