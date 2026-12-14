import { TFunction } from "i18next";

const delayedPattern = /^Delayed: Waiting for Time Window: (\S+) \((\S+)\)$/;
const awaitingApprovalPattern = /^Paused: Awaiting Manual Approval \((\S+)\)$/;
const isoTimePattern = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g;

const progressPattern =
  /^(Clusters are being provisioned|Successfully provisioned)/;

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US");
}

// The controller describes the stage it is on in a single string, with times in UTC. Says the same with local times
// and, when the promotion waits to move from one stage to the next, names both stages.
export function describeStageStatus(
  t: TFunction,
  description: string,
  fromStage?: string,
  toStage?: string,
): string {
  const stages = fromStage && toStage ? { from: fromStage, to: toStage } : {};
  const suffix = fromStage && toStage ? "" : "_no_stages";

  const delayed = delayedPattern.exec(description);
  if (delayed) {
    return t(`common.stage_status_delayed${suffix}`, {
      ...stages,
      until: formatTime(delayed[1]),
      since: formatTime(delayed[2]),
    });
  }

  const awaitingApproval = awaitingApprovalPattern.exec(description);
  if (awaitingApproval) {
    return t(`common.stage_status_awaiting_approval${suffix}`, {
      ...stages,
      since: formatTime(awaitingApproval[1]),
    });
  }

  return description.replace(isoTimePattern, formatTime);
}

// The controller keeps the progress text of a stage ("Clusters are being provisioned", "Successfully provisioned")
// until it reports why the promotion does not move on. Next to "the next stage has not started yet" it is out of date,
// so it is better not to show it until the controller says what it waits for.
export function isStageProgressText(description: string): boolean {
  return progressPattern.test(description);
}
