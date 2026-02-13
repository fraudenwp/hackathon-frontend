import axios from 'src/utils/axios';
import { endpoints } from 'src/utils/axios';
import type { AnalyticsOverview } from 'src/types/analytics';

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await axios.get(endpoints.analytics.overview);
  return res.data;
}
