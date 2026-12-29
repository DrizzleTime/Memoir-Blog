export interface VisitStats {
  total_pv: number;
  total_uv: number;
  range_pv: number;
  range_uv: number;
  today_pv: number;
  today_uv: number;
}

export interface DailyVisitStat {
  date: string;
  pv: number;
  uv: number;
}

export interface VisitItem {
  id: number;
  path: string;
  title: string | null;
  referrer: string | null;
  ip_address: string;
  user_agent: string | null;
  device_type: string;
  browser: string;
  os: string;
  country_name: string | null;
  region_name: string | null;
  city_name: string | null;
  visited_at: string;
}

export interface TopPageItem {
  path: string;
  title: string | null;
  pv: number;
  uv: number;
  last_visited_at: string | null;
}

export interface VisitPageData {
  stats: VisitStats;
  daily_stats: DailyVisitStat[];
  top_pages: TopPageItem[];
  top_referrers: DistributionItem[];
  device_stats: {
    devices: DistributionItem[];
    browsers: DistributionItem[];
    systems: DistributionItem[];
  };
  location_stats: {
    countries: DistributionItem[];
    regions: DistributionItem[];
    cities: DistributionItem[];
  };
  recent_visits: VisitItem[];
  pagination: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
}

export interface DistributionItem {
  name: string;
  value: number;
}
