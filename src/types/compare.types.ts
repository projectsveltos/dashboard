// Shapes of the answer of GET /compareClusters. The backend forwards the output of the MCP tool
// compare_managed_clusters as it is, so these follow the schema of that tool. A field the
// tool adds later is ignored here until the page uses it.

export type ProfileDifference =
  | "OnlyInFirst"
  | "OnlyInSecond"
  | "StatusDiffers"
  | "SpecDiffers"
  | "FeaturesDiffer"
  | "SameInputs"
  | "NotComparable"
  | "Identical";

export type ObjectResult =
  | "Same"
  | "ContentDiffers"
  | "OnlyInFirst"
  | "OnlyInSecond"
  | "NotPermitted"
  | "Unknown"
  | "DifferentObjects";

export interface CompareSummary {
  totalDifferences: number;
  clusterDifferences: number;
  profileDifferences: number;
  helmReleaseDifferences: number;
  resourceDifferences: number;
  referencedObjectDifferences: number;
  identicalClusterFacts: number;
  identicalProfiles: number;
  templatedProfiles: number;
  notComparableProfiles: number;
  identicalHelmReleases: number;
  identicalResources: number;
  identicalReferencedObjects: number;
}

export interface ClusterFact {
  field: string;
  first: string;
  second: string;
  different: boolean;
}

export interface ProfileSide {
  present: boolean;
  status?: string;
  failureMessage?: string;
  pendingDependencies?: string[];
}

export interface ObjectName {
  namespace?: string;
  name: string;
}

export interface TemplateResourceRefComparison {
  kind: string;
  result: ObjectResult;
  first?: ObjectName[];
  second?: ObjectName[];
  note: string;
  contentDiff?: string;
  differingKeys?: string[];
  diffTruncated?: boolean;
}

export interface ProfileComparison {
  profileKind: string;
  namespace?: string;
  name: string;
  difference: ProfileDifference;
  first: ProfileSide;
  second: ProfileSide;
  reason?: string;
  differingFeatures?: string[];
  differingSpecFields?: string[];
  mayBeExpected?: boolean;
  usesTemplates?: boolean;
  templateSources?: string[];
  templateResourceRefs?: TemplateResourceRefComparison[];
  helmReleasesOnlyInFirst?: number;
  helmReleasesOnlyInSecond?: number;
  resourcesOnlyInFirst?: number;
  resourcesOnlyInSecond?: number;
}

export interface HelmReleaseSide {
  chartName?: string;
  chartVersion?: string;
  appVersion?: string;
  repoURL?: string;
  profile?: string;
  status?: string;
  failureMessage?: string;
  conflictMessage?: string;
}

export interface HelmReleaseComparison {
  releaseName: string;
  namespace?: string;
  difference: "OnlyInFirst" | "OnlyInSecond" | "Differs" | "Identical";
  differences?: string[];
  first?: HelmReleaseSide;
  second?: HelmReleaseSide;
  mayBeExpected?: boolean;
  note?: string;
}

export interface Resource {
  group?: string;
  kind: string;
  namespace?: string;
  name: string;
  profile?: string;
  version?: string;
}

export interface ResourceDifference {
  group?: string;
  kind: string;
  namespace?: string;
  name: string;
  firstVersion?: string;
  secondVersion?: string;
  firstProfile?: string;
  secondProfile?: string;
  differences: string[];
}

export interface ResourceComparison {
  onlyInFirst: Resource[];
  onlyInSecond: Resource[];
  different: ResourceDifference[];
  identical?: Resource[];
  identicalCount: number;
  identicalFromTemplates?: number;
}

export interface ReferencedObjectComparison {
  // ClusterProfile/<name> or Profile/<namespace>/<name>
  profile: string;
  feature: string;
  source: string;
  kind: string;
  first?: ObjectName;
  second?: ObjectName;
  result: ObjectResult;
  note?: string;
  contentDiff?: string;
  differingKeys?: string[];
  diffTruncated?: boolean;
  template?: boolean;
}

export interface CompareResponse {
  summary: CompareSummary;
  cluster: { facts: ClusterFact[] };
  profiles: ProfileComparison[];
  helmReleases: HelmReleaseComparison[];
  kubernetesResources: ResourceComparison;
  referencedObjects: ReferencedObjectComparison[];
  nextSteps?: string[];
  notCompared: string[];
  warnings?: string[];
}
