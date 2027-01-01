import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { ResourceComparison } from "@/types/compare.types";
import { ResourceRow, resourceRows } from "@/utils/compareClusters";
import {
  compareCellClass,
  compareHeadClass,
  compareRowClass,
  compareTableClass,
  SectionCard,
} from "@/modules/compare/components/SectionCard";
import { IdenticalToggle } from "@/modules/compare/components/IdenticalToggle";

type ResourcesSectionProps = {
  resources: ResourceComparison;
  firstName: string;
  secondName: string;
  showIdentical: boolean;
  onToggleIdentical: () => void;
};

const WARNING_CLASS =
  "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300";

export const ResourcesSection = ({
  resources,
  firstName,
  secondName,
  showIdentical,
  onToggleIdentical,
}: ResourcesSectionProps) => {
  const { t } = useTranslation();
  const rows = resourceRows(resources, showIdentical);

  const deployed = (isDeployed: boolean) =>
    isDeployed ? (
      <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
        <Check className="h-4 w-4" />
        {t("compare.deployed")}
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <X className="h-4 w-4" />
        {t("compare.not_deployed")}
      </span>
    );

  const deployedBy = (row: ResourceRow) => {
    if (row.state === "onlyInFirst" && row.firstProfile) {
      return t("compare.deployed_by_on", {
        profile: row.firstProfile,
        cluster: firstName,
      });
    }
    if (row.state === "onlyInSecond" && row.secondProfile) {
      return t("compare.deployed_by_on", {
        profile: row.secondProfile,
        cluster: secondName,
      });
    }
    if (row.firstProfile && row.firstProfile === row.secondProfile) {
      return t("compare.deployed_by_both", { profile: row.firstProfile });
    }
    return "";
  };

  const differenceCell = (row: ResourceRow) => {
    switch (row.state) {
      case "onlyInFirst":
        return (
          <Badge variant="outline">
            {t("compare.only_on", { cluster: firstName })}
          </Badge>
        );
      case "onlyInSecond":
        return (
          <Badge variant="outline">
            {t("compare.only_on", { cluster: secondName })}
          </Badge>
        );
      case "identical":
        return (
          <Badge variant="outline" className="text-muted-foreground">
            {t("compare.profile_identical")}
          </Badge>
        );
      default:
        return (
          <>
            {row.differences.includes("version") && (
              <Badge variant="outline" className={`mr-1 ${WARNING_CLASS}`}>
                {t("compare.different_api_version")}
              </Badge>
            )}
            {row.differences.includes("profile") && (
              <Badge variant="outline" className={WARNING_CLASS}>
                {t("compare.different_profile")}
              </Badge>
            )}
            {row.differences.includes("version") && (
              <p className="mt-1 text-[13px] text-muted-foreground">
                {t("compare.api_version_values", {
                  first: row.firstVersion,
                  second: row.secondVersion,
                })}
              </p>
            )}
            {row.differences.includes("profile") && (
              <p className="mt-1 text-[13px] text-muted-foreground">
                {t("compare.profile_values", {
                  first: row.firstProfile,
                  firstCluster: firstName,
                  second: row.secondProfile,
                  secondCluster: secondName,
                })}
              </p>
            )}
          </>
        );
    }
  };

  return (
    <SectionCard
      id="resources"
      number={4}
      title={t("compare.section_resources")}
      description={t("compare.section_resources_description")}
      footer={
        resources.identicalCount > 0 ? (
          <IdenticalToggle
            count={resources.identicalCount}
            what={t("compare.what_resources")}
            show={showIdentical}
            onToggle={onToggleIdentical}
          />
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted-foreground">
          {t("compare.nothing_differs")}
        </p>
      ) : (
        <table className={compareTableClass}>
          <thead>
            <tr>
              <th className={`${compareHeadClass} w-[34%]`}>
                {t("compare.resource")}
              </th>
              <th className={`${compareHeadClass} w-[14%]`}>{firstName}</th>
              <th className={`${compareHeadClass} w-[14%]`}>{secondName}</th>
              <th className={compareHeadClass}>{t("compare.difference")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                className={compareRowClass}
                key={`${row.state}/${row.group}/${row.kind}/${row.namespace}/${row.name}`}
              >
                <th scope="row" className={`${compareCellClass} text-left`}>
                  {row.kind} {row.namespace ? `${row.namespace}/` : ""}
                  {row.name}
                  {row.group && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t("compare.api_group", { group: row.group })}
                    </span>
                  )}
                  {deployedBy(row) && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {deployedBy(row)}
                    </span>
                  )}
                </th>
                <td className={compareCellClass}>
                  {deployed(row.state !== "onlyInSecond")}
                </td>
                <td className={compareCellClass}>
                  {deployed(row.state !== "onlyInFirst")}
                </td>
                <td className={compareCellClass}>{differenceCell(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SectionCard>
  );
};
