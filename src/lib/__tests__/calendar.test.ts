import assert from "node:assert/strict";
import { test } from "node:test";
import { activityCalendar } from "@/lib/activity-calendar";
import { getShanghaiDateParts } from "@/lib/date";
import { formatDateKey, parseDateOnly } from "@/lib/visit-report";

test("heatmap keeps leap days and follows a Monday-first week", () => {
  const leap = activityCalendar(2024);
  assert.equal(leap.dates.length, 366);
  assert.equal(leap.dates[59], "2024-02-29");
  assert.equal(leap.firstWeekday, 0);
  assert.equal(leap.months[1].column, 5);
  assert.equal(activityCalendar(2025).dates.length, 365);
  assert.equal(activityCalendar(2012).columns, 54);
});

test("Shanghai midnight controls the date used for memories", () => {
  assert.deepEqual(getShanghaiDateParts("2024-12-31T15:59:59Z"), { year: "2024", monthDay: "12-31" });
  assert.deepEqual(getShanghaiDateParts("2024-12-31T16:00:00Z"), { year: "2025", monthDay: "01-01" });
});

test("statistics reject calendar dates that roll over into another month", () => {
  assert.equal(parseDateOnly("2025-02-29"), null);
  assert.equal(parseDateOnly("2025-13-01"), null);
  const day = parseDateOnly("2024-02-29");
  assert.ok(day);
  assert.equal(formatDateKey(day), "2024-02-29");
});
