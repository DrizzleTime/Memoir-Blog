export type ArchiveFilters = { year?: number; category?: number };

export function archiveFilters(year?: string | null, category?: string | null): ArchiveFilters {
  return {
    year: year && /^[1-9]\d{3}$/.test(year) && +year < 9999 ? +year : undefined,
    category: category && /^[1-9]\d*$/.test(category) && +category <= 2147483647 ? +category : undefined,
  };
}

export function archiveParams(filters: ArchiveFilters) {
  const params = new URLSearchParams();
  if (filters.year) params.set("year", String(filters.year));
  if (filters.category) params.set("category", String(filters.category));
  return params;
}

export function yearBounds(year: number) {
  return {
    gte: new Date(`${year}-01-01T00:00:00+08:00`),
    lt: new Date(`${year + 1}-01-01T00:00:00+08:00`),
  };
}
