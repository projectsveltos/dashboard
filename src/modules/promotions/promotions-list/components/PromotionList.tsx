import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import usePromotions, {
  DEFAULT_PROMOTIONS_SEARCH_CONFIG,
} from "@/modules/promotions/hooks/usePromotions";
import { SearchQueryParamInput } from "@/lib/components/ui/inputs/SearchQueryParamInput";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/lib/components/ui/inputs/toggle-group";
import { EmptyData } from "@/lib/components/ui/feedback/emptyData";
import { LoadingCards } from "@/lib/components/ui/feedback/LoadingCards";
import { ErrorQuery } from "@/modules/common/components/feedback/ErrorQuery";
import {
  getPromotionPosition,
  matchesPromotionFilter,
  PromotionFilter,
  promotionFilters,
} from "@/utils/promotionState";
import { PromotionRow } from "./PromotionRow";

export const PromotionList = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<PromotionFilter>("all");

  const { data, isLoading, isError, error } = usePromotions();

  const promotions = (data?.promotions ?? []).map((promotion) => ({
    promotion,
    position: getPromotionPosition(promotion),
  }));
  const countOf = (promotionFilter: PromotionFilter) =>
    promotions.filter(({ position }) =>
      matchesPromotionFilter(position.state, promotionFilter),
    ).length;
  const visible = promotions.filter(({ position }) =>
    matchesPromotionFilter(position.state, filter),
  );

  const handleSearch = (searchTerms: Record<string, string>) => {
    navigate(
      `/sveltos/promotions?${new URLSearchParams(searchTerms).toString()}`,
    );
  };

  if (isError) {
    return <ErrorQuery name={"Promotions"} error={error?.message} />;
  }

  return (
    <>
      <SearchQueryParamInput
        searchConfig={DEFAULT_PROMOTIONS_SEARCH_CONFIG}
        onSearch={handleSearch}
      />

      <div className="flex flex-wrap items-center gap-2 px-4 pt-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={filter}
          onValueChange={(value) => {
            // Clicking the selected item unselects it: go back to all
            setFilter(value === "" ? "all" : (value as PromotionFilter));
          }}
        >
          {promotionFilters.map((promotionFilter) => (
            <ToggleGroupItem key={promotionFilter} value={promotionFilter}>
              {t(`common.promotion_filter_${promotionFilter}`)} (
              {countOf(promotionFilter)})
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <span className="text-xs text-muted-foreground ml-auto">
          {t("common.promotion_bar_legend")}
        </span>
      </div>

      {isLoading && <LoadingCards />}

      {!isLoading && promotions.length === 0 && (
        <EmptyData name={"promotions"} isFiltered={false} />
      )}

      <div className="p-4 grid grid-cols-1 gap-3">
        {visible.map(({ promotion }) => (
          <PromotionRow
            key={promotion.name}
            promotion={promotion}
            onClick={() => navigate(`/sveltos/promotion/${promotion.name}`)}
          />
        ))}
      </div>
    </>
  );
};

export default PromotionList;
