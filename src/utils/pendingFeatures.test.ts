import { describe, expect, it } from "vitest";

import {
  AddonTableData,
  AddonTypes,
  TableAddonTypes,
} from "@/types/addon.types";
import { PendingFeature } from "@/types/pending.types";
import {
  addPendingToAddonsData,
  countProfilesByFeature,
  findHelmPendingItem,
  findProfilePendingFeature,
  getPendingFeaturesForTab,
  getPendingTabCounts,
  getProfileReference,
  pendingChangeKey,
  pendingReasonKey,
} from "@/utils/pendingFeatures";

const helmFeature: PendingFeature = {
  profileName: "platform",
  profileType: "ClusterProfile",
  featureID: "Helm",
  reason: "ConfigurationChanged",
  items: [
    {
      kind: "HelmChart",
      namespace: "cert-manager",
      name: "cert-manager",
      change: "Changed",
      detail: "version v1.14.2 -> v1.15.0",
    },
    {
      kind: "HelmChart",
      namespace: "kyverno",
      name: "kyverno",
      change: "Added",
    },
  ],
  itemsTruncated: false,
};

// What changed is not known: no items
const resourcesFeature: PendingFeature = {
  profileName: "platform",
  profileType: "ClusterProfile",
  featureID: "Resources",
  reason: "ConfigurationChanged",
  message: "What changed is not known until it is deployed again.",
  items: [],
  itemsTruncated: false,
};

const kustomizeFeature: PendingFeature = {
  profileName: "overlays",
  profileType: "Profile",
  featureID: "Kustomize",
  reason: "ConfigurationChanged",
  items: [
    { kind: "ConfigMap", namespace: "default", name: "a", change: "Changed" },
    { kind: "Secret", namespace: "default", name: "b", change: "Added" },
  ],
  itemsTruncated: false,
};

const features = [helmFeature, resourcesFeature];

describe("getProfileReference", () => {
  it("names the profile the way the Helm charts table does", () => {
    expect(getProfileReference(helmFeature)).toBe("ClusterProfile/platform");
    expect(getProfileReference(kustomizeFeature)).toBe("Profile/overlays");
  });
});

describe("getPendingFeaturesForTab", () => {
  it("gives Helm to the Helm tab, and Resources and Kustomize to the Resources tab", () => {
    const all = [helmFeature, resourcesFeature, kustomizeFeature];
    expect(getPendingFeaturesForTab(all, AddonTypes.HELM)).toEqual([
      helmFeature,
    ]);
    expect(getPendingFeaturesForTab(all, AddonTypes.RESOURCE)).toEqual([
      resourcesFeature,
      kustomizeFeature,
    ]);
  });

  it("gives nothing to the Profiles tab: it has the features themselves", () => {
    expect(getPendingFeaturesForTab(features, AddonTypes.PROFILE)).toEqual([]);
  });
});

describe("findHelmPendingItem", () => {
  it("finds the change of a release deployed by the profile", () => {
    const item = findHelmPendingItem(
      features,
      "ClusterProfile/platform",
      "cert-manager",
      "cert-manager",
    );
    expect(item?.change).toBe("Changed");
    expect(item?.detail).toBe("version v1.14.2 -> v1.15.0");
  });

  it("does not match the bare name of the profile: rows carry kind/name", () => {
    expect(
      findHelmPendingItem(features, "platform", "cert-manager", "cert-manager"),
    ).toBeUndefined();
  });

  it("does not find a release of another profile, or one with nothing pending", () => {
    expect(
      findHelmPendingItem(
        features,
        "Profile/platform",
        "cert-manager",
        "cert-manager",
      ),
    ).toBeUndefined();
    expect(
      findHelmPendingItem(
        features,
        "ClusterProfile/platform",
        "ingress-nginx",
        "ingress-nginx",
      ),
    ).toBeUndefined();
  });

  it("does not read the items of a feature which is not Helm", () => {
    const resources: PendingFeature = {
      ...resourcesFeature,
      items: [
        {
          kind: "ConfigMap",
          namespace: "cert-manager",
          name: "cert-manager",
          change: "Changed",
        },
      ],
    };
    expect(
      findHelmPendingItem(
        [resources],
        "ClusterProfile/platform",
        "cert-manager",
        "cert-manager",
      ),
    ).toBeUndefined();
  });
});

describe("findProfilePendingFeature", () => {
  it("matches the kind and the name of the profile, and the feature", () => {
    expect(
      findProfilePendingFeature(
        features,
        "ClusterProfile",
        "platform",
        "Resources",
      ),
    ).toBe(resourcesFeature);
    expect(
      findProfilePendingFeature(features, "Profile", "platform", "Resources"),
    ).toBeUndefined();
    expect(
      findProfilePendingFeature(
        features,
        "ClusterProfile",
        "platform",
        "Kustomize",
      ),
    ).toBeUndefined();
  });
});

describe("getPendingTabCounts and countProfilesByFeature", () => {
  it("counts the changes for the Helm and Resources tabs, and the features for the Profiles tab", () => {
    const counts = getPendingTabCounts([
      helmFeature,
      resourcesFeature,
      kustomizeFeature,
    ]);
    expect(counts[AddonTypes.HELM]).toBe(2);
    // one feature with no items counts as one, and one with two items as two
    expect(counts[AddonTypes.RESOURCE]).toBe(3);
    expect(counts[AddonTypes.PROFILE]).toBe(3);
  });

  it("counts a tab with nothing pending as 0", () => {
    const counts = getPendingTabCounts([helmFeature]);
    expect(counts[AddonTypes.RESOURCE]).toBe(0);
  });

  it("counts the profiles by feature", () => {
    expect(countProfilesByFeature(features)).toEqual({ Helm: 1, Resources: 1 });
  });
});

describe("pending keys", () => {
  it("build the translation keys", () => {
    expect(pendingReasonKey("NotDeployed")).toBe(
      "common.pending_reason_NotDeployed",
    );
    expect(pendingChangeKey("Added")).toBe("common.pending_change_Added");
  });
});

describe("addPendingToAddonsData", () => {
  const addonsData = {
    [AddonTypes.HELM]: {
      helmReleases: [
        {
          releaseName: "cert-manager",
          namespace: "cert-manager",
          profileName: "ClusterProfile/platform",
        },
        {
          releaseName: "ingress-nginx",
          namespace: "ingress-nginx",
          profileName: "ClusterProfile/platform",
        },
      ],
      totalHelmReleases: 2,
    },
    [AddonTypes.RESOURCE]: { resources: [], totalResources: 0 },
    [AddonTypes.PROFILE]: {
      profiles: [
        {
          featureID: "Helm",
          profileName: "platform",
          profileType: "ClusterProfile",
        },
        {
          featureID: "Resources",
          profileName: "platform",
          profileType: "ClusterProfile",
        },
        {
          featureID: "Kustomize",
          profileName: "platform",
          profileType: "ClusterProfile",
        },
      ],
    },
  } as Record<TableAddonTypes, AddonTableData>;

  it("returns the data as it is when nothing is pending", () => {
    expect(addPendingToAddonsData(addonsData, [])).toBe(addonsData);
  });

  it("marks the rows with something pending and asks for the Pending column", () => {
    const result = addPendingToAddonsData(addonsData, features);

    expect(result[AddonTypes.HELM].showPending).toBe(true);
    expect(result[AddonTypes.HELM].helmReleases?.[0].pendingItem?.change).toBe(
      "Changed",
    );
    expect(
      result[AddonTypes.HELM].helmReleases?.[1].pendingItem,
    ).toBeUndefined();
    // the pagination of the table is not touched
    expect(result[AddonTypes.HELM].totalHelmReleases).toBe(2);

    expect(result[AddonTypes.PROFILE].showPending).toBe(true);
    expect(result[AddonTypes.PROFILE].profiles?.[0].pendingFeature).toBe(
      helmFeature,
    );
    expect(result[AddonTypes.PROFILE].profiles?.[1].pendingFeature).toBe(
      resourcesFeature,
    );
    expect(
      result[AddonTypes.PROFILE].profiles?.[2].pendingFeature,
    ).toBeUndefined();

    // the Resources tab has no Pending column: its rows are what the ConfigMaps deploy
    expect(result[AddonTypes.RESOURCE]).toBe(addonsData[AddonTypes.RESOURCE]);
  });
});
