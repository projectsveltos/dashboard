import { useTranslation } from "react-i18next";

import { PageHeading } from "@/lib/components/ui/layout/PageHeading";
import { PromotionList } from "./components/PromotionList";

export const PromotionsPage = () => {
  const { t } = useTranslation();
  return (
    <>
      <PageHeading
        title={t("common.promotions")}
        description={t("common.description_promotions")}
      />
      <PromotionList />
    </>
  );
};
