import { useQuery, UseQueryResult } from "@tanstack/react-query";

import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { CompareResponse } from "@/types/compare.types";
import { SHOWS_ERROR_INLINE_META } from "@/utils/queryErrorToast";
import { CompareCluster, compareQueryParams } from "@/utils/compareClusters";

const fetchComparison = async (
  first: CompareCluster,
  second: CompareCluster,
): Promise<CompareResponse> => {
  // What is the same is always asked for: the page shows or hides it without a new request
  const { data } = await client.get(API_ENDPOINTS.COMPARE_CLUSTERS, {
    params: compareQueryParams(first, second, true),
  });
  return data;
};

const useCompareClusters = (
  first: CompareCluster | undefined,
  second: CompareCluster | undefined,
): UseQueryResult<CompareResponse, Error> => {
  return useQuery({
    queryKey: ["compareClusters", first, second],
    queryFn: () =>
      fetchComparison(first as CompareCluster, second as CompareCluster),
    enabled: first !== undefined && second !== undefined,
    // The answer is computed from many objects and the tool is rate limited: do not ask again on its own
    retry: false,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    meta: SHOWS_ERROR_INLINE_META,
  });
};

export default useCompareClusters;
