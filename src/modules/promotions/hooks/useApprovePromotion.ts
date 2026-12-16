import { useMutation, useQueryClient } from "@tanstack/react-query";

import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { ApprovePromotionRequest } from "@/types/promotion.types";

// Approves the manual trigger of a stage, as the logged in user. There is no way to undo it: once the promotion moves
// on the controller resets the approval by itself.
const useApprovePromotion = () => {
  const queryClient = useQueryClient();

  const refreshPromotions = () => {
    queryClient.invalidateQueries({ queryKey: ["promotion"] });
    queryClient.invalidateQueries({ queryKey: ["promotions"] });
  };

  return useMutation({
    mutationFn: (request: ApprovePromotionRequest) =>
      client.post(API_ENDPOINTS.PROMOTION_APPROVE, request),
    onSuccess: refreshPromotions,
    // A promotion which changed, or is not waiting anymore, is shown as it is now
    onError: refreshPromotions,
  });
};

export default useApprovePromotion;
