export enum AddonTableTypes {
  TIME = "lastAppliedTime",
  PROFILE = "profileName/profileNames",
  NAME = "releaseName/name",
  NAMESPACE = "namespace",
  VERSION = "version",
  GROUP = "group/version",
  KIND = "kind",
  STATUS = "status",
  HELM_UPDATE = "latestVersion/latestPatchVersion",
  ACTION = "action",
  ICON = "icon",
  FAILURE_MESSAGE = "failureMessage",
  DRIFT = "driftHistory",
  HEALTH = "healthStatus",
  PENDING = "pending",
}
export interface AddonColumn {
  label: string;
  className: string;
  isCheckbox?: boolean;
  isSrOnly?: boolean;
  keys: string;
  colSpan?: number;
}
