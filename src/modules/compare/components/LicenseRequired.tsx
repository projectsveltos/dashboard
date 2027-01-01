import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Badge } from "@/lib/components/ui/data-display/badge";
import { Card } from "@/lib/components/ui/data-display/card";
import { Button } from "@/lib/components/ui/inputs/button";
import { appConfig } from "@/config/app";

const PRICING_URL = "https://projectsveltos.io/pricing/";
const DOCS_URL = `${appConfig.docs}latest/features/mcp/`;

// LicenseRequired is shown instead of the comparison when the MCP server refuses the request because
// the Sveltos license is missing, expired or does not include the MCP feature.
export const LicenseRequired = () => {
  const { t } = useTranslation();
  return (
    <Card className="mx-auto mt-8 max-w-2xl p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
        <Lock className="h-6 w-6 text-primary" />
      </div>
      <Badge
        variant="outline"
        className="mb-3 border-primary/40 bg-primary/5 text-primary"
      >
        {t("compare.enterprise_badge")}
      </Badge>
      <h2 className="text-xl font-semibold">{t("compare.license_title")}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
        {t("compare.license_description")}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <a href={PRICING_URL} target="_blank" rel="noreferrer">
            {t("compare.license_plans")}
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={DOCS_URL} target="_blank" rel="noreferrer">
            {t("compare.license_docs")}
          </a>
        </Button>
      </div>
    </Card>
  );
};
