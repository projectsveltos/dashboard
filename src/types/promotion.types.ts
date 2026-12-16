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
  // The promotion is done with this stage and waits only for somebody to approve its manual trigger. Set by ui-backend
  // from what the controller reports: it is the only moment the stage can be approved.
  awaitingApproval?: boolean;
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

// The body of the request which approves the manual trigger of a stage
export interface ApprovePromotionRequest {
  name: string;
  stage: string;
}

export interface PromotionDetails extends PromotionSummary {
  // The caller may approve the stage which waits for it. Always false when no stage waits for an approval.
  canApprove?: boolean;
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
