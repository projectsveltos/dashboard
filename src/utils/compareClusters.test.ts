import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";

import {
  comparePath,
  compareQueryParams,
  factValue,
  groupReferencedObjects,
  isSameCluster,
  parseCompareCluster,
  parseDiff,
  profileKey,
  reasonForDashboard,
  referencedObjectNote,
  resourceRows,
} from "@/utils/compareClusters";
import {
  ProfileComparison,
  ReferencedObjectComparison,
  ResourceComparison,
} from "@/types/compare.types";

const sveltos = (name: string, namespace = "fleet") => ({
  type: "SveltosCluster" as const,
  namespace,
  name,
});
const capi = (name: string, namespace = "fleet") => ({
  type: "ClusterAPI" as const,
  namespace,
  name,
});

describe("comparePath", () => {
  it("puts the type, the namespace and the name of both clusters in the path", () => {
    expect(comparePath(sveltos("prod-a"), capi("prod-b", "other"))).toBe(
      "/sveltos/compare/SveltosCluster/fleet/prod-a/ClusterAPI/other/prod-b",
    );
  });

  it("escapes what is not safe in a path", () => {
    expect(comparePath(sveltos("a/b"), sveltos("c d"))).toContain("a%2Fb");
    expect(comparePath(sveltos("a/b"), sveltos("c d"))).toContain("c%20d");
  });
});

describe("compareQueryParams", () => {
  it("names the clusters as the backend expects", () => {
    expect(
      compareQueryParams(sveltos("prod-a"), capi("prod-b", "other"), true),
    ).toEqual({
      firstNamespace: "fleet",
      firstName: "prod-a",
      firstType: "sveltos",
      secondNamespace: "other",
      secondName: "prod-b",
      secondType: "capi",
      includeIdentical: true,
    });
  });
});

describe("parseCompareCluster", () => {
  it("returns the cluster given by the parts of the URL", () => {
    expect(parseCompareCluster("ClusterAPI", "fleet", "prod-a")).toEqual(
      capi("prod-a"),
    );
  });

  it("returns nothing when a part is missing or the type is unknown", () => {
    expect(parseCompareCluster(undefined, "fleet", "prod-a")).toBeUndefined();
    expect(parseCompareCluster("SveltosCluster", "", "prod-a")).toBeUndefined();
    expect(parseCompareCluster("SveltosCluster", "fleet")).toBeUndefined();
    expect(parseCompareCluster("Unknown", "fleet", "prod-a")).toBeUndefined();
  });
});

describe("isSameCluster", () => {
  it("is true only when the type, the namespace and the name are the same", () => {
    expect(isSameCluster(sveltos("a"), sveltos("a"))).toBe(true);
    expect(isSameCluster(sveltos("a"), capi("a"))).toBe(false);
    expect(isSameCluster(sveltos("a"), sveltos("a", "other"))).toBe(false);
    expect(isSameCluster(sveltos("a"), sveltos("b"))).toBe(false);
  });
});

describe("referenced objects of a profile", () => {
  const profile = (
    kind: string,
    name: string,
    namespace?: string,
  ): ProfileComparison =>
    ({
      profileKind: kind,
      name,
      namespace,
    }) as ProfileComparison;

  it("names a ClusterProfile and a Profile the way the tool does", () => {
    expect(profileKey(profile("ClusterProfile", "ingress"))).toBe(
      "ClusterProfile/ingress",
    );
    expect(profileKey(profile("Profile", "team-quota", "team-a"))).toBe(
      "Profile/team-a/team-quota",
    );
  });

  it("groups the objects by the profile referencing them", () => {
    const objects = [
      { profile: "ClusterProfile/a", kind: "ConfigMap" },
      { profile: "Profile/ns/b", kind: "Secret" },
      { profile: "ClusterProfile/a", kind: "Secret" },
    ] as ReferencedObjectComparison[];

    const grouped = groupReferencedObjects(objects);
    expect(grouped.get("ClusterProfile/a")?.map((o) => o.kind)).toEqual([
      "ConfigMap",
      "Secret",
    ]);
    expect(grouped.get("Profile/ns/b")).toHaveLength(1);
    expect(grouped.get("ClusterProfile/none")).toBeUndefined();
  });
});

describe("parseDiff", () => {
  it("says what each line of a unified diff is and leaves out the names of the files", () => {
    const diff = [
      "--- first",
      "+++ second",
      "@@ -1,3 +1,3 @@",
      " data:",
      "-  log-level: info",
      "+  log-level: debug",
    ].join("\n");

    expect(parseDiff(diff)).toEqual([
      { kind: "hunk", text: "@@ -1,3 +1,3 @@" },
      { kind: "context", text: " data:" },
      { kind: "removed", text: "-  log-level: info" },
      { kind: "added", text: "+  log-level: debug" },
    ]);
  });
});

describe("resourceRows", () => {
  const resources: ResourceComparison = {
    onlyInFirst: [
      {
        kind: "Deployment",
        name: "exporter",
        namespace: "gpu",
        profile: "gpu",
      },
    ],
    onlyInSecond: [{ kind: "ClusterRole", name: "viewer", profile: "rbac" }],
    different: [
      {
        kind: "ConfigMap",
        name: "alert-rules",
        namespace: "monitoring",
        firstProfile: "monitoring-stack",
        secondProfile: "platform-baseline",
        differences: ["profile"],
      },
    ],
    identical: [
      { kind: "Service", name: "web", namespace: "ingress", profile: "p" },
    ],
    identicalCount: 1,
  };

  it("lists what is on one cluster and what differs, and leaves the identical out", () => {
    const rows = resourceRows(resources, false);
    expect(rows.map((r) => [r.state, r.kind])).toEqual([
      ["onlyInFirst", "Deployment"],
      ["onlyInSecond", "ClusterRole"],
      ["different", "ConfigMap"],
    ]);
    expect(rows[0].firstProfile).toBe("gpu");
    expect(rows[1].secondProfile).toBe("rbac");
    expect(rows[2].differences).toEqual(["profile"]);
  });

  it("lists the identical resources when asked, with the same profile on both clusters", () => {
    const rows = resourceRows(resources, true);
    expect(rows).toHaveLength(4);
    expect(rows[3].state).toBe("identical");
    expect(rows[3].firstProfile).toBe("p");
    expect(rows[3].secondProfile).toBe("p");
  });

  it("copes with lists the tool did not send", () => {
    expect(
      resourceRows({ identicalCount: 0 } as ResourceComparison, true),
    ).toEqual([]);
  });
});

describe("factValue", () => {
  const facts = [
    {
      field: "kubernetesVersion",
      first: "v1.31",
      second: "v1.30",
      different: true,
    },
  ];

  it("returns the value for the first or the second cluster", () => {
    expect(factValue(facts, "kubernetesVersion", "first")).toBe("v1.31");
    expect(factValue(facts, "kubernetesVersion", "second")).toBe("v1.30");
  });

  it("returns nothing for a fact that is not there", () => {
    expect(factValue(facts, "deploymentMode", "first")).toBeUndefined();
  });
});

describe("reasonForDashboard", () => {
  it("drops the hint for an AI client at the end of the reason", () => {
    expect(
      reasonForDashboard(
        "The resources referenced in the policyRefs of the profile, used for the two clusters, are different: see referencedObjects.",
      ),
    ).toBe(
      "The resources referenced in the policyRefs of the profile, used for the two clusters, are different.",
    );
  });

  it("leaves any other reason as it is", () => {
    expect(reasonForDashboard("Helm feature failed: timed out")).toBe(
      "Helm feature failed: timed out",
    );
  });
});

describe("referencedObjectNote", () => {
  // t returns the key and the values, so the spec shows what the note is made of
  const t = ((key: string, values: Record<string, string>) =>
    `${key} ${values.kind} ${values.name} ${values.cluster}`) as unknown as TFunction;

  const object = (
    result: ReferencedObjectComparison["result"],
  ): ReferencedObjectComparison => ({
    profile: "ClusterProfile/a",
    feature: "Resources",
    source: "PolicyRef",
    kind: "ConfigMap",
    first: { namespace: "platform", name: "maybe-eu" },
    second: { namespace: "platform", name: "maybe-us" },
    result,
  });

  it("names the object used only for the first cluster", () => {
    expect(
      referencedObjectNote(object("OnlyInFirst"), "prod-a", "prod-b", t),
    ).toBe("compare.object_used_only_for ConfigMap platform/maybe-eu prod-a");
  });

  it("names the object used only for the second cluster", () => {
    expect(
      referencedObjectNote(object("OnlyInSecond"), "prod-a", "prod-b", t),
    ).toBe("compare.object_used_only_for ConfigMap platform/maybe-us prod-b");
  });

  it("gives no note for any other result", () => {
    expect(
      referencedObjectNote(object("ContentDiffers"), "prod-a", "prod-b", t),
    ).toBe("");
  });
});
