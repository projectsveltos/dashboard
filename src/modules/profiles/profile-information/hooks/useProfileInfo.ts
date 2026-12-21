import { useQuery, UseQueryResult } from "@tanstack/react-query";
import client from "@/api-client/apiClient";
import { API_ENDPOINTS } from "@/api-client/endpoints";
import { ProfileInfo } from "@/types/profile.types";
import { useMemo } from "react";

const fetchProfileInfo = async (
  profile_namespace: string,
  profile_name: string,
  profile_kind: string,
) => {
  const { data } = await client.get(API_ENDPOINTS.PROFILE, {
    params: {
      profile_namespace,
      profile_name,
      profile_kind,
    },
  });
  return data;
};

const useProfileInfo = (
  profile_namespace: string,
  profile_name: string,
  profile_kind: string,
  enabled: boolean = true,
  // How long to wait before loading the profile again, given the last answer. The profile is not reloaded
  // by default: a form which shows it must not be refreshed under the user.
  refetchInterval?: (profile?: ProfileInfo) => number | false,
): UseQueryResult<ProfileInfo, Error> => {
  const queryKey = useMemo(
    () => ["profile-info", profile_namespace, profile_name, profile_kind],
    [profile_namespace, profile_name, profile_kind],
  );
  return useQuery({
    queryKey,
    queryFn: () =>
      fetchProfileInfo(profile_namespace, profile_name, profile_kind),
    enabled,
    refetchInterval: refetchInterval
      ? (query) => refetchInterval(query.state.data)
      : false,
  });
};

export default useProfileInfo;
