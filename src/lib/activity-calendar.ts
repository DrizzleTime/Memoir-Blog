// Use UTC to perform calendar arithmetic without shifting dates in the reader's zone.
export function activityCalendar(year: number) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const firstWeekday = (new Date(start).getUTCDay() + 6) % 7;
  const dates: string[] = [];
  const months: { month: number; column: number }[] = [];
  for (let day = start; day < end; day += 86400_000) {
    const date = new Date(day);
    if (date.getUTCDate() === 1) {
      months.push({
        month: date.getUTCMonth() + 1,
        column: Math.floor((firstWeekday + dates.length) / 7) + 1,
      });
    }
    dates.push(date.toISOString().slice(0, 10));
  }
  return { dates, firstWeekday, months, columns: Math.ceil((firstWeekday + dates.length) / 7) };
}
