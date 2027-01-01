import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { HelmReleaseComparison, HelmReleaseSide } from "@/types/compare.types";
import {
  compareCellClass,
  compareHeadClass,
  compareRowClass,
  compareTableClass,
  SectionCard,
} from "@/modules/compare/components/SectionCard";
import { IdenticalToggle } from "@/modules/compare/components/IdenticalToggle";

type HelmSectionProps = {
  releases: HelmReleaseComparison[];
  firstName: string;
  secondName: string;
  showIdentical: boolean;
  onToggleIdentical: () => void;
};

const WARNING_CLASS =
  "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300";

export const HelmSection = ({
  releases,
  firstName,
  secondName,
  showIdentical,
  onToggleIdentical,
}: HelmSectionProps) => {
  const { t } = useTranslation();
  const shown = releases.filter(
    (release) => showIdentical || release.difference !== "Identical",
  );
  const identicalCount = releases.filter(
    (release) => release.difference === "Identical",
  ).length;

  const version = (side?: HelmReleaseSide) =>
    side ? (
      (side.chartVersion ?? "")
    ) : (
      <span className="text-muted-foreground">{t("compare.not_deployed")}</span>
    );

  // The profile deploying the release, under its name: once when the same profile deploys it on both
  // clusters, else once for each.
  const deployedBy = (release: HelmReleaseComparison) => {
    const first = release.first?.profile;
    const second = release.second?.profile;
    if (first && second && first === second) {
      return t("compare.deployed_by_both", { profile: first });
    }
    return [
      first &&
        t("compare.deployed_by_on", { profile: first, cluster: firstName }),
      second &&
        t("compare.deployed_by_on", { profile: second, cluster: secondName }),
    ]
      .filter(Boolean)
      .join(" · ");
  };

  const differenceLabels = (release: HelmReleaseComparison) => {
    switch (release.difference) {
      case "OnlyInFirst":
        return [t("compare.only_on", { cluster: firstName })];
      case "OnlyInSecond":
        return [t("compare.only_on", { cluster: secondName })];
      case "Identical":
        return [t("compare.profile_identical")];
      default:
        return (release.differences ?? []).map((difference) =>
          t(`compare.helm_difference_${difference}`, {
            defaultValue: difference,
          }),
        );
    }
  };

  return (
    <SectionCard
      id="helm"
      number={3}
      title={t("compare.section_helm")}
      description={t("compare.section_helm_description")}
      footer={
        identicalCount > 0 ? (
          <IdenticalToggle
            count={identicalCount}
            what={t("compare.what_helm")}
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
              <th className={`${compareHeadClass} w-[26%]`}>
                {t("compare.release")}
              </th>
              <th className={`${compareHeadClass} w-[14%]`}>{firstName}</th>
              <th className={`${compareHeadClass} w-[14%]`}>{secondName}</th>
              <th className={compareHeadClass}>{t("compare.difference")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((release) => (
              <tr
                className={compareRowClass}
                key={`${release.namespace}/${release.releaseName}`}
              >
                <th scope="row" className={`${compareCellClass} text-left`}>
                  {release.releaseName}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {t("compare.in_namespace", {
                      namespace: release.namespace,
                    })}
                  </span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {deployedBy(release)}
                  </span>
                </th>
                <td className={compareCellClass}>{version(release.first)}</td>
                <td className={compareCellClass}>{version(release.second)}</td>
                <td className={compareCellClass}>
                  <div className="flex flex-wrap gap-1">
                    {differenceLabels(release).map((label) => (
                      <Badge
                        key={label}
                        variant="outline"
                        className={
                          release.difference === "Identical"
                            ? "text-muted-foreground"
                            : WARNING_CLASS
                        }
                      >
                        {label}
                      </Badge>
                    ))}
                    {release.mayBeExpected && (
                      <Badge variant="outline" className={WARNING_CLASS}>
                        {t("compare.may_be_expected")}
                      </Badge>
                    )}
                  </div>
                  {release.difference === "Differs" &&
                    release.first?.appVersion !==
                      release.second?.appVersion && (
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {t("compare.app_version_differs", {
                          first: release.first?.appVersion,
                          second: release.second?.appVersion,
                        })}
                      </p>
                    )}
                  {release.note && (
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {release.note}
                    </p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SectionCard>
  );
};
