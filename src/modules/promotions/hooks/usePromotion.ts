import { useQuery, UseQueryResult } from "@tanstack/react-query";

import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { PromotionDetails } from "@/types/promotion.types";
import {
  getPromotionRefetchInterval,
  markCurrentStage,
} from "@/utils/promotionState";

const fetchPromotion = async (name?: string): Promise<PromotionDetails> => {
  const { data } = await client.get(API_ENDPOINTS.PROMOTION, {
    params: { name },
  });
  return data as PromotionDetails;
};

const usePromotion = (
  name?: string,
): UseQueryResult<PromotionDetails, Error> => {
  return useQuery({
    queryKey: ["promotion", name],
    queryFn: () => fetchPromotion(name),
    enabled: !!name,
    refetchInterval: (query) =>
      getPromotionRefetchInterval(
        query.state.data ? [query.state.data] : undefined,
      ),
    select: markCurrentStage,
  });
};

export default usePromotion;
