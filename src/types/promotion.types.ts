// What ui-backend returns for /promotions and /promotion

export type PromotionTrigger = "manual" | "auto" | "";

export interface StageClusterCounts {
  matching: number;
  provisioned: number;
  provisioning: number;
  pending: number;
  failed: number;
}

export interface PromotionStage {
  name: string;
  // How the pipeline moves past this stage. Empty for the last stage.
  trigger: PromotionTrigger;
  // Clusters of the stage allowed to fail, already resolved when set as a percentage
  maxFailedClusters: number;
  waitForPausedClusters: boolean;
  // The ClusterProfile deployed for the stage. It exists once the pipeline reaches the stage.
  clusterProfileName: string;
  // Absent until the controller has looked at the stage
  clusterCounts?: StageClusterCounts;
  // Failed clusters Sveltos stopped retrying: they need somebody to fix them. The other failed clusters are retried.
  failedNonRetriable?: number;
  currentStatusDescription?: string;
  failureMessage?: string;
  lastSuccessfulAppliedTime?: string;
  // Set by the dashboard: this is the stage the promotion is processing (PromotionSummary.currentStageName)
  isCurrent?: boolean;
}

// How much a promotion deploys. The same for every stage. What exactly is in PromotionDetails.profileSpec.
export interface DeployedCounts {
  helmCharts: number;
  // ConfigMaps, Secrets and sources whose content is deployed
  policyRefs: number;
  kustomizationRefs: number;
}

export interface PromotionSummary {
  name: string;
  deployed: DeployedCounts;
  currentStageName?: string;
  lastPromotionTime?: string;
  stages: PromotionStage[];
}

export interface PromotionsListResponse {
  totalPromotions: number;
  promotions: PromotionSummary[];
}

export interface PromotionStageDetails extends PromotionStage {
  clusterSelector: {
    matchLabels?: Record<string, string>;
    matchExpressions?: {
      key: string;
      operator: string;
      values?: string[];
    }[];
  };
  triggerSpec?: {
    manual?: { delay?: string; approved?: boolean; automaticReset?: boolean };
    auto?: { delay?: string };
  };
}

export interface PromotionDetails extends PromotionSummary {
  // Same shape as the spec of a profile, without the cluster selector
  profileSpec: {
    tier?: number;
    syncMode?: string;
    stopMatchingBehavior?: string;
    reloader?: boolean;
    // A number, or a percentage as a string
    maxUpdate?: string | number;
    validateHealths?: {
      name: string;
      featureID: string;
      group?: string;
      version?: string;
      kind?: string;
      namespace?: string;
      script?: string;
    }[];
    policyRefs?: {
      namespace: string;
      name: string;
      kind: string;
      deploymentType: string;
    }[];
    kustomizationRefs?: {
      namespace?: string;
      name: string;
      kind: string;
      path?: string;
    }[];
    helmCharts?: {
      repositoryURL: string;
      repositoryName: string;
      chartName: string;
      chartVersion: string;
      releaseName: string;
      releaseNamespace: string;
      values?: string;
      helmChartAction: string;
    }[];
  };
  stages: PromotionStageDetails[];
}
