import { useTranslation } from "react-i18next";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  vscDarkPlus,
  prism,
} from "react-syntax-highlighter/dist/esm/styles/prism";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/lib/components/ui/data-display/card";
import { useTheme } from "@/hooks/useTheme";
import { PromotionDetails } from "@/types/promotion.types";
import toYaml from "@/utils/toYaml";

type Spec = PromotionDetails["profileSpec"];

// A part of the spec, as YAML in a box which scrolls when it is long
function YamlSection({
  title,
  hint,
  items,
}: {
  title: string;
  hint?: string;
  items: unknown[] | undefined;
}) {
  const { theme } = useTheme();
  if (!items || items.length === 0) return null;

  return (
    <section className="space-y-1">
      <h3 className="text-sm font-semibold">
        {title} ({items.length})
      </h3>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div className="max-h-64 overflow-auto rounded-md border border-border">
        <SyntaxHighlighter
          language="yaml"
          style={theme === "dark" ? vscDarkPlus : prism}
          customStyle={{
            margin: 0,
            padding: "0.75rem",
            fontSize: "12px",
            lineHeight: "1.5",
            background: "transparent",
          }}
        >
          {toYaml(items)}
        </SyntaxHighlighter>
      </div>
    </section>
  );
}

// What the promotion deploys, as it is in the spec: the same for every stage. Fields can be templates: they are
// resolved for each cluster, so the spec is shown as it is written.
export function DeployedCard({ spec }: { spec: Spec }) {
  const { t } = useTranslation();

  // "1" is one cluster at a time, "30%" is 30% of the clusters of a stage at a time
  const maxUpdateText = () => {
    const value = spec.maxUpdate;
    if (value === undefined || value === "") {
      return t("common.deployed_max_update_all");
    }
    if (String(value).endsWith("%")) {
      return t("common.deployed_max_update_percent", { value });
    }
    return t("common.deployed_max_update_count", { count: Number(value) });
  };

  const nothing =
    !spec.helmCharts?.length &&
    !spec.policyRefs?.length &&
    !spec.kustomizationRefs?.length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          {t("common.deployed_title")}
        </CardTitle>
        <CardDescription>{t("common.deployed_description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-12 gap-4">
        <div className="col-span-12 space-y-3 lg:col-span-8">
          {nothing && (
            <p className="text-sm text-muted-foreground">
              {t("common.deployed_nothing")}
            </p>
          )}
          <YamlSection
            title={t("common.helm_charts")}
            items={spec.helmCharts}
          />
          <YamlSection
            title={t("common.policy_refs")}
            hint={t("common.deployed_policy_refs_hint")}
            items={spec.policyRefs}
          />
          <YamlSection
            title={t("common.kustomization_refs")}
            hint={t("common.deployed_kustomization_refs_hint")}
            items={spec.kustomizationRefs}
          />
        </div>
        <dl className="col-span-12 space-y-1 text-sm lg:col-span-4">
          <dt className="text-muted-foreground">{t("common.sync_mode")}</dt>
          <dd className="font-medium">{spec.syncMode}</dd>
          <dt className="pt-2 text-muted-foreground">
            {t("common.max_update")}
          </dt>
          <dd className="font-medium">{maxUpdateText()}</dd>
          {spec.validateHealths && spec.validateHealths.length > 0 && (
            <>
              <dt className="pt-2 text-muted-foreground">
                {t("common.validate_healths")}
              </dt>
              <dd className="font-medium">
                {spec.validateHealths.map((check) => check.name).join(", ")}
              </dd>
            </>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
