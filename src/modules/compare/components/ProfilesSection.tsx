import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import {
  ProfileComparison,
  ReferencedObjectComparison,
} from "@/types/compare.types";
import {
  groupReferencedObjects,
  profileKey,
  reasonForDashboard,
  referencedObjectNote,
} from "@/utils/compareClusters";
import {
  compareCellClass,
  compareHeadClass,
  compareRowClass,
  compareTableClass,
  SectionCard,
} from "@/modules/compare/components/SectionCard";
import { IdenticalToggle } from "@/modules/compare/components/IdenticalToggle";
import { StatusBadge } from "@/modules/compare/components/StatusBadge";
import { ReferencedObject } from "@/modules/compare/components/ReferencedObject";

type ProfilesSectionProps = {
  profiles: ProfileComparison[];
  referencedObjects: ReferencedObjectComparison[];
  firstName: string;
  secondName: string;
  showIdentical: boolean;
  onToggleIdentical: () => void;
};

const NEUTRAL_CLASS = "text-muted-foreground";
const WARNING_CLASS =
  "border-amber-500/40 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
const INFO_CLASS =
  "border-violet-500/40 bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300";

const DIFFERENCE_CLASSES: Record<string, string> = {
  SameInputs: INFO_CLASS,
  NotComparable: NEUTRAL_CLASS,
  Identical: NEUTRAL_CLASS,
};

export const ProfilesSection = ({
  profiles,
  referencedObjects,
  firstName,
  secondName,
  showIdentical,
  onToggleIdentical,
}: ProfilesSectionProps) => {
  const { t } = useTranslation();
  const shown = profiles.filter(
    (profile) => showIdentical || profile.difference !== "Identical",
  );
  const identicalCount = profiles.filter(
    (profile) => profile.difference === "Identical",
  ).length;
  const objectsByProfile = groupReferencedObjects(referencedObjects);

  const differenceLabel = (profile: ProfileComparison) => {
    switch (profile.difference) {
      case "OnlyInFirst":
        return t("compare.profile_only_on", { cluster: firstName });
      case "OnlyInSecond":
        return t("compare.profile_only_on", { cluster: secondName });
      case "FeaturesDiffer":
        return t("compare.profile_features_differ", {
          features: (profile.differingFeatures ?? []).join(", "),
        });
      case "StatusDiffers":
        return t("compare.profile_status_differs");
      case "SpecDiffers":
        return t("compare.profile_spec_differs");
      case "SameInputs":
        return t("compare.profile_same_inputs");
      case "NotComparable":
        return t("compare.profile_not_compared");
      default:
        return t("compare.profile_identical");
    }
  };

  return (
    <SectionCard
      id="profiles"
      number={2}
      title={t("compare.section_profiles")}
      description={t("compare.section_profiles_description")}
      footer={
        identicalCount > 0 ? (
          <IdenticalToggle
            count={identicalCount}
            what={t("compare.what_profiles")}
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
              <th className={`${compareHeadClass} w-[16%]`}>
                {t("common.profile")}
              </th>
              <th className={`${compareHeadClass} w-[15%]`}>{firstName}</th>
              <th className={`${compareHeadClass} w-[15%]`}>{secondName}</th>
              <th className={compareHeadClass}>{t("compare.what_differs")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((profile) => (
              <tr className={compareRowClass} key={profileKey(profile)}>
                <th scope="row" className={`${compareCellClass} text-left`}>
                  {profile.name}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {profile.profileKind === "Profile"
                      ? t("compare.profile_in_namespace", {
                          namespace: profile.namespace,
                        })
                      : profile.profileKind}
                  </span>
                </th>
                <td className={compareCellClass}>
                  <StatusBadge side={profile.first} />
                </td>
                <td className={compareCellClass}>
                  <StatusBadge side={profile.second} />
                </td>
                <td className={compareCellClass}>
                  <Badge
                    variant="outline"
                    className={
                      DIFFERENCE_CLASSES[profile.difference] ?? WARNING_CLASS
                    }
                  >
                    {differenceLabel(profile)}
                  </Badge>
                  {profile.mayBeExpected && (
                    <Badge
                      variant="outline"
                      className={`ml-2 ${WARNING_CLASS}`}
                    >
                      {t("compare.may_be_expected")}
                    </Badge>
                  )}
                  {profile.reason && (
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {reasonForDashboard(profile.reason)}
                    </p>
                  )}
                  {(profile.templateResourceRefs ?? []).map((ref, index) => (
                    <ReferencedObject
                      key={`template-${index}`}
                      result={ref.result}
                      note={ref.note}
                      differingKeys={ref.differingKeys}
                      contentDiff={ref.contentDiff}
                      diffTruncated={ref.diffTruncated}
                    />
                  ))}
                  {(objectsByProfile.get(profileKey(profile)) ?? []).map(
                    (object, index) => (
                      <ReferencedObject
                        key={`object-${index}`}
                        result={object.result}
                        note={
                          object.note ||
                          referencedObjectNote(object, firstName, secondName, t)
                        }
                        differingKeys={object.differingKeys}
                        contentDiff={object.contentDiff}
                        diffTruncated={object.diffTruncated}
                      />
                    ),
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
