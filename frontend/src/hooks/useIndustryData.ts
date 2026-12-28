import { useQuery } from "@tanstack/react-query";
import type { IndustryData } from "@/lib/industry";

export const INDUSTRY_DATA_PATH = "/data/industries.json";

export function useIndustryData() {
  return useQuery<IndustryData>({
    queryKey: ["industry-data"],
    queryFn: async () => {
      const response = await fetch(INDUSTRY_DATA_PATH);
      if (!response.ok) throw new Error(`Industry data returned ${response.status}`);
      return response.json();
    },
    staleTime: Infinity,
  });
}
