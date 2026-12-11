const TIME_ZONE = "Asia/Shanghai";

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dayWithWeekdayFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
});

const longDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
  day: "numeric",
});

const shortDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
});

const dateTimeFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const timeHMFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function getShanghaiDateParts(value: Date | string): {
  year: string;
  monthDay: string;
} {
  const parts = isoDateFormatter.format(toDate(value)).split("-");
  return {
    year: parts[0],
    monthDay: `${parts[1]}-${parts[2]}`,
  };
}

export function getShanghaiDayInfo(value: Date | string): {
  key: string;
  year: number;
  monthDay: string;
  weekday: string;
} {
  const parts = dayWithWeekdayFormatter.formatToParts(toDate(value));
  const yearStr = parts.find((p) => p.type === "year")?.value || "";
  const month = parts.find((p) => p.type === "month")?.value || "";
  const day = parts.find((p) => p.type === "day")?.value || "";
  const weekday = parts.find((p) => p.type === "weekday")?.value || "";

  return {
    key: `${yearStr}-${month}-${day}`,
    year: Number(yearStr),
    monthDay: `${month}.${day}`,
    weekday,
  };
}

export function formatLongDateCN(value: Date | string): string {
  return longDateFormatter.format(toDate(value));
}

export function formatShortDateCN(value: Date | string): string {
  return shortDateFormatter.format(toDate(value));
}

export function formatDateTimeCN(value: Date | string): string {
  return dateTimeFormatter.format(toDate(value));
}

export function formatTimeHM(value: Date | string): string {
  return timeHMFormatter.format(toDate(value));
}
