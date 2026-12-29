import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getTodayRange } from "@/lib/visits";

interface Filters {
  start: Date | null;
  end: Date | null;
  query: string;
  path: string;
  region: string;
}

export function formatDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseDateOnly(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return formatDateKey(date) === value ? date : null;
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function parseFilters(params: URLSearchParams): Filters {
  const end = parseDateOnly(params.get("end_date"));
  return {
    start: parseDateOnly(params.get("start_date")),
    end: end && addDays(end, 1),
    path: params.get("path")?.trim() || "",
    query: params.get("q")?.trim() || "",
    region: params.get("region")?.trim() || "",
  };
}

// Prisma DateTime columns are UTC timestamps without a PostgreSQL time zone.
function timestamp(date: Date) {
  return Prisma.sql`${date.toISOString()}::timestamp`;
}

function whereSql({ start, end, query, path, region }: Filters) {
  const parts: Prisma.Sql[] = [];
  if (start) parts.push(Prisma.sql`visited_at >= ${timestamp(start)}`);
  if (end) parts.push(Prisma.sql`visited_at < ${timestamp(end)}`);
  if (path) parts.push(Prisma.sql`path = ${path}`);
  if (region) {
    parts.push(region === "未知"
      ? Prisma.sql`(region_name IS NULL OR region_name = '未知')`
      : Prisma.sql`region_name = ${region}`
    );
  }
  if (query) {
    parts.push(Prisma.sql`(
      strpos(path, ${query}) > 0 OR strpos(title, ${query}) > 0
      OR strpos(ip_address, ${query}) > 0 OR strpos(user_agent, ${query}) > 0
      OR strpos(referrer, ${query}) > 0 OR strpos(country_name, ${query}) > 0
      OR strpos(region_name, ${query}) > 0 OR strpos(city_name, ${query}) > 0
    )`);
  }
  return parts.length ? Prisma.join(parts, " AND ") : Prisma.sql`TRUE`;
}

type CountPair = { pv: number; uv: number };
type PageRank = CountPair & { path: string; title: string | null; last_visited_at: Date };
type Bucket = { category: string; name: string | null; value: number };

function referrerName(value: string | null) {
  const referrer = value?.trim();
  if (!referrer) return "直接访问";
  try {
    return new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return referrer;
  }
}

function distribution(buckets: Bucket[], category: string) {
  const counts = new Map<string, number>();
  for (const item of buckets) {
    if (item.category !== category) continue;
    let name = item.name?.trim() || "其他";
    if (category === "referrer") name = referrerName(item.name);
    if (name === "未知") name = "其他";
    counts.set(name, (counts.get(name) || 0) + item.value);
  }
  return Array.from(counts, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

const counts = Prisma.sql`count(*)::float8 AS pv, count(DISTINCT visitor_key)::float8 AS uv`;

async function queryReport(filters: Filters, today: ReturnType<typeof getTodayRange>) {
  const where = whereSql(filters);
  const locationWhere = whereSql({ ...filters, region: "" });
  const todayWhere = Prisma.sql`visited_at >= ${timestamp(today.start)} AND visited_at < ${timestamp(today.end)}`;
  const start = filters.start ?? addDays(filters.end ?? today.end, -7);
  const end = new Date(Math.min(+(filters.end ?? today.end), +addDays(start, 31)));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [global, range, daily, topPages, buckets, locations] = await Promise.all([
    prisma.$queryRaw<(CountPair & { today_pv: number; today_uv: number })[]>`
      SELECT ${counts},
        count(*) FILTER (WHERE ${todayWhere})::float8 AS today_pv,
        count(DISTINCT visitor_key) FILTER (WHERE ${todayWhere})::float8 AS today_uv
      FROM visit_logs
    `,
    prisma.$queryRaw<CountPair[]>`SELECT ${counts} FROM visit_logs WHERE ${where}`,
    prisma.$queryRaw<(CountPair & { date: string })[]>`
      SELECT to_char(visited_at AT TIME ZONE 'UTC' AT TIME ZONE ${zone}, 'YYYY-MM-DD') AS date,
             ${counts}
      FROM visit_logs WHERE ${where}
        AND visited_at >= ${timestamp(start)} AND visited_at < ${timestamp(end)}
      GROUP BY 1
    `,
    prisma.$queryRaw<PageRank[]>`
      WITH ranked AS (
        SELECT path, ${counts}, max(visited_at) AS last_visited_at
        FROM visit_logs WHERE ${where}
        GROUP BY path ORDER BY pv DESC, path LIMIT 10
      )
      SELECT ranked.*, latest.title FROM ranked
      LEFT JOIN LATERAL (
        SELECT title FROM visit_logs v
        WHERE v.path = ranked.path AND v.visited_at = ranked.last_visited_at AND ${where}
        ORDER BY v.id DESC LIMIT 1
      ) latest ON true
      ORDER BY ranked.pv DESC, ranked.path
    `,
    prisma.$queryRaw<Bucket[]>`
      SELECT CASE WHEN grouping(device_type) = 0 THEN 'device'
                  WHEN grouping(browser) = 0 THEN 'browser'
                  WHEN grouping(os) = 0 THEN 'os'
                  WHEN grouping(city_name) = 0 THEN 'city'
                  ELSE 'referrer' END AS category,
             coalesce(device_type, browser, os, city_name, referrer) AS name,
             count(*)::float8 AS value
      FROM visit_logs WHERE ${where}
      GROUP BY GROUPING SETS ((device_type), (browser), (os), (city_name), (referrer))
    `,
    prisma.$queryRaw<Bucket[]>`
      SELECT CASE WHEN grouping(country_name) = 0 THEN 'country' ELSE 'region' END AS category,
             coalesce(country_name, region_name) AS name, count(*)::float8 AS value
      FROM visit_logs WHERE ${locationWhere}
      GROUP BY GROUPING SETS ((country_name), (region_name))
    `,
  ]);
  const byDay = new Map(daily.map((item) => [item.date, item]));
  const trend = [];
  for (let day = start; day < end; day = addDays(day, 1)) {
    const date = formatDateKey(day);
    trend.push(byDay.get(date) ?? { date, pv: 0, uv: 0 });
  }

  return {
    stats: {
      total_pv: global[0].pv,
      total_uv: global[0].uv,
      today_pv: global[0].today_pv,
      today_uv: global[0].today_uv,
      range_pv: range[0].pv,
      range_uv: range[0].uv,
    },
    daily_stats: trend,
    top_pages: topPages,
    top_referrers: distribution(buckets, "referrer").slice(0, 5),
    device_stats: {
      devices: distribution(buckets, "device"),
      browsers: distribution(buckets, "browser"),
      systems: distribution(buckets, "os"),
    },
    location_stats: {
      countries: distribution(locations, "country"),
      regions: distribution(locations, "region"),
      cities: distribution(buckets, "city"),
    },
  };
}

// Bounded, short-lived cache. Never cache individual visits or free-text searches.
const reports = new Map<string, { expires: number; report: ReturnType<typeof queryReport> }>();

export function clearVisitReports() {
  reports.clear();
}

function getReport(filters: Filters) {
  const today = getTodayRange();
  if (filters.query) return queryReport(filters, today);
  const key = JSON.stringify([today.start, filters]);
  const hit = reports.get(key);
  if (hit && hit.expires > Date.now()) return hit.report;
  reports.delete(key);
  if (reports.size >= 32) reports.delete(reports.keys().next().value!);
  const report = queryReport(filters, today);
  reports.set(key, { expires: Date.now() + 30_000, report });
  report.catch(() => {
    if (reports.get(key)?.report === report) reports.delete(key);
  });
  return report;
}

interface VisitRow {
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
  visited_at: Date;
}

function pageNumber(input: string | null, fallback: number) {
  const n = Number(input);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : fallback;
}

export async function getVisitData(params: URLSearchParams, recordsOnly = false) {
  const filters = parseFilters(params);
  const page = pageNumber(params.get("page"), 1);
  const pageSize = Math.min(pageNumber(params.get("page_size"), 20), 100);
  const where = whereSql(filters);
  const [report, rows] = await Promise.all([
    recordsOnly ? null : getReport(filters),
    prisma.$queryRaw<VisitRow[]>`
      SELECT id, path, title, referrer, ip_address, user_agent, device_type, browser, os,
             country_name, region_name, city_name, visited_at
      FROM visit_logs WHERE ${where}
      ORDER BY visited_at DESC, id DESC LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
    `,
  ]);
  const total = report?.stats.range_pv ?? (await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(*)::float8 AS n FROM visit_logs WHERE ${where}
  `)[0].n;

  return {
    ...report,
    recent_visits: rows,
    pagination: { page, page_size: pageSize, total, total_pages: Math.ceil(total / pageSize) },
    filters: {
      start_date: filters.start && formatDateKey(filters.start),
      end_date: filters.end && formatDateKey(addDays(filters.end, -1)),
      q: filters.query,
      path: filters.path,
      region: filters.region,
    },
  };
}
