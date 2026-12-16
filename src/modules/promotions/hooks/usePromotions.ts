import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { ALargeSmall } from "lucide-react";

import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { extractFiltersFromSearchParams } from "@/lib/utils";
import { PromotionsListResponse } from "@/types/promotion.types";
import {
  getPromotionRefetchInterval,
  markCurrentStage,
} from "@/utils/promotionState";
import { SearchConfig } from "@/lib/components/ui/inputs/SearchQueryParamInput";

// ui-backend returns every promotion: there is no pagination
const fetchPromotions = async (
  params: Record<string, string>,
): Promise<PromotionsListResponse> => {
  const { data } = await client.get(API_ENDPOINTS.PROMOTIONS, { params });
  return data as PromotionsListResponse;
};

export const DEFAULT_PROMOTIONS_SEARCH_CONFIG: SearchConfig[] = [
  {
    key: "name",
    label: "common.promotion_name",
    placeholder: "common.filter_promotion_name",
    icon: ALargeSmall,
  },
];

const usePromotions = (
  searchConfig: SearchConfig[] = DEFAULT_PROMOTIONS_SEARCH_CONFIG,
): UseQueryResult<PromotionsListResponse, Error> => {
  const [searchParams] = useSearchParams();
  const filters = extractFiltersFromSearchParams(searchParams, searchConfig);

  return useQuery({
    queryKey: ["promotions", filters],
    queryFn: () => fetchPromotions(filters),
    refetchInterval: (query) =>
      getPromotionRefetchInterval(query.state.data?.promotions),
    select: (data) => ({
      ...data,
      promotions: data.promotions.map(markCurrentStage),
    }),
  });
};

export default usePromotions;
