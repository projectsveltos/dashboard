import { useQuery } from "@tanstack/react-query";
import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { ClusterType } from "@/types/cluster.types";
import { PendingFeaturesResponse } from "@/types/pending.types";
import { getClusterInfoType } from "@/utils/GetClusterInfoType";

const getPendingFeatures = async (
  namespace: string,
  clusterName: string,
  clusterType: ClusterType,
): Promise<PendingFeaturesResponse> => {
  const { data } = await client.get(API_ENDPOINTS.PENDING_FEATURES, {
    params: {
      namespace,
      name: clusterName,
      type: getClusterInfoType(clusterType),
    },
  });
  return data;
};

// usePendingFeatures loads what is waiting to be deployed to a cluster. Only a paused cluster has something
// pending, so nothing is requested for the others.
export function usePendingFeatures(
  namespace: string,
  clusterName: string,
  clusterType: ClusterType,
  paused: boolean,
) {
  return useQuery({
    queryKey: ["pendingFeatures", namespace, clusterName, clusterType],
    queryFn: () => getPendingFeatures(namespace, clusterName, clusterType),
    enabled: paused && !!namespace && !!clusterName && !!clusterType,
  });
}
