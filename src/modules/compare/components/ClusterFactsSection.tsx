import { useTranslation } from "react-i18next";

import { ClusterFact } from "@/types/compare.types";
import {
  isLabelFact,
  labelFactKey,
  NOT_SET_VALUE,
} from "@/utils/compareClusters";
import {
  compareCellClass,
  compareHeadClass,
  compareRowClass,
  compareTableClass,
  SectionCard,
} from "@/modules/compare/components/SectionCard";
import { IdenticalToggle } from "@/modules/compare/components/IdenticalToggle";

type ClusterFactsSectionProps = {
  facts: ClusterFact[];
  firstName: string;
  secondName: string;
  showIdentical: boolean;
  onToggleIdentical: () => void;
};

const FACT_NAMES: Record<string, string> = {
  clusterType: "compare.fact_cluster_type",
  kubernetesVersion: "compare.fact_kubernetes_version",
  deploymentMode: "compare.fact_deployment_mode",
  ready: "compare.fact_ready",
  paused: "compare.fact_paused",
};

export const ClusterFactsSection = ({
  facts,
  firstName,
  secondName,
  showIdentical,
  onToggleIdentical,
}: ClusterFactsSectionProps) => {
  const { t } = useTranslation();
  const shown = facts.filter((fact) => showIdentical || fact.different);
  const identicalCount = facts.filter((fact) => !fact.different).length;

  const factName = (field: string) => {
    if (isLabelFact(field)) {
      return t("compare.fact_label", { key: labelFactKey(field) });
    }
    return FACT_NAMES[field] ? t(FACT_NAMES[field]) : field;
  };

  const value = (text: string) =>
    text === NOT_SET_VALUE ? (
      <span className="text-muted-foreground">{t("compare.not_set")}</span>
    ) : (
      text
    );

  return (
    <SectionCard
      id="cluster"
      number={1}
      title={t("compare.section_cluster")}
      description={t("compare.section_cluster_description")}
      footer={
        identicalCount > 0 ? (
          <IdenticalToggle
            count={identicalCount}
            what={t("compare.what_facts")}
            show={showIdentical}
            onToggle={onToggleIdentical}
          />
        ) : undefined
      }
    >
      {shown.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted-foreground">
          {t("compare.nothing_differs")}
        </p>
      ) : (
        <table className={compareTableClass}>
          <thead>
            <tr>
              <th className={`${compareHeadClass} w-1/4`}>
                {t("compare.field")}
              </th>
              <th className={compareHeadClass}>{firstName}</th>
              <th className={compareHeadClass}>{secondName}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((fact) => (
              <tr className={compareRowClass} key={fact.field}>
                <th scope="row" className={`${compareCellClass} text-left`}>
                  {factName(fact.field)}
                </th>
                <td className={compareCellClass}>{value(fact.first)}</td>
                <td className={compareCellClass}>{value(fact.second)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SectionCard>
  );
};
