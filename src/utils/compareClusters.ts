import type { TFunction } from "i18next";

import { ClusterType } from "@/types/cluster.types";
import { clusterAPIValue, sveltosClusterValue } from "@/types/cluster.consts";
import { getClusterInfoType } from "@/utils/GetClusterInfoType";
import {
  ClusterFact,
  CompareSummary,
  ObjectName,
  ProfileComparison,
  ReferencedObjectComparison,
  ResourceComparison,
} from "@/types/compare.types";

// A cluster taking part in a comparison.
export interface CompareCluster {
  type: ClusterType;
  namespace: string;
  name: string;
}

// The pages of the dashboard name the cluster type as "SveltosCluster" or "ClusterAPI"; the backend
// takes "sveltos" or "capi".
export const comparePath = (first: CompareCluster, second: CompareCluster) =>
  "/sveltos/compare/" +
  [first, second]
    .map(
      (c) =>
        `${encodeURIComponent(c.type)}/${encodeURIComponent(c.namespace)}/${encodeURIComponent(c.name)}`,
    )
    .join("/");

export const compareQueryParams = (
  first: CompareCluster,
  second: CompareCluster,
  includeIdentical: boolean,
) => ({
  firstNamespace: first.namespace,
  firstName: first.name,
  firstType: getClusterInfoType(first.type),
  secondNamespace: second.namespace,
  secondName: second.name,
  secondType: getClusterInfoType(second.type),
  includeIdentical,
});

// parseCompareCluster returns the cluster given by the three parts of the URL, or undefined if a part is
// missing or the type is unknown.
export function parseCompareCluster(
  type?: string,
  namespace?: string,
  name?: string,
): CompareCluster | undefined {
  if (!namespace || !name) {
    return undefined;
  }
  if (type !== sveltosClusterValue && type !== clusterAPIValue) {
    return undefined;
  }
  return { type, namespace, name };
}

export const isSameCluster = (a: CompareCluster, b: CompareCluster) =>
  a.type === b.type && a.namespace === b.namespace && a.name === b.name;

// profileKey is how the tool names a profile in the list of referenced objects:
// ClusterProfile/<name> or Profile/<namespace>/<name>.
export function profileKey(profile: ProfileComparison): string {
  return profile.profileKind === "Profile"
    ? `Profile/${profile.namespace}/${profile.name}`
    : `${profile.profileKind}/${profile.name}`;
}

// groupReferencedObjects returns the referenced objects of each profile, by profileKey.
export function groupReferencedObjects(
  objects: ReferencedObjectComparison[],
): Map<string, ReferencedObjectComparison[]> {
  const grouped = new Map<string, ReferencedObjectComparison[]>();
  for (const object of objects) {
    const list = grouped.get(object.profile) ?? [];
    list.push(object);
    grouped.set(object.profile, list);
  }
  return grouped;
}

export type DiffLineKind = "added" | "removed" | "hunk" | "context";

export interface DiffLine {
  kind: DiffLineKind;
  text: string;
}

// parseDiff splits a unified diff in lines and says what each one is, so the page can colour them. The
// two lines with the names of the files at the top of the diff are left out.
export function parseDiff(diff: string): DiffLine[] {
  return diff
    .split("\n")
    .filter((line) => !line.startsWith("--- ") && !line.startsWith("+++ "))
    .map((text): DiffLine => {
      if (text.startsWith("@@")) {
        return { kind: "hunk", text };
      }
      if (text.startsWith("+")) {
        return { kind: "added", text };
      }
      if (text.startsWith("-")) {
        return { kind: "removed", text };
      }
      return { kind: "context", text };
    });
}

// A profile is a difference unless the tool says it is the same on both clusters.
export const isDifferentProfile = (profile: ProfileComparison) =>
  profile.difference !== "Identical";

export type ResourceRowState =
  "onlyInFirst" | "onlyInSecond" | "different" | "identical";

// ResourceRow is one line of the table of Kubernetes resources: a resource, where it is deployed and
// by which profile.
export interface ResourceRow {
  state: ResourceRowState;
  group?: string;
  kind: string;
  namespace?: string;
  name: string;
  firstProfile?: string;
  secondProfile?: string;
  firstVersion?: string;
  secondVersion?: string;
  // What differs for a resource deployed on both clusters: version or profile
  differences: string[];
}

// resourceRows flattens the comparison of the Kubernetes resources into the lines of one table: what is
// on one cluster only, what differs, and (when asked) what is the same.
export function resourceRows(
  resources: ResourceComparison,
  showIdentical: boolean,
): ResourceRow[] {
  const rows: ResourceRow[] = [];
  for (const r of resources.onlyInFirst ?? []) {
    rows.push({
      state: "onlyInFirst",
      group: r.group,
      kind: r.kind,
      namespace: r.namespace,
      name: r.name,
      firstProfile: r.profile,
      firstVersion: r.version,
      differences: [],
    });
  }
  for (const r of resources.onlyInSecond ?? []) {
    rows.push({
      state: "onlyInSecond",
      group: r.group,
      kind: r.kind,
      namespace: r.namespace,
      name: r.name,
      secondProfile: r.profile,
      secondVersion: r.version,
      differences: [],
    });
  }
  for (const r of resources.different ?? []) {
    rows.push({
      state: "different",
      group: r.group,
      kind: r.kind,
      namespace: r.namespace,
      name: r.name,
      firstProfile: r.firstProfile,
      secondProfile: r.secondProfile,
      firstVersion: r.firstVersion,
      secondVersion: r.secondVersion,
      differences: r.differences ?? [],
    });
  }
  if (showIdentical) {
    for (const r of resources.identical ?? []) {
      rows.push({
        state: "identical",
        group: r.group,
        kind: r.kind,
        namespace: r.namespace,
        name: r.name,
        firstProfile: r.profile,
        secondProfile: r.profile,
        firstVersion: r.version,
        secondVersion: r.version,
        differences: [],
      });
    }
  }
  return rows;
}

// The tool names the fact about a label "label <key>".
export const LABEL_FACT_PREFIX = "label ";

export const isLabelFact = (field: string) =>
  field.startsWith(LABEL_FACT_PREFIX);

export const labelFactKey = (field: string) =>
  field.slice(LABEL_FACT_PREFIX.length);

// The tool writes this where a cluster has no value for a fact, a label for instance.
export const NOT_SET_VALUE = "(not set)";

// factValue returns what the tool reports for a fact about the first or the second cluster, or
// undefined when the fact is not in the answer.
export function factValue(
  facts: ClusterFact[],
  field: string,
  cluster: "first" | "second",
): string | undefined {
  const fact = facts.find((f) => f.field === field);
  return fact ? fact[cluster] : undefined;
}

// SummaryCounts are the numbers of the line at the top of the comparison.
export interface SummaryCounts {
  differences: number;
  templated: number;
  notComparable: number;
}

export const summaryCounts = (summary: CompareSummary): SummaryCounts => ({
  differences: summary.totalDifferences,
  templated: summary.templatedProfiles,
  notComparable: summary.notComparableProfiles,
});

// The reason the tool gives for a profile whose referenced objects differ ends with a hint for an AI
// client: "see referencedObjects". The page lists those objects under the reason, so the hint is dropped.
const REFERENCED_OBJECTS_HINT = /: see referencedObjects\.?$/;

export const reasonForDashboard = (reason: string): string =>
  REFERENCED_OBJECTS_HINT.test(reason)
    ? reason.replace(REFERENCED_OBJECTS_HINT, ".")
    : reason;

const objectName = (object: ObjectName) =>
  object.namespace ? `${object.namespace}/${object.name}` : object.name;

// referencedObjectNote says which object a profile uses, for an object the tool gave no note for (one
// that only one of the two clusters uses). It says "used for", never "on": the object is on the
// management cluster, it is not deployed to the managed cluster.
export function referencedObjectNote(
  object: ReferencedObjectComparison,
  firstName: string,
  secondName: string,
  t: TFunction,
): string {
  if (object.result === "OnlyInFirst" && object.first) {
    return t("compare.object_used_only_for", {
      kind: object.kind,
      name: objectName(object.first),
      cluster: firstName,
    });
  }
  if (object.result === "OnlyInSecond" && object.second) {
    return t("compare.object_used_only_for", {
      kind: object.kind,
      name: objectName(object.second),
      cluster: secondName,
    });
  }
  return "";
}
